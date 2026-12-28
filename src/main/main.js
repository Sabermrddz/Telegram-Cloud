'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, Menu, safeStorage } = require('electron');
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { AppStore } = require('./store');
const {
  extOf, kindFor, mimeFor, parseCaption, buildCaption, normalizeTags, isPhotoCompressible,
} = require('./meta');
const {
  TelegramService, toUserMessage, isAuthError, localError, errorCode, normalizePhone, PHOTO_MAX_BYTES,
} = require('./telegram-service');
const { DemoService } = require('./demo-service');

const isDemo = process.argv.includes('--demo') || process.env.TGCLOUD_DEMO === '1';
const isTest = !!process.env.TGCLOUD_DATA_DIR;

let dataDir = process.env.TGCLOUD_DATA_DIR
  ? path.resolve(process.env.TGCLOUD_DATA_DIR)
  : path.join(app.getPath('appData'), isDemo ? 'Telegram Cloud Demo' : 'Telegram Cloud');
fs.mkdirSync(dataDir, { recursive: true });
app.setPath('userData', dataDir);

let mainWindow = null;
let store = null;
let service = null;
let authData = null;
let state = { screen: 'connecting' };
let items = new Map();
let accountId = null;
let lastSyncAt = 0;
let syncing = false;
let syncPromise = null;
let syncEpoch = 0;
let initPromise = null;

function sendEvent(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('event', payload);
}

function makeRealService() {
  return new TelegramService({
    cacheDir: path.join(dataDir, 'preview-cache'),
    onAuth: (auth) => {
      authData = { ...auth };
      store.saveAuth(authData);
    },
  });
}

function prefillFrom(auth) {
  if (!auth || !auth.apiId) return null;
  return { apiId: auth.apiId || '', apiHash: auth.apiHash || '', phoneNumber: auth.phoneNumber || '' };
}

function normalizeItem(raw) {
  if (!raw || raw.id == null) return null;
  const id = Number(raw.id);
  if (!Number.isFinite(id)) return null;
  const ext = String(raw.ext || extOf(raw.fileName) || '').toLowerCase();
  const mime = String(raw.mime || mimeFor(ext) || '');
  const tags = normalizeTags(raw.tags || []);
  const caption = String(raw.caption || '');
  return {
    id,
    fileName: String(raw.fileName || `file_${id}${ext ? '.' + ext : ''}`),
    ext,
    mime,
    kind: kindFor(ext, mime) === 'other' && raw.kind ? raw.kind : kindFor(ext, mime),
    size: raw.size == null || !Number.isFinite(Number(raw.size)) ? null : Number(raw.size),
    date: Number(raw.date) || 0,
    caption,
    description: raw.description != null ? String(raw.description) : parseCaption(caption).description,
    tags,
    mediaType: raw.mediaType === 'photo' ? 'photo' : 'document',
  };
}

function persistIndex() {
  if (isDemo || !accountId) return;
  store.saveIndex({
    accountId,
    lastSyncAt,
    items: Object.fromEntries(items),
  });
}

function broadcastIndex() {
  sendEvent({ type: 'index', items: [...items.values()], lastSyncAt, syncing });
}

function afterLogin() {
  accountId = String(state.me.id);
  if (isDemo) {
    items = new Map();
    lastSyncAt = 0;
  } else {
    const idx = store.loadIndex();
    if (idx.accountId === accountId) {
      const restored = new Map();
      for (const raw of Object.values(idx.items)) {
        const it = normalizeItem(raw);
        if (it) restored.set(it.id, it);
      }
      items = restored;
      lastSyncAt = idx.lastSyncAt || 0;
    } else {
      items = new Map();
      lastSyncAt = 0;
    }
  }
  void triggerSync();
}

function triggerSync() {
  if (syncing) return syncPromise || Promise.resolve();
  if (!service || state.screen !== 'app') return Promise.resolve();
  syncing = true;
  const epoch = syncEpoch;
  sendEvent({ type: 'sync', syncing: true });
  syncPromise = (async () => {
    try {
      let lastEmit = 0;
      const remote = await service.sync((count) => {
        if (epoch !== syncEpoch) return;
        const now = Date.now();
        if (now - lastEmit > 120) {
          lastEmit = now;
          sendEvent({ type: 'sync-progress', count });
        }
      });
      if (epoch !== syncEpoch) return;
      const next = new Map();
      for (const raw of remote || []) {
        const it = normalizeItem(raw);
        if (it) next.set(it.id, it);
      }
      items = next;
      lastSyncAt = Date.now();
      persistIndex();
      sendEvent({ type: 'index', items: [...items.values()], lastSyncAt, syncing: false });
    } catch (err) {
      if (epoch === syncEpoch) {
        console.error('[sync]', err);
        sendEvent({ type: 'toast', kind: 'error', message: toUserMessage(err) });
      }
    } finally {
      if (epoch === syncEpoch) {
        syncing = false;
        syncPromise = null;
        sendEvent({ type: 'sync', syncing: false });
      }
    }
  })();
  return syncPromise;
}

async function initAuth() {
  store = new AppStore(dataDir, safeStorage);
  if (isDemo) {
    service = new DemoService({ dataDir, startLoggedIn: process.env.TGCLOUD_DEMO_LOGIN !== '1' });
    if (!service.authorized) {
      state = { screen: 'login', prefill: null };
      return;
    }
    state = { screen: 'app', me: service.me };
    afterLogin();
    return;
  }
  authData = store.loadAuth();
  if (!authData || !authData.session) {
    state = { screen: 'login', prefill: prefillFrom(authData) };
    return;
  }
  service = makeRealService();
  try {
    const me = await service.connectExisting(authData);
    state = { screen: 'app', me };
    afterLogin();
  } catch (err) {
    console.error('[connect]', err);
    try { await service.close(); } catch (e) { /* ignore */ }
    if (isAuthError(err)) {
      store.clearSession(true);
      authData = { ...authData, session: null };
      state = { screen: 'login', prefill: prefillFrom(authData), notice: 'Your Telegram session expired. Please sign in again.' };
    } else {
      state = { screen: 'offline', error: toUserMessage(err) };
    }
  }
}

function snapshot() {
  if (state.screen === 'app') {
    return {
      screen: 'app', me: state.me, items: [...items.values()], lastSyncAt, syncing, demo: isDemo,
    };
  }
  return { ...state, demo: isDemo };
}

async function describeFiles(paths) {
  const out = [];
  for (const raw of Array.isArray(paths) ? paths : []) {
    if (typeof raw !== 'string' || !raw) continue;
    try {
      const resolved = path.resolve(raw);
      const st = await fsp.stat(resolved);
      if (!st.isFile()) continue;
      const name = path.basename(resolved);
      const ext = extOf(name);
      const mime = mimeFor(ext);
      out.push({
        path: resolved, name, size: st.size, ext, mime, kind: kindFor(ext, mime),
        compressible: isPhotoCompressible(ext) && st.size <= PHOTO_MAX_BYTES,
      });
    } catch (e) { /* skip unreadable path */ }
  }
  return out;
}

async function wrap(fn) {
  try {
    const result = await fn();
    return { ok: true, ...(result || {}) };
  } catch (err) {
    console.error('[ipc]', err);
    return { ok: false, error: toUserMessage(err), code: errorCode(err) };
  }
}

function registerIpc() {
  ipcMain.handle('app:get-state', () => wrap(async () => {
    if (initPromise) await initPromise;
    return { state: snapshot() };
  }));

  ipcMain.handle('auth:request-code', (_e, payload) => wrap(async () => {
    if (!service) service = isDemo ? new DemoService({ dataDir, startLoggedIn: false }) : makeRealService();
    const res = await service.requestCode(payload || {});
    if (!isDemo) {
      authData = {
        ...(authData || {}),
        apiId: Number(payload.apiId), apiHash: String(payload.apiHash || '').trim(), phoneNumber: normalizePhone(payload.phoneNumber), session: null,
      };
    }
    return { isCodeViaApp: !!res.isCodeViaApp, phoneNumber: normalizePhone(payload && payload.phoneNumber) };
  }));

  ipcMain.handle('auth:resend-code', () => wrap(async () => {
    if (!service) throw localError('Request a login code first.');
    const res = await service.resendCode();
    return { isCodeViaApp: !!res.isCodeViaApp };
  }));

  ipcMain.handle('auth:submit-code', (_e, payload) => wrap(async () => {
    if (!service) throw localError('Request a login code first.');
    const res = await service.submitCode({ code: payload && payload.code });
    if (res.loggedIn) {
      state = { screen: 'app', me: res.me };
      afterLogin();
    }
    return { loggedIn: !!res.loggedIn, needPassword: !!res.needPassword, me: res.me };
  }));

  ipcMain.handle('auth:submit-password', (_e, payload) => wrap(async () => {
    if (!service) throw localError('Request a login code first.');
    const res = await service.submitPassword({ password: payload && payload.password });
    state = { screen: 'app', me: res.me };
    afterLogin();
    return { loggedIn: true, me: res.me };
  }));

  ipcMain.handle('auth:reconnect', () => wrap(async () => {
    if (isDemo) {
      if (!service) service = new DemoService({ dataDir, startLoggedIn: false });
      const me = await service.reconnect();
      state = { screen: 'app', me };
      afterLogin();
      return { me };
    }
    if (!authData || !authData.session) throw localError('No saved session. Please sign in again.');
    service = makeRealService();
    try {
      const me = await service.connectExisting(authData);
      state = { screen: 'app', me };
      afterLogin();
      return { me };
    } catch (err) {
      try { await service.close(); } catch (e) { /* ignore */ }
      if (isAuthError(err)) {
        store.clearSession(true);
        authData = { ...authData, session: null };
        state = { screen: 'login', prefill: prefillFrom(authData), notice: 'Your Telegram session expired. Please sign in again.' };
      }
      throw err;
    }
  }));

  ipcMain.handle('auth:logout', () => wrap(async () => {
    syncEpoch++;
    try { if (service) await service.logout(); } catch (e) { /* ignore */ }
    if (!isDemo && store) {
      store.clearSession(true);
      authData = authData ? { ...authData, session: null } : null;
    }
    items = new Map();
    accountId = null;
    lastSyncAt = 0;
    syncing = false;
    syncPromise = null;
    state = { screen: 'login', prefill: isDemo ? null : prefillFrom(authData) };
    return {};
  }));

  ipcMain.handle('files:pick', () => wrap(async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose files to upload', buttonLabel: 'Add to upload', properties: ['openFile', 'multiSelections'],
    });
    if (res.canceled || !res.filePaths.length) return { files: [] };
    return { files: await describeFiles(res.filePaths) };
  }));

  ipcMain.handle('files:describe', (_e, payload) => wrap(async () => {
    const paths = payload && Array.isArray(payload.paths) ? payload.paths : [];
    return { files: await describeFiles(paths.slice(0, 300)) };
  }));

  ipcMain.handle('files:upload', (_e, payload) => wrap(async () => {
    if (state.screen !== 'app' || !service) throw localError('Connect to Telegram before uploading.');
    const jobId = String((payload && payload.jobId) || '');
    const filePath = path.resolve(String((payload && payload.path) || ''));
    if (!jobId) throw localError('Missing transfer id.');
    const st = await fsp.stat(filePath);
    if (!st.isFile()) throw localError('Only files can be uploaded.');
    const fileName = path.basename(filePath);
    const mode = payload && payload.mode === 'compressed' ? 'compressed' : 'file';
    const tags = normalizeTags((payload && payload.tags) || []);
    const description = String((payload && payload.description) || '');
    let last = 0;
    const onProgress = (p) => {
      const cp = Math.max(0, Math.min(1, Number(p) || 0));
      const now = Date.now();
      if (now - last > 80 || cp >= 1) {
        last = now;
        sendEvent({ type: 'transfer-progress', id: jobId, progress: cp, phase: cp >= 1 ? 'processing' : 'uploading' });
      }
    };
    const item = normalizeItem(await service.sendFile({ filePath, fileName, mode, tags, description, onProgress }));
    if (!item) throw localError('Telegram accepted the upload but did not return the saved file.');
    items.set(item.id, item);
    lastSyncAt = Date.now();
    persistIndex();
    broadcastIndex();
    return { item };
  }));

  ipcMain.handle('files:download', (_e, payload) => wrap(async () => {
    if (state.screen !== 'app' || !service) throw localError('Connect to Telegram before downloading.');
    const id = Number(payload && payload.id);
    const jobId = String((payload && payload.jobId) || '');
    const item = items.get(id);
    if (!item) throw localError('That file is not in your library anymore.');
    const res = await dialog.showSaveDialog(mainWindow, {
      title: 'Save file', buttonLabel: 'Save', defaultPath: path.join(app.getPath('downloads'), item.fileName),
    });
    if (res.canceled || !res.filePath) return { canceled: true };
    let last = 0;
    const onProgress = (p) => {
      const cp = Math.max(0, Math.min(1, Number(p) || 0));
      const now = Date.now();
      if (now - last > 80 || cp >= 1) {
        last = now;
        sendEvent({ type: 'transfer-progress', id: jobId, progress: cp, phase: 'downloading' });
      }
    };
    await service.downloadFile({ id: item.id, item, destPath: res.filePath, onProgress });
    return { path: res.filePath, fileName: path.basename(res.filePath) };
  }));

  ipcMain.handle('files:preview', (_e, payload) => wrap(async () => {
    if (state.screen !== 'app' || !service) throw localError('Connect to Telegram to preview files.');
    const item = items.get(Number(payload && payload.id));
    if (!item) throw localError('That file is not in your library anymore.');
    const localPath = await service.getPreviewPath(item);
    return { url: pathToFileURL(localPath).href, mime: item.mime };
  }));

  ipcMain.handle('files:edit', (_e, payload) => wrap(async () => {
    if (state.screen !== 'app' || !service) throw localError('Connect to Telegram to edit files.');
    const id = Number(payload && payload.id);
    const item = items.get(id);
    if (!item) throw localError('That file is not in your library anymore.');
    const description = String((payload && payload.description) || '');
    const tags = normalizeTags((payload && payload.tags) || []);
    const caption = buildCaption(description, tags);
    await service.editCaption(id, caption);
    const parsed = parseCaption(caption);
    const updated = { ...item, caption, description: parsed.description, tags: parsed.tags };
    items.set(id, updated);
    persistIndex();
    broadcastIndex();
    return { item: updated };
  }));

  ipcMain.handle('files:delete', (_e, payload) => wrap(async () => {
    if (state.screen !== 'app' || !service) throw localError('Connect to Telegram to delete files.');
    const raw = payload && payload.ids;
    const ids = (Array.isArray(raw) ? raw : [raw]).map(Number).filter((n) => Number.isFinite(n));
    if (!ids.length) throw localError('Nothing to delete.');
    await service.deleteMessages(ids);
    for (const id of ids) items.delete(id);
    persistIndex();
    broadcastIndex();
    return { deleted: ids };
  }));

  ipcMain.handle('files:sync', () => wrap(async () => {
    void triggerSync();
    return { started: true };
  }));

  ipcMain.handle('shell:show-item', (_e, payload) => {
    try {
      const p = String((payload && payload.path) || '');
      if (p && fs.existsSync(p)) shell.showItemInFolder(p);
      return { ok: true };
    } catch (e) { return { ok: false }; }
  });

  ipcMain.handle('shell:open-external', (_e, payload) => {
    try {
      const u = new URL(String((payload && payload.url) || ''));
      if (u.protocol === 'https:' && (u.hostname === 'my.telegram.org' || u.hostname === 'telegram.org')) {
        shell.openExternal(u.href);
        return { ok: true };
      }
    } catch (e) { /* fall through */ }
    return { ok: false };
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1340, height: 860, minWidth: 1040, minHeight: 700, show: false,
    backgroundColor: '#f2f5fa', title: 'Telegram Cloud', autoHideMenuBar: true,
    icon: path.join(__dirname, '..', '..', 'build', 'icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#ffffff', symbolColor: '#475569', height: 48 },
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: false, spellcheck: false,
    },
  });
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });
}

if (!isTest && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    const template = [{
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ],
    }];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
    registerIpc();
    createWindow();
    initPromise = initAuth().catch((err) => {
      console.error('[init]', err);
      state = { screen: 'offline', error: 'Could not start the app. Please restart it.' };
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });

  app.on('before-quit', () => {
    if (service && service.close) { try { service.close(); } catch (e) { /* ignore */ } }
  });
}

process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));
