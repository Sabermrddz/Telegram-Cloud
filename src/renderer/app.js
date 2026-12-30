(() => {
  'use strict';

  const cloud = window.cloud;
  const $ = (id) => document.getElementById(id);

  /* ------------------------------------------------------------------ */
  /*  Icons                                                              */
  /* ------------------------------------------------------------------ */
  const ICONS = {
    cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.55-8.97 6 6 0 0 1 11.6 1.44A4.2 4.2 0 0 1 17.4 18.5H7Z"/>',
    files: '<path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M9 13h6M9 17h4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="m21 15-4.5-4.5L6 21"/>',
    video: '<rect x="2.5" y="5" width="14" height="14" rx="2.5"/><path d="m16.5 10.2 5-2.8v9.2l-5-2.8z"/>',
    audio: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    document: '<path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M8.5 12h7M8.5 16h7"/>',
    archive: '<rect x="3" y="3" width="18" height="5" rx="1.2"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    parts: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    other: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.5L10 3.5H4a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2Z"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    download: '<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" stroke-width="2.8"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    warning: '<path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    retry: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.8-8.8"/><path d="m16.5 6.5 2.5 2.5M19 4l2.5 2.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    wifiOff: '<path d="m2 2 20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.5a10 10 0 0 1 3.2-2.1"/><path d="M14.5 9.3A10 10 0 0 1 19 12.5"/><path d="M2 8.8a15 15 0 0 1 4.2-2.9"/><path d="M10.7 5.2A15 15 0 0 1 22 8.8"/><path d="M12 20h.01"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    code: '<path d="m8 6-6 6 6 6"/><path d="m16 6 6 6-6 6"/>',
  };

  function icon(name, size = 18, cls = '') {
    const body = ICONS[name] || ICONS.other;
    return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Helpers                                                            */
  /* ------------------------------------------------------------------ */
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
  const escAttr = esc;

  const KINDS = ['image', 'video', 'audio', 'document', 'archive', 'other'];
  const KIND_META = [
    { key: 'all', label: 'All files', icon: 'files' },
    { key: 'image', label: 'Images', icon: 'image' },
    { key: 'video', label: 'Videos', icon: 'video' },
    { key: 'audio', label: 'Audio', icon: 'audio' },
    { key: 'document', label: 'Documents', icon: 'document' },
    { key: 'archive', label: 'Archives', icon: 'archive' },
    { key: 'other', label: 'Other', icon: 'other' },
  ];
  const KIND_LABEL = { image: 'Image', video: 'Video', audio: 'Audio', document: 'Document', archive: 'Archive', other: 'File' };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ACTIVE_STATUS = ['queued', 'uploading', 'waiting', 'downloading'];

  function kindCls(kind) { return KINDS.includes(kind) ? kind : 'other'; }
  function kindIcon(kind) { return KINDS.includes(kind) ? kind : 'other'; }
  function kindLabel(kind) { return KIND_LABEL[kind] || 'File'; }
  function isMultipart(it) { return !!(it && it.mediaType === 'multipart' && Array.isArray(it.parts) && it.parts.length); }
  function partCountOf(it) { return isMultipart(it) ? (Number(it.partCount) || it.parts.length) : 1; }
  function isIncompleteParts(it) { return isMultipart(it) && (it.complete === false || (it.parts || []).some((p) => p.missing)); }
  function multipartBadge(it) {
    if (!isMultipart(it)) return '';
    const count = partCountOf(it);
    const incomplete = isIncompleteParts(it);
    const label = `${incomplete ? 'Incomplete' : 'Multi-part'} · ${plural(count, 'part')}`;
    const title = incomplete
      ? 'Some parts are missing from Saved Messages'
      : `Stored as ${plural(count, 'part')} in Saved Messages; downloading reassembles one original file`;
    return `<span class="part-badge${incomplete ? ' incomplete' : ''}" title="${escAttr(title)}">${icon('parts', 12)}<span>${esc(label)}</span></span>`;
  }

  function normalizeTag(raw) {
    const t = String(raw == null ? '' : raw).trim().replace(/^#+/, '').replace(/[\s-]+/g, '_')
      .replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 64).toLowerCase();
    return /[\p{L}_]/u.test(t) ? t : '';
  }

  function fmtSize(bytes) {
    if (bytes == null || bytes === '' || !Number.isFinite(Number(bytes)) || Number(bytes) < 0) return '—';
    const b = Number(bytes);
    if (b < 1024) return `${Math.round(b)} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let v = b / 1024;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    const decimals = v >= 100 ? 0 : v >= 10 ? 1 : 2;
    return `${parseFloat(v.toFixed(decimals))} ${units[i]}`;
  }

  function fmtSpeed(bytesPerSec) {
    if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '';
    return `${fmtSize(bytesPerSec)}/s`;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function fmtDate(ts) {
    if (!ts) return '';
    const d = new Date(ts * 1000);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const dayStart = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diffDays = Math.round((dayStart(now) - dayStart(d)) / 86400000);
    const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    if (diffDays === 0) return `Today, ${hm}`;
    if (diffDays === 1) return `Yesterday, ${hm}`;
    if (d.getFullYear() === now.getFullYear()) return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
    return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }

  function fmtDateFull(ts) {
    if (!ts) return '—';
    const d = new Date(ts * 1000);
    if (Number.isNaN(d.getTime())) return '—';
    return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function timeAgo(ms) {
    const s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (s < 8) return 'just now';
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m} min ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} h ago`;
    return `${Math.floor(h / 24)} d ago`;
  }

  function plural(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'TC';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /* ------------------------------------------------------------------ */
  /*  State                                                              */
  /* ------------------------------------------------------------------ */
  function loadPref(key, fallback) { try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; } }
  function savePref(key, value) { try { if (value == null || value === '') localStorage.removeItem(key); else localStorage.setItem(key, value); } catch (e) { /* ignore */ } }

  const state = {
    screen: 'splash',
    me: null,
    items: [],
    lastSyncAt: 0,
    syncing: false,
    syncFound: 0,
    demo: false,
    selection: { type: 'all', value: null },
    search: '',
    sort: loadPref('tc.sort', 'newest'),
    view: loadPref('tc.view', 'list'),
    transfers: [],
    trayCollapsed: false,
    uploadDraft: null,
    uploadRunning: false,
    uploadStats: null,
    editDraft: null,
    preview: null,
    previewSeq: 0,
    deleteTarget: null,
    deleteBusy: false,
    deleteError: '',
    logoutBusy: false,
    logoutError: '',
    previewCache: new Map(),
    downloading: new Set(),
    offlineError: '',
    login: {
      step: 0, apiId: '', apiHash: '', phone: '', code: '', password: '',
      isCodeViaApp: true, phoneSent: '', busy: null, error: '', notice: '',
    },
    modal: null,
    lastFocus: null,
  };
  let stateEventVersion = 0;

  const els = {};

  /* ------------------------------------------------------------------ */
  /*  Boot                                                               */
  /* ------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    els.splash = $('splash');
    els.loginView = $('login-view');
    els.offlineView = $('offline-view');
    els.appView = $('app-view');
    els.modalRoot = $('modal-root');
    els.toastRoot = $('toast-root');
    els.dropOverlay = $('drop-overlay');
    els.searchInput = $('search-input');
    els.sortSelect = $('sort-select');
    els.fileArea = $('file-area');
    els.content = $('content');
    els.tray = $('transfer-tray');
    els.sidebarNav = $('sidebar-nav');

    initChrome();
    bindStatic();
    startTicker();

    try {
      cloud.onEvent(handleEvent);
      for (let attempt = 0; ; attempt++) {
        const version = stateEventVersion;
        const res = await cloud.getState();
        if (!res || !res.ok || !res.state) { showFatal((res && res.error) || 'Could not load the app state.'); return; }
        if (stateEventVersion === version || attempt >= 8) {
          applySnapshot(res.state);
          break;
        }
      }
    } catch (err) {
      showFatal(String((err && err.message) || err));
    }
  }

  function initChrome() {
    $('search-icon').innerHTML = icon('search', 18);
    $('select-chevron').innerHTML = icon('chevron', 15);
    $('view-list-btn').innerHTML = icon('list', 18);
    $('view-grid-btn').innerHTML = icon('grid', 17);
    $('drop-icon').innerHTML = icon('upload', 34);
    $('upload-btn').innerHTML = `${icon('upload', 17)}<span>Upload</span>`;
    els.sortSelect.value = state.sort;
  }

  function showFatal(message) {
    const sub = $('splash-sub');
    if (sub) sub.textContent = message || 'Something went wrong. Please restart the app.';
    const spinner = document.querySelector('.splash .spinner-dark');
    if (spinner) spinner.classList.add('hidden');
  }

  function startTicker() {
    setInterval(() => {
      if (state.screen === 'app') {
        renderSyncStatus();
      }
    }, 15000);
  }

  /* ------------------------------------------------------------------ */
  /*  Snapshot + events                                                  */
  /* ------------------------------------------------------------------ */
  function applySnapshot(s) {
    state.demo = !!s.demo;
    if (s.screen === 'login') {
      state.previewCache.clear();
      state.screen = 'login';
      state.items = [];
      state.transfers = [];
      state.search = '';
      state.selection = { type: 'all', value: null };
      state.modal = null;
      state.login = {
        step: 0, apiId: (s.prefill && s.prefill.apiId) || '', apiHash: (s.prefill && s.prefill.apiHash) || '',
        phone: (s.prefill && s.prefill.phoneNumber) || '', code: '', password: '',
        isCodeViaApp: true, phoneSent: '', busy: null, error: '', notice: s.notice || '',
      };
      if (els.modalRoot) els.modalRoot.innerHTML = '';
      if (els.searchInput) els.searchInput.value = '';
      renderTray();
      showView('login');
      renderLogin();
      return;
    }
    if (s.screen === 'offline') {
      state.offlineError = s.error || 'Network unavailable';
      showView('offline');
      renderOffline();
      return;
    }
    if (s.screen === 'app') {
      if (state.me && s.me && Number(state.me.id) !== Number(s.me.id)) state.previewCache.clear();
      state.me = s.me;
      state.items = Array.isArray(s.items) ? s.items : [];
      state.lastSyncAt = Number(s.lastSyncAt) || 0;
      state.syncing = !!s.syncing;
      state.screen = 'app';
      if (els.searchInput) els.searchInput.value = state.search;
      els.sortSelect.value = state.sort;
      showView('app');
      updateTopbar();
      renderAll();
    }
  }

  function handleEvent(ev) {
    if (!ev || !ev.type) return;
    if (ev.type === 'index' || ev.type === 'sync') stateEventVersion++;
    switch (ev.type) {
      case 'index': {
        state.items = Array.isArray(ev.items) ? ev.items : [];
        state.lastSyncAt = Number(ev.lastSyncAt) || 0;
        if (typeof ev.syncing === 'boolean') state.syncing = ev.syncing;
        if (state.screen !== 'app') return;
        if (state.modal === 'preview') {
          if (state.preview && !state.items.some((i) => i.id === state.preview.id)) {
            closeModal();
            showToast('That file is no longer in your Saved Messages.', 'info');
          } else {
            renderPreviewModal();
          }
        }
        updateTopbar();
        renderSidebar();
        renderContent();
        renderSyncStatus();
        break;
      }
      case 'sync': {
        state.syncing = !!ev.syncing;
        if (ev.syncing) state.syncFound = 0;
        if (state.screen === 'app') {
          updateSyncChrome();
          if (state.preview) { /* keep open */ }
        }
        break;
      }
      case 'sync-progress': {
        state.syncFound = Number(ev.count) || 0;
        if (state.screen === 'app') renderSyncStatus();
        break;
      }
      case 'transfer-progress': {
        handleTransferProgress(ev);
        break;
      }
      case 'toast': {
        showToast(ev.message || '', ev.kind || 'info');
        break;
      }
      default:
        break;
    }
  }

  function showView(name) {
    state.screen = name;
    els.splash.classList.add('hidden');
    els.loginView.classList.toggle('hidden', name !== 'login');
    els.offlineView.classList.toggle('hidden', name !== 'offline');
    els.appView.classList.toggle('hidden', name !== 'app');
  }

  function enterApp(me) {
    state.me = me;
    state.screen = 'app';
    state.modal = null;
    els.modalRoot.innerHTML = '';
    state.selection = { type: 'all', value: null };
    state.search = '';
    if (els.searchInput) els.searchInput.value = '';
    showView('app');
    updateTopbar();
    renderAll();
  }

  async function refreshState() {
    try {
      const res = await cloud.getState();
      if (res && res.ok) applySnapshot(res.state);
    } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ */
  /*  Toasts                                                             */
  /* ------------------------------------------------------------------ */
  function showToast(message, kind = 'info', duration = 4000) {
    if (!message) return;
    const root = els.toastRoot || $('toast-root');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    const ic = kind === 'success' ? 'check' : kind === 'error' ? 'warning' : 'info';
    el.innerHTML = `${icon(ic, 16)}<span>${esc(message)}</span>`;
    root.appendChild(el);
    while (root.children.length > 4) root.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 230);
    }, duration);
  }

  /* ------------------------------------------------------------------ */
  /*  Login                                                              */
  /* ------------------------------------------------------------------ */
  function loginProgress(step) {
    const names = ['API access', 'Verify', 'Password'];
    let html = '<div class="login-progress">';
    for (let i = 0; i < 3; i++) {
      const cls = i < step ? 'done' : i === step ? 'active' : '';
      const dot = i < step ? icon('check', 12) : String(i + 1);
      html += `<div class="step ${cls}"><span class="step-dot">${dot}</span><span>${names[i]}</span></div>`;
      if (i < 2) html += `<span class="step-line ${i < step ? 'done' : ''}"></span>`;
    }
    html += '</div>';
    return html;
  }

  function heroHtml() {
    return `
      <div class="login-hero">
        <div class="hero-grid"></div>
        <div class="hero-brand">
          <div class="brand-mark">${icon('cloud', 22)}</div>
          <span>Telegram Cloud</span>
        </div>
        <div class="hero-main">
          <span class="hero-eyebrow"><span class="dot"></span> Your Saved Messages, upgraded</span>
          <h1>Your files,<br/>at home in <em>your own cloud.</em></h1>
          <p class="hero-lead">Turn Telegram's Saved Messages into a calm, searchable drive. Upload once — every file lives in your own account, not on someone else's server.</p>
          <div class="hero-features">
            <div class="hero-feature">
              <div class="hero-feature-icon">${icon('shield', 19)}</div>
              <div><strong>Stored in your Telegram account</strong><span>Files are sent straight to your Saved Messages — no third-party storage in between.</span></div>
            </div>
            <div class="hero-feature">
              <div class="hero-feature-icon">${icon('hash', 19)}</div>
              <div><strong>Tags, descriptions &amp; instant search</strong><span>Group files your way and find them by name, type, tag or note.</span></div>
            </div>
            <div class="hero-feature">
              <div class="hero-feature-icon">${icon('image', 19)}</div>
              <div><strong>Compressed or original quality</strong><span>Send photos optimised for speed, or as files with every byte intact.</span></div>
            </div>
          </div>
        </div>
        <div class="hero-foot">${icon('lock', 14)} Private by design · your login never leaves this device</div>
      </div>`;
  }

  function renderLogin() {
    const l = state.login;
    let card = '';
    if (l.step === 0) {
      const autoId = !l.apiId ? ' data-autofocus' : (!l.apiHash ? '' : '');
      const autoHash = l.apiId && !l.apiHash ? ' data-autofocus' : '';
      const autoPhone = l.apiId && l.apiHash ? ' data-autofocus' : '';
      card = `
        ${loginProgress(0)}
        <h1 class="login-title">Connect your Telegram</h1>
        <p class="login-sub">Sign in with your own Telegram account. Telegram Cloud reads and writes only your <strong>Saved Messages</strong>.</p>
        ${l.notice ? `<div class="form-notice">${icon('info', 16)}<span>${esc(l.notice)}</span></div>` : ''}
        ${l.error ? `<div class="form-error" role="alert">${icon('warning', 16)}<span>${esc(l.error)}</span></div>` : ''}
        <form class="login-form" id="login-form" novalidate autocomplete="off">
          <div class="field-row">
            <div class="field">
              <label for="login-api-id">API ID</label>
              <div class="input-wrap">
                <span class="field-icon">${icon('code', 16)}</span>
                <input id="login-api-id" type="text" inputmode="numeric" placeholder="1234567" value="${escAttr(l.apiId)}" spellcheck="false" autocomplete="off"${autoId} />
              </div>
            </div>
            <div class="field">
              <label for="login-api-hash">API hash</label>
              <div class="input-wrap">
                <span class="field-icon">${icon('key', 16)}</span>
                <input id="login-api-hash" type="text" placeholder="32-character hash" value="${escAttr(l.apiHash)}" spellcheck="false" autocomplete="off"${autoHash} />
              </div>
            </div>
          </div>
          <div class="field">
            <label for="login-phone">Phone number</label>
            <div class="input-wrap">
              <span class="field-icon">${icon('phone', 16)}</span>
              <input id="login-phone" type="tel" placeholder="+213 555 123 456" value="${escAttr(l.phone)}" autocomplete="tel"${autoPhone} />
            </div>
            <div class="field-hint">Include your country code. Telegram will send a login code to this account.</div>
          </div>
          <button class="btn btn-primary btn-block" id="login-submit" type="submit"${l.busy ? ' disabled' : ''}>${l.busy ? `${icon('sync', 17, 'spin')}<span>Sending code…</span>` : `<span>Send login code</span>${icon('arrowRight', 17)}`}</button>
        </form>
        <div class="helper-card">
          ${icon('info', 17)}
          <p>Where do I get these? Open <button class="link-btn" type="button" data-login-action="open-api">my.telegram.org</button> → <strong>API development tools</strong> and create an app. Both values come from Telegram — they identify the app, not your password.</p>
        </div>
        <div class="login-foot">${icon('lock', 15)}<span>Your API hash and session are encrypted and stored only on this device with Windows DPAPI.</span></div>`;
    } else if (l.step === 1) {
      const where = l.isCodeViaApp ? 'in your Telegram app' : 'by SMS';
      card = `
        ${loginProgress(1)}
        <h1 class="login-title">Enter your code</h1>
        <p class="login-sub">We sent a login code to <strong>${esc(l.phoneSent || l.phone)}</strong> ${where}. Type the digits below to continue.</p>
        ${l.error ? `<div class="form-error" role="alert">${icon('warning', 16)}<span>${esc(l.error)}</span></div>` : ''}
        <form class="login-form" id="login-form" novalidate autocomplete="off">
          <div class="field">
            <label for="login-code">Login code</label>
            <div class="input-wrap">
              <input id="login-code" class="input-bare input-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="•••••" value="${escAttr(l.code)}" spellcheck="false" data-autofocus />
            </div>
          </div>
          <button class="btn btn-primary btn-block" id="login-submit" type="submit"${l.busy ? ' disabled' : ''}>${l.busy ? `${icon('sync', 17, 'spin')}<span>Verifying…</span>` : `<span>Verify code</span>${icon('arrowRight', 17)}`}</button>
        </form>
        <div class="login-alt">
          <button class="link-btn muted" type="button" data-login-action="change-number">Use a different number</button>
          <button class="link-btn" type="button" data-login-action="resend">Resend code</button>
        </div>
        <div class="helper-card">${icon('info', 17)}<p>Codes arrive from Telegram itself — never share one with anyone. If the code doesn't arrive, wait a moment and try resending it.</p></div>`;
    } else {
      card = `
        ${loginProgress(2)}
        <h1 class="login-title">Two-step verification</h1>
        <p class="login-sub">This account has an extra password. Enter your Telegram <strong>cloud password</strong> to finish signing in.</p>
        ${l.error ? `<div class="form-error" role="alert">${icon('warning', 16)}<span>${esc(l.error)}</span></div>` : ''}
        <form class="login-form" id="login-form" novalidate autocomplete="off">
          <div class="field">
            <label for="login-password">Cloud password</label>
            <div class="input-wrap">
              <span class="field-icon">${icon('lock', 16)}</span>
              <input id="login-password" type="password" placeholder="Your Telegram cloud password" value="${escAttr(l.password)}" autocomplete="current-password" data-autofocus />
            </div>
            <div class="field-hint">This is the password you set in Telegram's privacy settings — not the login code.</div>
          </div>
          <button class="btn btn-primary btn-block" id="login-submit" type="submit"${l.busy ? ' disabled' : ''}>${l.busy ? `${icon('sync', 17, 'spin')}<span>Unlocking…</span>` : `<span>Unlock &amp; continue</span>${icon('arrowRight', 17)}`}</button>
        </form>
        <div class="login-alt">
          <button class="link-btn muted" type="button" data-login-action="change-number">Use a different account</button>
        </div>
        <div class="login-foot">${icon('lock', 15)}<span>Your password is sent straight to Telegram to unlock the session. It is never stored by Telegram Cloud.</span></div>`;
    }
    els.loginView.innerHTML = `${heroHtml()}<div class="login-panel"><div class="login-card">${card}</div></div>`;
    const auto = els.loginView.querySelector('[data-autofocus]');
    if (auto) {
      try {
        auto.focus({ preventScroll: true });
        if (auto.tagName === 'INPUT' && auto.type !== 'password' && auto.value) auto.setSelectionRange(auto.value.length, auto.value.length);
      } catch (e) { /* ignore */ }
    }
  }

  function onLoginInput(e) {
    const t = e.target;
    if (!t || !t.id) return;
    const l = state.login;
    if (t.id === 'login-api-id') l.apiId = t.value.trim();
    else if (t.id === 'login-api-hash') l.apiHash = t.value.trim();
    else if (t.id === 'login-phone') l.phone = t.value;
    else if (t.id === 'login-code') {
      const digits = t.value.replace(/[^\d]/g, '').slice(0, 8);
      if (digits !== t.value) t.value = digits;
      l.code = digits;
    } else if (t.id === 'login-password') l.password = t.value;
  }

  async function onLoginSubmit(e) {
    if (!e.target || e.target.id !== 'login-form') return;
    e.preventDefault();
    const l = state.login;
    if (l.busy) return;
    if (l.step === 0) {
      l.apiId = ($('login-api-id') ? $('login-api-id').value : l.apiId).trim();
      l.apiHash = ($('login-api-hash') ? $('login-api-hash').value : l.apiHash).trim();
      l.phone = ($('login-phone') ? $('login-phone').value : l.phone).trim();
      l.error = '';
      l.notice = '';
      if (!l.apiId || !l.apiHash) { l.error = 'Enter both the API ID and API hash from my.telegram.org.'; renderLogin(); return; }
      if (!l.phone || l.phone.replace(/[^\d]/g, '').length < 7) { l.error = 'Enter your phone number with its country code, for example +213 555 123 456.'; renderLogin(); return; }
      l.busy = 'code';
      renderLogin();
      const res = await cloud.requestCode({ apiId: l.apiId, apiHash: l.apiHash, phoneNumber: l.phone });
      l.busy = null;
      if (res && res.ok) {
        l.step = 1;
        l.isCodeViaApp = !!res.isCodeViaApp;
        l.phoneSent = res.phoneNumber || l.phone;
        l.code = '';
        l.error = '';
      } else {
        l.error = (res && res.error) || 'Could not send the login code. Please try again.';
      }
      renderLogin();
    } else if (l.step === 1) {
      l.code = ($('login-code') ? $('login-code').value : l.code).replace(/[^\d]/g, '');
      l.error = '';
      if (l.code.length < 4) { l.error = 'Enter the code Telegram sent you.'; renderLogin(); return; }
      l.busy = 'verify';
      renderLogin();
      const res = await cloud.submitCode({ code: l.code });
      l.busy = null;
      if (res && res.ok && res.needPassword) {
        l.step = 2;
        l.password = '';
        l.error = '';
        renderLogin();
      } else if (res && res.ok && res.loggedIn) {
        l.code = ''; l.password = ''; l.busy = null; l.error = '';
        enterApp(res.me);
      } else {
        l.error = (res && res.error) || 'Could not verify the code. Please try again.';
        renderLogin();
      }
    } else if (l.step === 2) {
      l.password = $('login-password') ? $('login-password').value : l.password;
      l.error = '';
      if (!l.password) { l.error = 'Enter your two-step verification password.'; renderLogin(); return; }
      l.busy = 'password';
      renderLogin();
      const res = await cloud.submitPassword({ password: l.password });
      if (res && res.ok) {
        l.password = ''; l.code = ''; l.busy = null; l.error = '';
        enterApp(res.me);
      } else {
        l.busy = null;
        l.error = (res && res.error) || 'Could not verify the password. Please try again.';
        renderLogin();
      }
    }
  }

  async function onLoginClick(e) {
    const btn = e.target.closest('[data-login-action]');
    if (!btn) return;
    const action = btn.dataset.loginAction;
    const l = state.login;
    if (action === 'change-number') {
      l.step = 0; l.error = ''; l.notice = ''; l.code = ''; l.password = ''; l.busy = null;
      renderLogin();
    } else if (action === 'resend') {
      if (l.busy) return;
      l.error = '';
      const res = await cloud.resendCode();
      if (res && res.ok) {
        l.isCodeViaApp = !!res.isCodeViaApp;
        l.error = '';
        showToast('A new login code is on its way.', 'success');
        renderLogin();
      } else {
        l.error = (res && res.error) || 'Could not resend the code. Please try again.';
        renderLogin();
      }
    } else if (action === 'open-api') {
      cloud.openExternal({ url: 'https://my.telegram.org/apps' });
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Offline                                                            */
  /* ------------------------------------------------------------------ */
  function renderOffline() {
    els.offlineView.innerHTML = `
      <div class="offline-card">
        <div class="offline-icon">${icon('wifiOff', 30)}</div>
        <h2>Can't reach Telegram</h2>
        <p>Telegram Cloud couldn't connect to your account. Your files are safe in Telegram — this is only a connection problem.</p>
        <div class="offline-detail">${esc(state.offlineError || 'Network unavailable')}</div>
        <div class="offline-actions">
          <button class="btn btn-primary" id="offline-retry" type="button">${icon('retry', 17)}<span>Try again</span></button>
          <button class="link-btn muted" id="offline-signout" type="button">Sign out</button>
        </div>
      </div>`;
    $('offline-retry').addEventListener('click', onOfflineRetry);
    $('offline-signout').addEventListener('click', onOfflineSignout);
  }

  async function onOfflineRetry() {
    const btn = $('offline-retry');
    if (btn) { btn.disabled = true; btn.innerHTML = `${icon('sync', 17, 'spin')}<span>Reconnecting…</span>`; }
    const res = await cloud.reconnect();
    if (res && res.ok) {
      await refreshState();
      return;
    }
    const st = await cloud.getState();
    if (st && st.ok && st.state.screen === 'offline') {
      state.offlineError = (res && res.error) || st.state.error || 'Network unavailable';
      renderOffline();
      showToast(state.offlineError, 'error');
    } else if (st && st.ok) {
      applySnapshot(st.state);
    } else {
      renderOffline();
    }
  }

  async function onOfflineSignout() {
    await cloud.logout();
    await refreshState();
  }

  /* ------------------------------------------------------------------ */
  /*  Top bar / sidebar / content                                        */
  /* ------------------------------------------------------------------ */
  function updateTopbar() {
    els.sortSelect.value = state.sort;
    document.querySelectorAll('.view-toggle [data-view]').forEach((b) => {
      const active = b.dataset.view === state.view;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateSyncChrome();
  }

  function updateSyncChrome() {
    const btn = $('sync-btn');
    if (btn) {
      btn.innerHTML = `${icon('sync', 17, state.syncing ? 'spin' : '')}<span class="btn-label">${state.syncing ? 'Syncing' : 'Sync'}</span>`;
      btn.title = state.syncing ? 'Syncing with Saved Messages…' : 'Sync with Saved Messages';
    }
    renderSyncStatus();
  }

  function renderSyncStatus() {
    const el = $('sync-status');
    if (!el) return;
    if (state.syncing) {
      const found = state.syncFound ? ` · ${state.syncFound} found` : '';
      el.innerHTML = `<span class="sync-dot busy"></span><span>Syncing with Telegram${found}…</span>`;
    } else if (state.lastSyncAt) {
      el.innerHTML = `<span class="sync-dot"></span><span>Synced ${esc(timeAgo(state.lastSyncAt))}</span>`;
    } else {
      el.innerHTML = `<span class="sync-dot" style="background:#b6c2d2;box-shadow:none"></span><span>Not synced yet</span>`;
    }
  }

  function tagCounts() {
    const map = new Map();
    for (const it of state.items) {
      for (const t of it.tags || []) map.set(t, (map.get(t) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function renderSidebar() {
    if (!state.me) return;
    const activeKind = state.selection.type === 'all' ? 'all' : state.selection.type === 'kind' ? state.selection.value : null;
    const kindCounts = { all: state.items.length, image: 0, video: 0, audio: 0, document: 0, archive: 0, other: 0 };
    for (const it of state.items) { const k = kindCls(it.kind); kindCounts[k] = (kindCounts[k] || 0) + 1; }
    let nav = '<div class="nav-label">Library</div>';
    for (const k of KIND_META) {
      nav += `<button type="button" class="nav-item${activeKind === k.key ? ' active' : ''}" data-action="select-filter" data-filter-type="kind" data-filter-value="${k.key}">
        <span class="nav-ic k-${k.key}">${icon(k.icon, 16)}</span><span class="nav-text">${k.label}</span><span class="nav-count">${kindCounts[k.key] || 0}</span></button>`;
    }
    nav += '<div class="nav-label">Tags</div>';
    const tags = tagCounts();
    if (!tags.length) {
      nav += '<div class="nav-empty-tags">No tags yet. Add tags while uploading to group files your way.</div>';
    } else {
      for (const [tag, count] of tags) {
        const active = state.selection.type === 'tag' && state.selection.value === tag;
        nav += `<button type="button" class="nav-item${active ? ' active' : ''}" data-action="select-filter" data-filter-type="tag" data-filter-value="${escAttr(tag)}" title="#${escAttr(tag)}">
          <span class="nav-ic k-tag">${icon('hash', 15)}</span><span class="nav-text">#${esc(tag)}</span><span class="nav-count">${count}</span></button>`;
      }
    }
    els.sidebarNav.innerHTML = nav;

    const sub = $('brand-sub');
    if (sub) {
      sub.textContent = state.demo ? 'Demo mode · sample library' : 'Saved Messages drive';
      sub.classList.toggle('demo', state.demo);
    }
    const name = (state.me && (state.me.name || [state.me.firstName, state.me.lastName].filter(Boolean).join(' '))) || 'Telegram account';
    const userSub = state.demo ? 'Local demo · no login needed' : (state.me.username ? '@' + state.me.username : (state.me.phone || 'Saved Messages'));
    $('user-chip').innerHTML = `
      <div class="avatar">${esc(initials(name))}</div>
      <div class="user-text"><span class="user-name">${esc(name)}</span><span class="user-sub${state.demo ? ' demo' : ''}">${esc(userSub)}</span></div>`;
    $('logout-btn').innerHTML = `${icon('logout', 16)}<span>${state.demo ? 'Exit demo' : 'Sign out'}</span>`;
  }

  function modalOpened(name) {
    state.modal = name;
    state.lastFocus = document.activeElement;
  }

  function openModalRoot(html, focusSelector) {
    els.modalRoot.innerHTML = html;
    requestAnimationFrame(() => {
      let target = null;
      if (focusSelector) target = els.modalRoot.querySelector(focusSelector);
      if (!target) target = els.modalRoot.querySelector('[data-autofocus]');
      if (!target) target = els.modalRoot.querySelector('.modal');
      if (target) { try { target.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    });
  }

  function closeModal(keepFocus) {
    if (!state.modal) return;
    els.modalRoot.querySelectorAll('video, audio').forEach((m) => { try { m.pause(); } catch (e) { /* ignore */ } });
    if (state.modal === 'upload') { state.uploadDraft = null; }
    if (state.modal === 'edit') { state.editDraft = null; }
    if (state.modal === 'preview') { state.preview = null; }
    state.modal = null;
    els.modalRoot.innerHTML = '';
    if (!keepFocus && state.lastFocus && document.contains(state.lastFocus)) {
      try { state.lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
    state.lastFocus = null;
  }

  /* ------------------------------------------------------------------ */
  /*  Library view                                                       */
  /* ------------------------------------------------------------------ */
  function selectionLabel() {
    if (state.selection.type === 'tag') return '#' + state.selection.value;
    if (state.selection.type === 'kind') {
      const m = KIND_META.find((k) => k.key === state.selection.value);
      return m ? m.label : 'Files';
    }
    return 'All files';
  }

  function filteredItems() {
    const q = state.search.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    const list = state.items.filter((it) => {
      if (state.selection.type === 'kind' && state.selection.value !== 'all' && kindCls(it.kind) !== state.selection.value) return false;
      if (state.selection.type === 'tag' && !(it.tags || []).includes(state.selection.value)) return false;
      if (tokens.length) {
        const hay = [it.fileName, it.description, (it.tags || []).map((t) => '#' + t).join(' '), it.caption, it.ext, it.kind, kindLabel(it.kind)]
          .join(' ').toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
    const sorters = {
      newest: (a, b) => (b.date - a.date) || (b.id - a.id),
      oldest: (a, b) => (a.date - b.date) || (a.id - b.id),
      name: (a, b) => String(a.fileName).localeCompare(String(b.fileName), undefined, { sensitivity: 'base', numeric: true }),
      size: (a, b) => ((b.size || 0) - (a.size || 0)) || (b.date - a.date),
    };
    list.sort(sorters[state.sort] || sorters.newest);
    return list;
  }

  function renderContent() {
    const list = filteredItems();
    const title = selectionLabel();
    const totalSize = list.reduce((sum, it) => sum + (Number(it.size) || 0), 0);
    $('view-title').textContent = title;
    let sub = '';
    if (state.search.trim()) {
      sub = `${plural(list.length, 'result')} for “${state.search.trim()}”${list.length ? ` · ${fmtSize(totalSize)}` : ''}`;
    } else {
      sub = `${plural(list.length, 'file')} · ${fmtSize(totalSize)}`;
    }
    $('view-subtitle').textContent = sub;
    renderFiles(list);
  }

  function fileActionsHtml(it) {
    const nameAttr = escAttr(it.fileName);
    return `
      <button type="button" class="icon-btn" data-action="download" data-id="${it.id}" title="Download" aria-label="Download ${nameAttr}">${icon('download', 17)}</button>
      <button type="button" class="icon-btn" data-action="edit" data-id="${it.id}" title="Edit description &amp; tags" aria-label="Edit details for ${nameAttr}">${icon('edit', 16)}</button>
      <button type="button" class="icon-btn danger" data-action="delete" data-id="${it.id}" title="Delete" aria-label="Delete ${nameAttr}">${icon('trash', 16)}</button>`;
  }

  function tagsHtml(it, clickable) {
    const tags = it.tags || [];
    if (!tags.length) return '<span class="tag-none">—</span>';
    return tags.map((t) => clickable
      ? `<button type="button" class="tag-chip" data-action="filter-tag" data-tag="${escAttr(t)}" title="Filter by #${escAttr(t)}">#${esc(t)}</button>`
      : `<span class="tag-chip">#${esc(t)}</span>`).join('');
  }

  function rowHtml(it) {
    const nameAttr = escAttr(it.fileName);
    const kind = kindCls(it.kind);
    const multi = isMultipart(it);
    const metaBits = [];
    if (it.ext) metaBits.push(esc(it.ext.toUpperCase()));
    else metaBits.push(esc(kindLabel(kind)));
    if (it.date) metaBits.push(esc(fmtDate(it.date)));
    return `
      <div class="file-row" role="row" tabindex="0" data-id="${it.id}" data-action="preview" aria-label="Open ${nameAttr}">
        <div class="file-main">
          <div class="file-icon k-${kind}">${icon(kindIcon(kind), 21)}</div>
          <div class="file-text">
            <div class="file-name" title="${nameAttr}">${esc(it.fileName)}</div>
            <div class="file-meta">${metaBits.join(' <span class="sep">·</span> ')}${multi ? ` <span class="sep">·</span> ${multipartBadge(it)}` : ''}</div>
          </div>
        </div>
        <div class="file-tags">${tagsHtml(it, true)}</div>
        <div class="file-size">${fmtSize(it.size)}</div>
        <div class="file-actions">${fileActionsHtml(it)}</div>
      </div>`;
  }

  function cardHtml(it) {
    const nameAttr = escAttr(it.fileName);
    const kind = kindCls(it.kind);
    const tags = it.tags || [];
    const badge = multipartBadge(it);
    return `
      <div class="file-card" tabindex="0" data-id="${it.id}" data-action="preview" aria-label="Open ${nameAttr}">
        <div class="card-top">
          <div class="file-icon k-${kind}">${icon(kindIcon(kind), 25)}</div>
          <div class="card-actions">${fileActionsHtml(it)}</div>
        </div>
        <div class="card-name" title="${nameAttr}">${esc(it.fileName)}</div>
        <div class="card-meta">${fmtSize(it.size)}${it.date ? ` · ${esc(fmtDate(it.date))}` : ''}</div>
        ${badge ? `<div class="card-badges">${badge}</div>` : ''}
        <div class="card-tags">${tags.length ? tags.slice(0, 6).map((t) => `<button type="button" class="tag-chip" data-action="filter-tag" data-tag="${escAttr(t)}" title="Filter by #${escAttr(t)}">#${esc(t)}</button>`).join('') : ''}</div>
      </div>`;
  }

  function renderFiles(list) {
    if (!list.length) {
      if (!state.items.length) {
        els.fileArea.innerHTML = `
          <div class="empty">
            <div class="empty-art">${icon('upload', 36)}</div>
            <h2>Your cloud is empty</h2>
            <p>Upload files and they'll be saved privately in your Telegram Saved Messages — with tags, descriptions and previews right here.</p>
            <button class="btn btn-primary" type="button" data-action="pick-upload">${icon('upload', 17)}<span>Upload files</span></button>
          </div>`;
      } else {
        els.fileArea.innerHTML = `
          <div class="empty">
            <div class="empty-art">${icon('search', 36)}</div>
            <h2>No matching files</h2>
            <p>Try a different search, or clear the active filter to see everything in your cloud again.</p>
            <button class="btn btn-soft" type="button" data-action="clear-filters">${icon('x', 16)}<span>Clear search &amp; filters</span></button>
          </div>`;
      }
      return;
    }
    if (state.view === 'grid') {
      els.fileArea.innerHTML = `<div class="file-grid">${list.map(cardHtml).join('')}</div>`;
    } else {
      els.fileArea.innerHTML = `
        <div class="file-table" role="table" aria-label="Files">
          <div class="file-head" role="row">
            <div>Name</div><div>Tags</div><div>Size</div><div class="th-actions">Actions</div>
          </div>
          ${list.map(rowHtml).join('')}
        </div>`;
    }
  }

  function renderAll() {
    renderSidebar();
    updateTopbar();
    renderContent();
    renderTray();
  }

  function refreshLibrary() {
    renderSidebar();
    renderContent();
  }

  function selectFilter(type, value) {
    if (type === 'kind') state.selection = value === 'all' ? { type: 'all', value: null } : { type: 'kind', value };
    else if (type === 'tag') state.selection = { type: 'tag', value };
    renderSidebar();
    renderContent();
    if (els.content) els.content.scrollTop = 0;
  }

  function clearFilters() {
    state.search = '';
    if (els.searchInput) els.searchInput.value = '';
    state.selection = { type: 'all', value: null };
    renderSidebar();
    renderContent();
  }

  /* ------------------------------------------------------------------ */
  /*  File-area interactions                                             */
  /* ------------------------------------------------------------------ */
  function onFileAreaClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'pick-upload') { pickAndOpenUpload(); return; }
    if (action === 'clear-filters') { clearFilters(); return; }
    if (action === 'filter-tag') { e.stopPropagation(); selectFilter('tag', el.dataset.tag); return; }
    const row = el.closest('[data-id]');
    const id = Number(el.dataset.id || (row && row.dataset.id));
    if (!id) return;
    if (action === 'preview') { openPreview(id); }
    else if (action === 'download') { e.stopPropagation(); startDownload(id); }
    else if (action === 'edit') { e.stopPropagation(); openEdit(id); }
    else if (action === 'delete') { e.stopPropagation(); openDelete(id); }
  }

  function onFileAreaKeydown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target;
    if (target && target.matches && target.matches('.file-row, .file-card')) {
      e.preventDefault();
      const id = Number(target.dataset.id);
      if (id) openPreview(id);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Upload flow                                                        */
  /* ------------------------------------------------------------------ */
  async function pickAndOpenUpload() {
    if (state.screen !== 'app') return;
    const res = await cloud.pickFiles();
    if (!res || !res.ok) { showToast((res && res.error) || 'Could not open the file picker.', 'error'); return; }
    if (!res.files || !res.files.length) return;
    if (state.modal) closeModal(true);
    openUploadModal(res.files);
  }

  function openUploadModal(files) {
    const storedMode = loadPref('tc.uploadMode', '');
    state.uploadDraft = {
      files: files.slice(),
      tags: [],
      description: '',
      mode: storedMode === 'compressed' ? 'compressed' : 'file',
      remember: storedMode === 'compressed' || storedMode === 'file',
      tagTyping: '',
    };
    modalOpened('upload');
    renderUploadModal();
  }

  function renderUploadModal() {
    const d = state.uploadDraft;
    if (!d) return;
    const compressible = d.files.filter((f) => f.compressible);
    const hasCompressible = compressible.length > 0;
    const multipartFiles = d.files.filter((f) => Number(f.partCount) > 1);
    const totalBytes = d.files.reduce((sum, f) => sum + (Number(f.size) || 0), 0);
    const n = d.files.length;

    const fileRows = d.files.map((f, i) => `
      <div class="upload-file">
        <div class="file-icon k-${kindCls(f.kind)}">${icon(kindIcon(f.kind), 17)}</div>
        <div class="upload-file-text">
          <div class="upload-file-name" title="${escAttr(f.name)}">${esc(f.name)}</div>
          <div class="upload-file-meta">${fmtSize(f.size)} · ${esc(kindLabel(f.kind))}${f.compressible ? ' · can be compressed' : ''}${Number(f.partCount) > 1 ? ` · stored as ${plural(Number(f.partCount), 'part')}` : ''}</div>
        </div>
        <button type="button" class="icon-btn" data-remove-upload="${i}" title="Remove from upload" aria-label="Remove ${escAttr(f.name)} from upload">${icon('x', 15)}</button>
      </div>`).join('');

    let qualityHtml = '';
    if (hasCompressible) {
      qualityHtml = `
        <div class="form-label"><span>Photo quality</span><span class="optional">${plural(compressible.length, 'photo')} eligible</span></div>
        <div class="mode-cards" id="upload-mode-cards">
          <label class="mode-card">
            <input type="radio" name="upload-mode" value="compressed"${d.mode === 'compressed' ? ' checked' : ''} />
            <span class="mode-dot"></span>
            <span class="mode-copy"><strong>Compressed</strong><span>Faster and smaller. Telegram re-encodes JPG and PNG photos and may lower their resolution.</span></span>
          </label>
          <label class="mode-card">
            <input type="radio" name="upload-mode" value="file"${d.mode === 'file' ? ' checked' : ''} />
            <span class="mode-dot"></span>
            <span class="mode-copy"><strong>As file <span class="pill">Original</span></strong><span>Keeps full quality and the original filename. Large files are split into parts automatically.</span></span>
          </label>
        </div>
        <div class="remember-row"><label class="remember"><input type="checkbox" id="upload-remember"${d.remember ? ' checked' : ''} /> Remember my choice</label></div>
        <p class="form-hint">Compression applies only to JPG and PNG photos under 10 MB. Every other file is always sent as an original file.</p>`;
    } else {
      qualityHtml = `<div class="mode-info">${icon('shield', 18)}<span>These files will be uploaded as original files — nothing is recompressed or converted.</span></div>`;
    }

    const html = `
      <div class="modal-backdrop">
        <div class="modal modal-upload" role="dialog" aria-modal="true" aria-labelledby="upload-title" tabindex="-1">
          <div class="modal-head">
            <div class="modal-head-icon">${icon('upload', 21)}</div>
            <div class="modal-head-text">
              <h2 id="upload-title">Upload to Telegram</h2>
              <div class="modal-sub">${n === 1 ? 'This file goes' : `These ${n} files go`} straight into your Saved Messages${totalBytes ? ` · ${fmtSize(totalBytes)}` : ''}</div>
            </div>
            <button type="button" class="icon-btn modal-close" data-modal-close aria-label="Close">${icon('x', 19)}</button>
          </div>
          <div class="modal-body">
            <div class="upload-files" id="upload-file-list" aria-label="Selected files">${fileRows}</div>
            <div class="form-group">
              <div class="form-label"><span>Tags</span><span class="optional">optional · stored as Telegram hashtags</span></div>
              <div class="tag-input" id="upload-tag-box">
                <span id="upload-tag-chips"></span>
                <input id="upload-tag-field" type="text" placeholder="Add a tag and press Enter" autocomplete="off" spellcheck="false" maxlength="40" aria-label="Add a tag" />
              </div>
              <div id="upload-tag-suggest"></div>
              <div class="form-hint">Tags group files across the sidebar — try work, invoices or travel. Press Enter or comma to add one.</div>
            </div>
            <div class="form-group">
              <div class="form-label"><span>Description</span><span class="optional">optional · searchable later</span></div>
              <textarea id="upload-desc" class="textarea" maxlength="1000" placeholder="What's inside? A short note is saved with the file…">${esc(d.description)}</textarea>
            </div>
            <div class="form-group" id="upload-quality">${qualityHtml}</div>
          </div>
          <div class="modal-foot">
            <span class="modal-foot-note">${multipartFiles.length ? `Large files are stored in multiple parts and reassembled into one file on download.${hasCompressible ? ` ${plural(compressible.length, 'photo')} can be compressed.` : ''}` : hasCompressible ? `${plural(compressible.length, 'photo')} can be compressed; everything else uploads as a file.` : 'All files are uploaded as originals.'}</span>
            <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="upload-submit" type="button">${icon('upload', 17)}<span>Upload ${plural(n, 'file')}</span></button>
          </div>
        </div>
      </div>`;
    openModalRoot(html, '#upload-tag-field');

    const tagField = $('upload-tag-field');
    const tagBox = $('upload-tag-box');
    const chips = $('upload-tag-chips');
    const suggest = $('upload-tag-suggest');
    const descEl = $('upload-desc');
    if (tagField) tagField.value = d.tagTyping || '';
    updateUploadTagUI();

    function updateUploadTagUI() {
      if (!chips || !tagField) return;
      chips.innerHTML = d.tags.map((t) => `<span class="tag-pill">#${esc(t)}<button type="button" data-remove-tag="${escAttr(t)}" aria-label="Remove tag ${escAttr(t)}">${icon('x', 11)}</button></span>`).join('');
      const suggestions = tagCounts().map(([t]) => t).filter((t) => !d.tags.includes(t)).slice(0, 7);
      if (suggest) {
        suggest.innerHTML = suggestions.length
          ? `<div class="tag-suggest"><span class="tag-suggest-label">From your library</span>${suggestions.map((t) => `<button type="button" class="tag-suggest-btn" data-suggest-tag="${escAttr(t)}">#${esc(t)}</button>`).join('')}</div>`
          : '';
      }
    }

    function addTag(raw) {
      const t = normalizeTag(raw);
      if (!t) return false;
      if (!d.tags.includes(t)) {
        if (d.tags.length >= 20) { showToast('You can attach up to 20 tags to an upload.', 'info'); return false; }
        d.tags.push(t);
      }
      d.tagTyping = '';
      if (tagField) tagField.value = '';
      updateUploadTagUI();
      return true;
    }

    if (descEl) descEl.addEventListener('input', () => { d.description = descEl.value; });
    if (tagBox) tagBox.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (tagField) tagField.focus();
    });
    if (chips) chips.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-remove-tag]');
      if (!rm) return;
      const tag = rm.dataset.removeTag;
      d.tags = d.tags.filter((t) => t !== tag);
      updateUploadTagUI();
      if (tagField) tagField.focus();
    });
    if (suggest) suggest.addEventListener('click', (e) => {
      const sb = e.target.closest('[data-suggest-tag]');
      if (!sb) return;
      addTag(sb.dataset.suggestTag);
      if (tagField) tagField.focus();
    });
    if (tagField) {
      tagField.addEventListener('input', () => {
        d.tagTyping = tagField.value;
        if (/[,،]$/.test(tagField.value)) addTag(tagField.value);
      });
      tagField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          addTag(tagField.value);
        } else if (e.key === 'Backspace' && !tagField.value && d.tags.length) {
          d.tags.pop();
          updateUploadTagUI();
        }
      });
    }
    const fileList = $('upload-file-list');
    if (fileList) fileList.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-remove-upload]');
      if (!rm) return;
      d.description = descEl ? descEl.value : d.description;
      d.tagTyping = tagField ? tagField.value : d.tagTyping;
      d.files.splice(Number(rm.dataset.removeUpload), 1);
      if (!d.files.length) { closeModal(); return; }
      if (d.tags.length === 0) { /* keep */ }
      renderUploadModal();
    });
    els.modalRoot.querySelectorAll('input[name="upload-mode"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        d.mode = radio.value === 'compressed' ? 'compressed' : 'file';
        if (d.remember) savePref('tc.uploadMode', d.mode);
      });
    });
    const rememberEl = $('upload-remember');
    if (rememberEl) rememberEl.addEventListener('change', () => {
      d.remember = rememberEl.checked;
      if (d.remember) savePref('tc.uploadMode', d.mode);
      else savePref('tc.uploadMode', null);
    });
    const submitBtn = $('upload-submit');
    if (submitBtn) submitBtn.addEventListener('click', () => {
      if (tagField && tagField.value.trim()) {
        d.tagTyping = tagField.value;
        addTag(tagField.value);
      }
      if (descEl) d.description = descEl.value;
      const files = d.files.slice();
      if (!files.length) { closeModal(); return; }
      if (d.remember) savePref('tc.uploadMode', d.mode);
      else savePref('tc.uploadMode', null);
      const options = { tags: d.tags.slice(), description: d.description.trim(), mode: d.mode };
      state.uploadDraft = null;
      closeModal();
      enqueueUploads(files, options);
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Upload queue                                                       */
  /* ------------------------------------------------------------------ */
  function enqueueUploads(files, options) {
    const base = `up-${Date.now().toString(36)}`;
    if (!state.uploadRunning) state.uploadStats = { total: 0, done: 0, failed: 0 };
    if (!state.uploadStats) state.uploadStats = { total: 0, done: 0, failed: 0 };
    const jobs = files.map((f, i) => ({
      id: `${base}-${i}`, direction: 'upload', name: f.name, size: f.size, kind: f.kind,
      progress: 0, status: 'queued', phase: 'queued', error: '', speed: 0,
      _file: { path: f.path, name: f.name, size: f.size }, _options: { tags: options.tags, description: options.description, mode: options.mode },
      _lastT: 0, _lastP: 0,
    }));
    state.uploadStats.total += jobs.length;
    state.transfers.push(...jobs);
    state.trayCollapsed = false;
    renderTray();
    processUploadQueue();
  }

  async function processUploadQueue() {
    if (state.uploadRunning) return;
    state.uploadRunning = true;
    try {
      for (;;) {
        const job = state.transfers.find((t) => t.direction === 'upload' && t.status === 'queued');
        if (!job) break;
        job.status = 'uploading';
        job.phase = 'uploading';
        job.progress = 0;
        job.error = '';
        job.speed = 0;
        job._lastT = Date.now();
        job._lastP = 0;
        renderTray();
        let res = null;
        try {
          res = await cloud.upload({
            jobId: job.id, path: job._file.path, tags: job._options.tags,
            description: job._options.description, mode: job._options.mode,
          });
        } catch (err) {
          res = { ok: false, error: String((err && err.message) || err) };
        }
        if (res && res.ok) {
          job.status = 'done';
          job.progress = 1;
          job.phase = 'done';
          job.itemId = res.item && res.item.id;
          if (state.uploadStats) state.uploadStats.done += 1;
          if (res.item) {
            const idx = state.items.findIndex((i) => i.id === res.item.id);
            if (idx >= 0) state.items[idx] = res.item; else state.items.unshift(res.item);
          }
        } else {
          job.status = 'error';
          job.phase = 'error';
          job.error = (res && res.error) || 'Upload failed.';
          if (state.uploadStats) state.uploadStats.failed += 1;
        }
        renderTray();
        if (state.screen === 'app') refreshLibrary();
      }
    } finally {
      state.uploadRunning = false;
      const stats = state.uploadStats;
      state.uploadStats = null;
      if (stats && stats.total > 0) {
        if (stats.failed === 0) showToast(`${plural(stats.done, 'file')} uploaded to your Saved Messages.`, 'success');
        else if (stats.done === 0) showToast(`${plural(stats.failed, 'upload')} failed. Check the transfer tray for details.`, 'error', 5200);
        else showToast(`${stats.done} uploaded, ${stats.failed} failed. Check the transfer tray for details.`, 'info', 5200);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Downloads                                                          */
  /* ------------------------------------------------------------------ */
  async function startDownload(id) {
    const it = state.items.find((i) => i.id === id);
    if (!it) { showToast('That file is no longer in your library.', 'error'); return; }
    if (state.downloading.has(id)) { showToast('That file is already being saved — check the transfer tray.', 'info'); return; }
    const jobId = `dl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const job = {
      id: jobId, direction: 'download', itemId: id, name: it.fileName, size: it.size, kind: it.kind,
      progress: 0, status: 'waiting', phase: 'choose', error: '', speed: 0, _lastT: 0, _lastP: 0,
    };
    state.downloading.add(id);
    state.transfers.push(job);
    state.trayCollapsed = false;
    renderTray();
    let res = null;
    try {
      res = await cloud.download({ id, jobId });
    } catch (err) {
      res = { ok: false, error: String((err && err.message) || err) };
    }
    state.downloading.delete(id);
    if (!state.transfers.includes(job)) { renderTray(); return; }
    if (res && res.ok && res.canceled) {
      state.transfers = state.transfers.filter((t) => t !== job);
    } else if (res && res.ok) {
      job.status = 'done';
      job.progress = 1;
      job.phase = 'done';
      job.savedPath = res.path || '';
      job.name = res.fileName || job.name;
      showToast(`Saved “${job.name}”.`, 'success');
    } else {
      job.status = 'error';
      job.phase = 'error';
      job.error = (res && res.error) || 'Download failed.';
      showToast(job.error, 'error', 5200);
    }
    renderTray();
  }

  /* ------------------------------------------------------------------ */
  /*  Transfer progress + tray                                           */
  /* ------------------------------------------------------------------ */
  function handleTransferProgress(ev) {
    const job = state.transfers.find((t) => t.id === ev.id);
    if (!job || job.status === 'done' || job.status === 'error') return;
    const p = Math.max(0, Math.min(1, Number(ev.progress) || 0));
    const now = Date.now();
    if (job._lastT && p > job._lastP && now > job._lastT && job.size) {
      const inst = ((p - job._lastP) * job.size) / ((now - job._lastT) / 1000);
      job.speed = job.speed ? job.speed * 0.65 + inst * 0.35 : inst;
    }
    job._lastP = p;
    job._lastT = now;
    job.progress = p;
    job.phase = ev.phase || job.phase;
    if (job.direction === 'download') job.status = 'downloading';
    renderTray();
  }

  function trayStatusText(t) {
    const pct = Math.round((t.progress || 0) * 100);
    if (t.direction === 'upload') {
      if (t.status === 'queued') return 'Waiting in queue';
      if (t.status === 'uploading') {
        if (t.phase === 'processing' || pct >= 100) return 'Finishing up on Telegram…';
        const sp = fmtSpeed(t.speed);
        return `Uploading${sp ? ` · ${sp}` : '…'}`;
      }
      if (t.status === 'done') return 'Uploaded to Saved Messages';
      return t.error || 'Upload failed.';
    }
    if (t.status === 'waiting') return 'Choose where to save…';
    if (t.status === 'downloading') {
      const sp = fmtSpeed(t.speed);
      return `Downloading${sp ? ` · ${sp}` : '…'}`;
    }
    if (t.status === 'done') return '';
    return t.error || 'Download failed.';
  }

  function trayItemHtml(t) {
    const kind = kindCls(t.kind);
    const pct = Math.round((t.progress || 0) * 100);
    let pctHtml = '';
    if (t.status === 'done') pctHtml = `<span class="tray-pct done">${icon('check', 14)}</span>`;
    else if (t.status === 'error') pctHtml = `<span class="tray-pct error">${icon('warning', 13)}</span>`;
    else if (t.status === 'queued' || t.status === 'waiting') pctHtml = '<span class="tray-pct">—</span>';
    else pctHtml = `<span class="tray-pct">${pct}%</span>`;
    const barCls = t.status === 'done' ? ' done' : t.status === 'error' ? ' error' : '';
    const width = t.status === 'done' ? 100 : Math.max(0, Math.min(100, pct));
    const statusText = trayStatusText(t);
    const statusCls = t.status === 'error' ? ' error' : '';
    let inline = '';
    if (t.direction === 'download' && t.status === 'done') {
      const parts = String(t.savedPath || '').split(/[\\/]/);
      const folder = parts.length > 1 ? parts[parts.length - 2] : '';
      inline = `<button type="button" class="link-inline" data-tray-action="show" data-id="${escAttr(t.id)}">Show in folder</button>`;
      const statusInline = `Saved${folder ? ` to ${folder}` : ''}`;
      return trayWithStatus(t, kind, pctHtml, barCls, width, `<span class="tray-status${statusCls}">${esc(statusInline)}${inline}</span>`, '');
    }
    let action = '';
    if (t.status === 'error') {
      action = `<button type="button" class="icon-btn" data-tray-action="retry" data-id="${escAttr(t.id)}" title="Retry" aria-label="Retry ${escAttr(t.name)}">${icon('retry', 15)}</button>`;
    }
    if (t.status === 'done' || t.status === 'error') {
      action += `<button type="button" class="icon-btn" data-tray-action="dismiss" data-id="${escAttr(t.id)}" title="Dismiss" aria-label="Dismiss ${escAttr(t.name)}">${icon('x', 15)}</button>`;
    }
    return trayWithStatus(t, kind, pctHtml, barCls, width, `<div class="tray-status${statusCls}">${esc(statusText)}</div>`, action);
  }

  function trayWithStatus(t, kind, pctHtml, barCls, width, statusHtml, actionHtml) {
    return `
      <div class="tray-item" data-transfer-id="${escAttr(t.id)}">
        <div class="tray-ic k-${kind}">${icon(kindIcon(kind), 17)}</div>
        <div class="tray-info">
          <div class="tray-line"><span class="tray-filename" title="${escAttr(t.name)}">${esc(t.name)}</span>${pctHtml}</div>
          <div class="tray-bar${barCls}"><div class="bar" style="width:${width}%"></div></div>
          ${statusHtml}
        </div>
        ${actionHtml ? `<div class="tray-actions">${actionHtml}</div>` : ''}
      </div>`;
  }

  function renderTray() {
    const tray = els.tray || $('transfer-tray');
    if (!tray) return;
    const list = state.transfers;
    if (!list.length) {
      tray.classList.add('hidden');
      tray.innerHTML = '';
      return;
    }
    const prevBody = tray.querySelector('.tray-body');
    const prevScroll = prevBody ? prevBody.scrollTop : 0;
    const active = list.filter((t) => ACTIVE_STATUS.includes(t.status)).length;
    const finished = list.filter((t) => t.status === 'done' || t.status === 'error').length;
    const onlyUploads = list.every((t) => t.direction === 'upload');
    const onlyDownloads = list.every((t) => t.direction === 'download');
    const title = onlyUploads ? 'Uploads' : onlyDownloads ? 'Downloads' : 'Transfers';
    const countText = active ? `${active} active` : 'All finished';
    const headIcon = list.some((t) => t.status === 'uploading' || t.status === 'queued') ? 'upload' : list.some((t) => t.status === 'downloading' || t.status === 'waiting') ? 'download' : onlyDownloads ? 'check' : 'check';
    let html = `
      <div class="tray-head" data-tray-toggle="1" role="button" tabindex="0" aria-label="${state.trayCollapsed ? 'Expand' : 'Collapse'} transfer list" aria-expanded="${state.trayCollapsed ? 'false' : 'true'}">
        <div class="tray-title">${icon(headIcon, 17)}<span class="tray-title-text">${title}</span><span class="tray-count">${esc(countText)}</span></div>
        <div class="tray-head-actions">
          ${finished ? `<button class="tray-clear" type="button" data-tray-action="clear-finished">Clear finished</button>` : ''}
          <span class="tray-toggle">${icon('chevron', 17)}</span>
        </div>
      </div>`;
    if (!state.trayCollapsed) {
      html += `<div class="tray-body">${list.map(trayItemHtml).join('')}</div>`;
    }
    tray.classList.remove('hidden');
    tray.classList.toggle('collapsed', !!state.trayCollapsed);
    tray.innerHTML = html;
    const newBody = tray.querySelector('.tray-body');
    if (newBody && prevScroll) newBody.scrollTop = prevScroll;
  }

  function removeTransfer(id) {
    state.transfers = state.transfers.filter((t) => t.id !== id);
    if (!state.transfers.some((t) => ACTIVE_STATUS.includes(t.status))) { /* keep tray for finished items */ }
    renderTray();
  }

  async function handleTrayAction(action, id) {
    const job = state.transfers.find((t) => t.id === id);
    if (action === 'clear-finished') {
      state.transfers = state.transfers.filter((t) => !(t.status === 'done' || t.status === 'error'));
      renderTray();
      return;
    }
    if (!job) return;
    if (action === 'dismiss') { removeTransfer(id); return; }
    if (action === 'show') {
      if (job.savedPath) await cloud.showItem({ path: job.savedPath });
      return;
    }
    if (action === 'retry') {
      if (job.direction === 'upload') {
        if (job.status !== 'error') return;
        job.status = 'queued';
        job.phase = 'queued';
        job.progress = 0;
        job.error = '';
        job.speed = 0;
        state.trayCollapsed = false;
        renderTray();
        processUploadQueue();
      } else {
        const itemId = job.itemId;
        removeTransfer(id);
        startDownload(itemId);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Preview                                                            */
  /* ------------------------------------------------------------------ */
  function openPreview(id) {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;
    modalOpened('preview');
    const seq = ++state.previewSeq;
    state.preview = { id, seq, loading: false, error: '', url: state.previewCache.get(id) || '' };
    const inline = !isMultipart(item) && ['image', 'video', 'audio'].includes(kindCls(item.kind));
    if (!inline) { renderPreviewModal(); return; }
    if (state.preview.url) { renderPreviewModal(); return; }
    state.preview.loading = true;
    renderPreviewModal();
    cloud.preview({ id }).then((res) => {
      const p = state.preview;
      if (!p || p.seq !== seq || state.modal !== 'preview' || p.id !== id) return;
      p.loading = false;
      if (res && res.ok) { p.url = res.url; state.previewCache.set(id, res.url); }
      else p.error = (res && res.error) || 'Could not fetch this preview from Telegram.';
      renderPreviewModal();
    }).catch((err) => {
      const p = state.preview;
      if (!p || p.seq !== seq || state.modal !== 'preview' || p.id !== id) return;
      p.loading = false;
      p.error = String((err && err.message) || err);
      renderPreviewModal();
    });
  }

  function renderPreviewModal() {
    const p = state.preview;
    if (!p || state.modal !== 'preview') return;
    const item = state.items.find((i) => i.id === p.id);
    if (!item) { closeModal(); return; }
    const kind = kindCls(item.kind);
    const multi = isMultipart(item);
    const partCount = partCountOf(item);
    const incomplete = isIncompleteParts(item);
    const inline = !multi && ['image', 'video', 'audio'].includes(kind);
    let stageHtml = '';
    if (!inline) {
      stageHtml = multi ? `
        <div class="preview-stage light">
          <div class="preview-doc-art preview-multi-art">
            <div class="file-icon k-${kind}">${icon('parts', 38)}</div>
            <strong>${esc(item.fileName)}</strong>
            <span>Stored as ${plural(partCount, 'part')} in your Saved Messages. Download to reassemble the original single file${item.size ? ` (${fmtSize(item.size)})` : ''}.</span>
            ${multipartBadge(item)}
          </div>
        </div>` : `
        <div class="preview-stage light">
          <div class="preview-doc-art">
            <div class="file-icon k-${kind}">${icon(kindIcon(kind), 38)}</div>
            <strong>${esc(item.fileName)}</strong>
            <span>Preview isn't available for this file type. Download it to open in its app.</span>
          </div>
        </div>`;
    } else if (p.loading) {
      stageHtml = `<div class="preview-stage${kind === 'audio' ? ' audio' : ''}"><div class="stage-loading"><div class="stage-spin"></div><span>Fetching preview from Telegram…</span></div></div>`;
    } else if (p.error) {
      stageHtml = `<div class="preview-stage${kind === 'audio' ? ' audio' : ''}"><div class="stage-error">${icon('warning', 30)}<strong>Preview unavailable</strong><span>${esc(p.error)}</span></div></div>`;
    } else if (p.url) {
      if (kind === 'image') {
        stageHtml = `<div class="preview-stage"><img class="preview-media" src="${escAttr(p.url)}" alt="${escAttr(item.fileName)}" draggable="false" /></div>`;
      } else if (kind === 'video') {
        stageHtml = `<div class="preview-stage"><video class="preview-media" src="${escAttr(p.url)}" controls preload="metadata" playsinline></video></div>`;
      } else {
        stageHtml = `<div class="preview-stage audio"><div class="audio-art">${icon('audio', 40)}</div><audio class="preview-media" src="${escAttr(p.url)}" controls preload="metadata"></audio></div>`;
      }
    }
    const desc = (item.description || '').trim();
    const tags = item.tags || [];
    const html = `
      <div class="modal-backdrop">
        <div class="modal modal-preview" role="dialog" aria-modal="true" aria-labelledby="preview-title" tabindex="-1">
          <div class="modal-head">
            <div class="modal-head-icon">${icon(kindIcon(kind), 21)}</div>
            <div class="modal-head-text">
              <h2 id="preview-title">${esc(item.fileName)}</h2>
              <div class="modal-sub preview-head-meta">${esc(item.ext ? item.ext.toUpperCase() : kindLabel(kind))} · ${fmtSize(item.size)}${item.date ? ` · ${esc(fmtDate(item.date))}` : ''}</div>
            </div>
            <button type="button" class="icon-btn modal-close" data-modal-close aria-label="Close preview">${icon('x', 19)}</button>
          </div>
          <div class="modal-body preview-body">
            ${stageHtml}
            <div class="preview-details">
              <p class="preview-desc${desc ? '' : ' none'}">${desc ? esc(desc) : 'No description added yet.'}</p>
              <div class="preview-tags">${tags.length ? tags.map((t) => `<button type="button" class="tag-chip" data-action="preview-filter-tag" data-tag="${escAttr(t)}" title="Show all files tagged #${escAttr(t)}">#${esc(t)}</button>`).join('') : '<span class="tag-none">No tags yet</span>'}</div>
              ${multi ? `<div class="parts-info${incomplete ? ' incomplete' : ''}">${icon('parts', 18)}<div><strong>${incomplete ? 'Some parts are missing' : `Stored in ${plural(partCount, 'part')}`}</strong><span>${incomplete ? 'One or more parts are missing from Saved Messages. Restore them and sync before downloading.' : 'Downloading verifies every part and joins them into one original file. You will not receive separate part files.'}</span></div></div>` : ''}
              <div class="meta-grid">
                <div><div class="meta-k">Type</div><div class="meta-v">${esc(item.ext ? item.ext.toUpperCase() : 'File')} · ${esc(kindLabel(kind))}</div></div>
                <div><div class="meta-k">Size</div><div class="meta-v">${fmtSize(item.size)}</div></div>
                <div><div class="meta-k">Added</div><div class="meta-v">${esc(fmtDateFull(item.date))}</div></div>
              </div>
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="preview-delete">${icon('trash', 15)}<span>Delete</span></button>
            <div class="spacer"></div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="preview-edit">${icon('edit', 15)}<span>Edit details</span></button>
            <button class="btn btn-primary btn-sm" type="button" data-action="preview-download">${icon('download', 16)}<span>Download</span></button>
          </div>
        </div>
      </div>`;
    openModalRoot(html);
    const media = els.modalRoot.querySelector('.preview-media');
    if (media) {
      media.addEventListener('error', () => {
        const cur = state.preview;
        if (!cur || cur.seq !== p.seq) return;
        cur.error = kind === 'image'
          ? "This image couldn't be displayed. Try downloading it to open in your image viewer."
          : kind === 'video'
            ? "This video couldn't be played here. Download it to open in your media player."
            : "This audio file couldn't be played here. Download it to open in your media player.";
        renderPreviewModal();
      }, { once: true });
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Edit details                                                       */
  /* ------------------------------------------------------------------ */
  function openEdit(id) {
    const item = state.items.find((i) => i.id === id);
    if (!item) { showToast('That file is no longer in your library.', 'error'); return; }
    state.editDraft = { id, fileName: item.fileName, description: item.description || '', tags: [...(item.tags || [])], tagTyping: '', saving: false, error: '' };
    modalOpened('edit');
    renderEditModal();
  }

  function renderEditModal() {
    const d = state.editDraft;
    if (!d) return;
    const html = `
      <div class="modal-backdrop">
        <div class="modal modal-edit" role="dialog" aria-modal="true" aria-labelledby="edit-title" tabindex="-1">
          <div class="modal-head">
            <div class="modal-head-icon">${icon('edit', 20)}</div>
            <div class="modal-head-text">
              <h2 id="edit-title">Edit details</h2>
              <div class="modal-sub" title="${escAttr(d.fileName)}">${esc(d.fileName)}</div>
            </div>
            <button type="button" class="icon-btn modal-close" data-modal-close aria-label="Close">${icon('x', 19)}</button>
          </div>
          <div class="modal-body">
            ${d.error ? `<div class="form-error" role="alert">${icon('warning', 16)}<span>${esc(d.error)}</span></div>` : ''}
            <div class="form-group">
              <label class="form-label" for="edit-desc"><span>Description</span><span class="optional">optional</span></label>
              <textarea id="edit-desc" class="textarea" maxlength="1000" placeholder="What's inside? A short note is saved with the file…">${esc(d.description)}</textarea>
            </div>
            <div class="form-group">
              <div class="form-label"><span>Tags</span><span class="optional">press Enter or comma to add</span></div>
              <div class="tag-input" id="edit-tag-box"><span id="edit-tag-chips"></span><input id="edit-tag-field" type="text" placeholder="Add a tag…" autocomplete="off" spellcheck="false" maxlength="40" aria-label="Add a tag" /></div>
              <div id="edit-tag-suggest"></div>
            </div>
            <div class="edit-note">${icon('info', 15)}<span>Tags are written to the Telegram caption as hashtags, so they stay searchable in any Telegram app too.</span></div>
          </div>
          <div class="modal-foot">
            <span class="modal-foot-note">Changes update the original message in your Saved Messages.</span>
            <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
            <button class="btn btn-primary" id="edit-save" type="button"${d.saving ? ' disabled' : ''}>${d.saving ? `${icon('sync', 17, 'spin')}<span>Saving…</span>` : `${icon('check', 17)}<span>Save changes</span>`}</button>
          </div>
        </div>
      </div>`;
    openModalRoot(html, '#edit-desc');

    const descEl = $('edit-desc');
    const tagField = $('edit-tag-field');
    const tagBox = $('edit-tag-box');
    const chips = $('edit-tag-chips');
    const suggest = $('edit-tag-suggest');
    if (tagField) tagField.value = d.tagTyping || '';
    updateEditTagUI();

    function updateEditTagUI() {
      if (!chips || !tagField) return;
      chips.innerHTML = d.tags.map((t) => `<span class="tag-pill">#${esc(t)}<button type="button" data-remove-tag="${escAttr(t)}" aria-label="Remove tag ${escAttr(t)}">${icon('x', 11)}</button></span>`).join('');
      const suggestions = tagCounts().map(([t]) => t).filter((t) => !d.tags.includes(t)).slice(0, 7);
      if (suggest) {
        suggest.innerHTML = suggestions.length
          ? `<div class="tag-suggest"><span class="tag-suggest-label">From your library</span>${suggestions.map((t) => `<button type="button" class="tag-suggest-btn" data-suggest-tag="${escAttr(t)}">#${esc(t)}</button>`).join('')}</div>`
          : '';
      }
    }
    function addTag(raw) {
      const t = normalizeTag(raw);
      if (!t) return false;
      if (!d.tags.includes(t)) {
        if (d.tags.length >= 20) { showToast('A file can have up to 20 tags.', 'info'); return false; }
        d.tags.push(t);
      }
      d.tagTyping = '';
      if (tagField) tagField.value = '';
      updateEditTagUI();
      return true;
    }
    if (descEl) descEl.addEventListener('input', () => { d.description = descEl.value; });
    if (tagBox) tagBox.addEventListener('click', (e) => { if (e.target.closest('button')) return; if (tagField) tagField.focus(); });
    if (chips) chips.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-remove-tag]');
      if (!rm) return;
      d.tags = d.tags.filter((t) => t !== rm.dataset.removeTag);
      updateEditTagUI();
      if (tagField) tagField.focus();
    });
    if (suggest) suggest.addEventListener('click', (e) => {
      const sb = e.target.closest('[data-suggest-tag]');
      if (!sb) return;
      addTag(sb.dataset.suggestTag);
      if (tagField) tagField.focus();
    });
    if (tagField) {
      tagField.addEventListener('input', () => {
        d.tagTyping = tagField.value;
        if (/[,،]$/.test(tagField.value)) addTag(tagField.value);
      });
      tagField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagField.value); }
        else if (e.key === 'Backspace' && !tagField.value && d.tags.length) { d.tags.pop(); updateEditTagUI(); }
      });
    }
    const saveBtn = $('edit-save');
    if (saveBtn) saveBtn.addEventListener('click', submitEdit);
  }

  async function submitEdit() {
    const d = state.editDraft;
    if (!d || d.saving) return;
    const tagField = $('edit-tag-field');
    const descEl = $('edit-desc');
    if (tagField && tagField.value.trim()) {
      const t = normalizeTag(tagField.value);
      if (t && !d.tags.includes(t)) d.tags.push(t);
      tagField.value = '';
    }
    if (descEl) d.description = descEl.value;
    d.error = '';
    d.saving = true;
    renderEditModal();
    const res = await cloud.edit({ id: d.id, description: d.description.trim(), tags: d.tags.slice() });
    if (!state.editDraft || state.editDraft !== d) return;
    d.saving = false;
    if (res && res.ok) {
      if (res.item) {
        const idx = state.items.findIndex((i) => i.id === res.item.id);
        if (idx >= 0) state.items[idx] = res.item;
      }
      closeModal();
      showToast('Description and tags updated.', 'success');
      if (state.screen === 'app') refreshLibrary();
    } else {
      d.error = (res && res.error) || 'Could not save your changes.';
      renderEditModal();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Delete + logout confirmation                                       */
  /* ------------------------------------------------------------------ */
  function openDelete(id) {
    const item = state.items.find((i) => i.id === id);
    if (!item) { showToast('That file is no longer in your library.', 'error'); return; }
    state.deleteTarget = id;
    state.deleteBusy = false;
    state.deleteError = '';
    modalOpened('delete');
    renderDeleteModal();
  }

  function renderDeleteModal() {
    const item = state.items.find((i) => i.id === state.deleteTarget);
    if (!item) { closeModal(); return; }
    const html = `
      <div class="modal-backdrop">
        <div class="modal modal-confirm" role="dialog" aria-modal="true" aria-labelledby="confirm-title" tabindex="-1">
          <div class="modal-body">
            <div class="confirm-body">
              <div class="confirm-art">${icon('trash', 26)}</div>
              <h3 id="confirm-title">Delete this file?</h3>
              <p><span class="confirm-name">${esc(item.fileName)}</span><br/>It will be removed from your Saved Messages on every Telegram device. This can't be undone.</p>
              ${state.deleteError ? `<div class="form-error" role="alert" style="margin:14px 0 0;text-align:left">${icon('warning', 16)}<span>${esc(state.deleteError)}</span></div>` : ''}
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn btn-ghost" type="button" data-modal-close data-autofocus${state.deleteBusy ? ' disabled' : ''}>Cancel</button>
            <div class="spacer"></div>
            <button class="btn btn-danger" id="confirm-delete" type="button"${state.deleteBusy ? ' disabled' : ''}>${state.deleteBusy ? `${icon('sync', 17, 'spin')}<span>Deleting…</span>` : `${icon('trash', 16)}<span>Delete file</span>`}</button>
          </div>
        </div>
      </div>`;
    openModalRoot(html, '.modal-foot [data-modal-close]');
    const btn = $('confirm-delete');
    if (btn) btn.addEventListener('click', onConfirmDelete);
  }

  async function onConfirmDelete() {
    const id = state.deleteTarget;
    if (!id || state.deleteBusy) return;
    state.deleteBusy = true;
    state.deleteError = '';
    const d = state.items.find((i) => i.id === id);
    const btn = $('confirm-delete');
    if (btn) { btn.disabled = true; btn.innerHTML = `${icon('sync', 17, 'spin')}<span>Deleting…</span>`; }
    const cancelBtn = els.modalRoot.querySelector('.modal-foot [data-modal-close]');
    if (cancelBtn) cancelBtn.disabled = true;
    const res = await cloud.remove({ ids: [id] });
    state.deleteBusy = false;
    if (res && res.ok) {
      state.previewCache.delete(id);
      state.items = state.items.filter((i) => i.id !== id);
      closeModal();
      showToast(`Deleted “${d ? d.fileName : 'file'}” from Saved Messages.`, 'success');
      if (state.screen === 'app') refreshLibrary();
    } else {
      state.deleteError = (res && res.error) || 'Could not delete this file. Please try again.';
      if (state.modal === 'delete') renderDeleteModal();
    }
  }

  function openLogout() {
    state.logoutBusy = false;
    state.logoutError = '';
    modalOpened('logout');
    renderLogoutModal();
  }

  function renderLogoutModal() {
    const html = `
      <div class="modal-backdrop">
        <div class="modal modal-confirm" role="dialog" aria-modal="true" aria-labelledby="logout-title" tabindex="-1">
          <div class="modal-body">
            <div class="confirm-body">
              <div class="confirm-art" style="color:#2585e0;background:#eaf4ff;box-shadow:inset 0 0 0 1px #d3e7fb">${icon('logout', 26)}</div>
              <h3 id="logout-title">${state.demo ? 'Exit demo mode?' : 'Sign out of Telegram Cloud?'}</h3>
              <p>${state.demo ? 'Your sample library stays on this computer. Relaunch the demo anytime to explore it again.' : 'Your files stay safely in your Telegram Saved Messages. Sign in again anytime to see them here.'}</p>
              ${state.logoutError ? `<div class="form-error" role="alert" style="margin:14px 0 0;text-align:left">${icon('warning', 16)}<span>${esc(state.logoutError)}</span></div>` : ''}
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn btn-ghost" type="button" data-modal-close data-autofocus${state.logoutBusy ? ' disabled' : ''}>Stay signed in</button>
            <div class="spacer"></div>
            <button class="btn btn-primary" id="confirm-logout" type="button"${state.logoutBusy ? ' disabled' : ''}>${state.logoutBusy ? `${icon('sync', 17, 'spin')}<span>Signing out…</span>` : `${icon('logout', 16)}<span>${state.demo ? 'Exit demo' : 'Sign out'}</span>`}</button>
          </div>
        </div>
      </div>`;
    openModalRoot(html, '.modal-foot [data-modal-close]');
    const btn = $('confirm-logout');
    if (btn) btn.addEventListener('click', onConfirmLogout);
  }

  async function onConfirmLogout() {
    if (state.logoutBusy) return;
    state.logoutBusy = true;
    state.logoutError = '';
    const btn = $('confirm-logout');
    if (btn) { btn.disabled = true; btn.innerHTML = `${icon('sync', 17, 'spin')}<span>Signing out…</span>`; }
    const cancelBtn = els.modalRoot.querySelector('.modal-foot [data-modal-close]');
    if (cancelBtn) cancelBtn.disabled = true;
    const res = await cloud.logout();
    state.logoutBusy = false;
    if (res && res.ok) {
      closeModal(true);
      await refreshState();
      if (state.screen === 'login') showToast(state.demo ? 'Demo session ended.' : 'Signed out. Your files are safe in Telegram.', 'info');
    } else {
      state.logoutError = (res && res.error) || 'Could not sign out. Please try again.';
      if (state.modal === 'logout') renderLogoutModal();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Modal delegated click                                              */
  /* ------------------------------------------------------------------ */
  function onModalClick(e) {
    const closer = e.target.closest('[data-modal-close]');
    if (closer && !closer.disabled) { closeModal(); return; }
    const act = e.target.closest('[data-action]');
    if (!act) return;
    const action = act.dataset.action;
    if (action === 'preview-download') {
      if (state.preview) startDownload(state.preview.id);
    } else if (action === 'preview-edit') {
      if (state.preview) openEdit(state.preview.id);
    } else if (action === 'preview-delete') {
      if (state.preview) openDelete(state.preview.id);
    } else if (action === 'preview-filter-tag') {
      const tag = act.dataset.tag;
      closeModal(true);
      selectFilter('tag', tag);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Drag & drop                                                        */
  /* ------------------------------------------------------------------ */
  let dragDepth = 0;
  function hasFiles(e) {
    const dt = e.dataTransfer;
    if (!dt) return false;
    try { return Array.from(dt.types || []).includes('Files'); } catch (err) { return false; }
  }
  function setDropVisible(visible) {
    els.dropOverlay.classList.toggle('hidden', !visible);
    els.dropOverlay.setAttribute('aria-hidden', visible ? 'false' : 'true');
  }

  /* ------------------------------------------------------------------ */
  /*  Static bindings                                                    */
  /* ------------------------------------------------------------------ */
  function bindStatic() {
    els.sidebarNav.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action="select-filter"]');
      if (!b) return;
      selectFilter(b.dataset.filterType, b.dataset.filterValue);
    });

    $('logout-btn').addEventListener('click', openLogout);

    els.searchInput.addEventListener('input', () => {
      state.search = els.searchInput.value;
      if (state.screen === 'app') renderContent();
    });
    els.sortSelect.addEventListener('change', () => {
      state.sort = els.sortSelect.value;
      savePref('tc.sort', state.sort);
      if (state.screen === 'app') renderContent();
    });
    document.querySelectorAll('.view-toggle [data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view === 'grid' ? 'grid' : 'list';
        savePref('tc.view', state.view);
        updateTopbar();
        if (state.screen === 'app') renderFiles(filteredItems());
      });
    });
    $('sync-btn').addEventListener('click', async () => {
      if (state.syncing) return;
      const res = await cloud.sync();
      if (res && !res.ok) showToast(res.error || 'Could not start syncing.', 'error');
    });
    $('upload-btn').addEventListener('click', pickAndOpenUpload);

    els.fileArea.addEventListener('click', onFileAreaClick);
    els.fileArea.addEventListener('keydown', onFileAreaKeydown);

    // login view (delegated, survives re-renders)
    els.loginView.addEventListener('input', onLoginInput);
    els.loginView.addEventListener('submit', onLoginSubmit);
    els.loginView.addEventListener('click', onLoginClick);

    // tray
    els.tray.addEventListener('click', (e) => {
      const actEl = e.target.closest('[data-tray-action]');
      if (actEl) { handleTrayAction(actEl.dataset.trayAction, actEl.dataset.id); return; }
      const head = e.target.closest('[data-tray-toggle]');
      if (head) { state.trayCollapsed = !state.trayCollapsed; renderTray(); }
    });
    els.tray.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('[data-tray-toggle]')) {
        e.preventDefault();
        state.trayCollapsed = !state.trayCollapsed;
        renderTray();
      }
    });

    // modal
    els.modalRoot.addEventListener('click', onModalClick);
    els.modalRoot.addEventListener('mousedown', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('modal-backdrop')) closeModal();
    });

    // global keys
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.modal) { e.preventDefault(); closeModal(); }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'f') {
        if (state.screen === 'app' && !state.modal) {
          e.preventDefault();
          els.searchInput.focus();
          els.searchInput.select();
        }
      }
    });

    // drag & drop
    window.addEventListener('dragenter', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (state.screen !== 'app') return;
      dragDepth++;
      if (!state.modal) setDropVisible(true);
    });
    window.addEventListener('dragover', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch (err) { /* ignore */ }
    });
    window.addEventListener('dragleave', (e) => {
      if (!hasFiles(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) setDropVisible(false);
    });
    window.addEventListener('drop', async (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth = 0;
      setDropVisible(false);
      if (state.screen !== 'app') return;
      const dropped = Array.from(e.dataTransfer.files || []);
      const paths = dropped.map((f) => cloud.getPathForFile(f)).filter(Boolean);
      if (!paths.length) { showToast('Could not read the dropped items. Try the Upload button instead.', 'error'); return; }
      const res = await cloud.describeFiles(paths);
      if (!res || !res.ok) { showToast((res && res.error) || 'Could not read the dropped files.', 'error'); return; }
      if (!res.files || !res.files.length) { showToast('Folders are not supported yet — drop individual files instead.', 'error'); return; }
      if (state.modal) closeModal(true);
      openUploadModal(res.files);
    });
  }
})();
