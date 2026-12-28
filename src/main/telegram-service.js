'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const { TelegramClient, Api, password: passwordUtils } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { CustomFile } = require('telegram/client/uploads');
const {
  extOf, extFromMime, kindFor, mimeFor, parseCaption, buildCaption, isPhotoCompressible, formatDateForName,
} = require('./meta');

const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
const AUTH_ERROR_CODES = new Set([
  'AUTH_KEY_UNREGISTERED', 'AUTH_KEY_INVALID', 'SESSION_REVOKED', 'SESSION_EXPIRED',
  'USER_DEACTIVATED', 'USER_DEACTIVATED_BAN', 'AUTH_KEY_DUPLICATED', 'AUTH_KEY_PERM_EMPTY',
]);

function localError(message) {
  const err = new Error(message);
  err.friendly = true;
  return err;
}

function rawErrorText(err) {
  return String((err && (err.errorMessage || err.message)) || err || 'Unknown error');
}

function errorCode(err) {
  const raw = rawErrorText(err);
  const m = raw.match(/^([A-Z][A-Z0-9_]+)/);
  return m ? m[1] : '';
}

function isPasswordNeeded(err) {
  return errorCode(err) === 'SESSION_PASSWORD_NEEDED' || rawErrorText(err).includes('SESSION_PASSWORD_NEEDED');
}

function isAuthError(err) {
  const code = errorCode(err);
  if (AUTH_ERROR_CODES.has(code)) return true;
  return /AUTH_KEY_UNREGISTERED|SESSION_REVOKED|SESSION_EXPIRED|USER_DEACTIVATED/.test(rawErrorText(err));
}

const FRIENDLY = {
  PHONE_CODE_INVALID: 'That login code is incorrect. Check the code and try again.',
  PHONE_CODE_EMPTY: 'Enter the code Telegram sent you.',
  PHONE_CODE_EXPIRED: 'That login code has expired. Request a new code.',
  PHONE_PASSWORD_FLOOD: 'Too many attempts. Please wait a little and try again.',
  PASSWORD_HASH_INVALID: 'That two-step verification password is incorrect.',
  PASSWORD_EMPTY: 'Enter your two-step verification password.',
  PHONE_NUMBER_INVALID: 'That phone number looks invalid. Include your country code, for example +213…',
  PHONE_NUMBER_BANNED: 'This phone number is banned from Telegram.',
  PHONE_NUMBER_FLOOD: 'Too many attempts were made for this number. Try again later.',
  API_ID_INVALID: 'The API ID or API hash is incorrect. Double-check the values from my.telegram.org.',
  API_ID_PUBLISHED_FLOOD: 'This API ID is blocked. Create your own app at my.telegram.org.',
  AUTH_KEY_UNREGISTERED: 'This session is no longer valid. Please sign in again.',
  AUTH_KEY_INVALID: 'This session is no longer valid. Please sign in again.',
  SESSION_REVOKED: 'This session was revoked from another device. Please sign in again.',
  SESSION_EXPIRED: 'This session has expired. Please sign in again.',
  USER_DEACTIVATED: 'This Telegram account is deactivated.',
  USER_DEACTIVATED_BAN: 'This Telegram account is banned.',
  AUTH_RESTART: 'Telegram restarted the login. Please request a new code.',
  AUTH_KEY_DUPLICATED: 'Another connection is using this session. Please reconnect.',
  FILE_PARTS_INVALID: 'Telegram rejected the file upload. Try again.',
  FILE_PART_TOO_BIG: 'This file is too large for Telegram.',
  FILE_PART_INVALID: 'The upload was interrupted. Check your connection and retry.',
  FILE_PART_SIZE_INVALID: 'Telegram rejected a chunk of this file. Try again.',
  PHOTO_SAVE_FILE_INVALID: 'Telegram could not process this image. Try uploading it as a file instead.',
  MEDIA_INVALID: 'Telegram could not process this file. Try again.',
  MEDIA_EMPTY: 'Telegram could not read this file.',
  MESSAGE_TOO_LONG: 'The description and tags are too long. Shorten them and try again.',
  MESSAGE_ID_INVALID: 'That file no longer exists in your Saved Messages.',
  CHAT_WRITE_FORBIDDEN: 'Telegram refused the upload. Wait a moment and try again.',
  CHAT_SEND_MEDIA_FORBIDDEN: 'Telegram refused this upload. Wait a moment and try again.',
  PEER_ID_INVALID: 'Could not open your Saved Messages folder.',
  USER_BANNED_IN_CHANNEL: 'Telegram restricted this account.',
  QUERY_ID_INVALID: 'The upload expired. Please try again.',
  RPC_CALL_FAIL: 'Telegram did not respond. Check your connection and try again.',
  TIMEOUT: 'Telegram took too long to respond. Check your connection and try again.',
  CONNECTION_NOT_INITED: "Can't reach Telegram. Check your internet connection and try again.",
  ECONNRESET: "The connection to Telegram was reset. Check your internet connection and retry.",
  ETIMEDOUT: "Can't reach Telegram. Check your internet connection and try again.",
  ENOTFOUND: "Can't reach Telegram. Check your internet connection and try again.",
};

function toUserMessage(err) {
  if (!err) return 'Something went wrong. Please try again.';
  if (err.friendly) return err.message;
  const raw = rawErrorText(err);
  const code = errorCode(err);
  const flood = raw.match(/FLOOD_WAIT_(\d+)/) || (err && err.seconds ? [null, String(err.seconds)] : null);
  if (flood) {
    const s = Number(flood[1]);
    const wait = s >= 60 ? `${Math.ceil(s / 60)} min` : `${s} s`;
    return `Telegram asked us to slow down. Try again in ${wait}.`;
  }
  if (FRIENDLY[code]) return FRIENDLY[code];
  if (/Cannot send requests while disconnected|not connected|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ECONNRESET|EAI_AGAIN|network|socket hang up|timed out/i.test(raw)) {
    return "Can't reach Telegram. Check your internet connection and try again.";
  }
  if (/FILE_REFERENCE|FILE_ID_INVALID/.test(raw)) {
    return 'Telegram could not locate this file. It may have been removed. Try syncing again.';
  }
  const clean = raw.replace(/\s*\(caused by.*$/s, '').trim();
  if (clean && clean.length < 160) return `Telegram error: ${clean}`;
  return 'Something went wrong while talking to Telegram. Please try again.';
}

function sanitizeUser(user) {
  if (!user) return null;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  let phone = typeof user.phone === 'string' ? user.phone : '';
  if (phone.length > 5) phone = phone.slice(0, Math.min(6, phone.length - 2)) + '•••' + phone.slice(-2);
  return {
    id: Number(user.id) || 0,
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    username: user.username || '',
    phone,
    name: name || user.username || 'Telegram account',
  };
}

function normalizePhone(input) {
  let s = String(input || '').trim().replace(/[\s\-().]/g, '');
  if (s && !s.startsWith('+')) {
    if (s.startsWith('00')) s = '+' + s.slice(2);
    else s = '+' + s;
  }
  return s;
}

function photoSize(photo) {
  let best = 0;
  const sizes = (photo && photo.sizes) || [];
  for (const s of sizes) {
    if (!s) continue;
    if (typeof s.size === 'number') best = Math.max(best, s.size);
    else if (s.size && typeof s.size.toJSNumber === 'function') best = Math.max(best, s.size.toJSNumber());
    if (Array.isArray(s.sizes)) {
      for (const n of s.sizes) if (typeof n === 'number') best = Math.max(best, n);
    }
    if (s.bytes && typeof s.bytes.length === 'number') best = Math.max(best, s.bytes.length);
  }
  return best || null;
}

function itemFromMessage(msg) {
  if (!msg || !msg.media) return null;
  const id = Number(msg.id);
  if (!Number.isFinite(id)) return null;
  const date = Number(msg.date) || 0;
  const caption = typeof msg.message === 'string' ? msg.message : '';
  const { description, tags } = parseCaption(caption);

  if (msg.media instanceof Api.MessageMediaPhoto && msg.media.photo instanceof Api.Photo) {
    const photo = msg.media.photo;
    return {
      id,
      fileName: `photo_${formatDateForName(date)}_${id}.jpg`,
      ext: 'jpg',
      mime: 'image/jpeg',
      kind: 'image',
      size: photoSize(photo),
      date,
      caption,
      description,
      tags,
      mediaType: 'photo',
    };
  }

  if (msg.media instanceof Api.MessageMediaDocument && msg.media.document instanceof Api.Document) {
    const doc = msg.media.document;
    const attrs = Array.isArray(doc.attributes) ? doc.attributes : [];
    let fileName = '';
    let attrKind = '';
    for (const a of attrs) {
      if (!a) continue;
      if (typeof a.fileName === 'string' && a.fileName && !fileName) fileName = a.fileName;
      if (a.className === 'DocumentAttributeVideo') attrKind = attrKind || 'video';
      if (a.className === 'DocumentAttributeAudio' && !a.voice) attrKind = attrKind || 'audio';
      if (a.className === 'DocumentAttributeAnimated') attrKind = attrKind || 'image';
    }
    const mime = String(doc.mimeType || '');
    let ext = extOf(fileName);
    if (!ext) ext = extFromMime(mime);
    let kind = kindFor(ext, mime);
    if (kind === 'other' && attrKind) kind = attrKind;
    if (!fileName) fileName = `${kind === 'other' ? 'file' : kind}_${id}${ext ? '.' + ext : ''}`;
    let size = null;
    try {
      if (typeof doc.size === 'number') size = doc.size;
      else if (doc.size != null) size = Number(doc.size.toString());
    } catch (e) { size = null; }
    if (!Number.isFinite(size)) size = null;
    return {
      id, fileName, ext, mime, kind, size, date, caption, description, tags, mediaType: 'document',
    };
  }
  return null;
}

class TelegramService {
  constructor({ cacheDir, onAuth } = {}) {
    this.cacheDir = cacheDir;
    this.onAuth = onAuth || (() => {});
    this._client = null;
    this._me = null;
    this._pending = null;
    this._apiId = null;
    this._apiHash = null;
    this._session = null;
  }

  _options() {
    return {
      connectionRetries: 3,
      autoReconnect: true,
      floodSleepThreshold: 10,
      deviceModel: 'Telegram Cloud Desktop',
      systemVersion: 'Windows',
      appVersion: '1.0.1',
      langCode: 'en',
    };
  }

  async _disposeClient() {
    const c = this._client;
    this._client = null;
    if (c) {
      try { await c.disconnect(); } catch (e) { /* ignore */ }
      try { await c.destroy(); } catch (e) { /* ignore */ }
    }
  }

  async connectExisting(auth) {
    await this._disposeClient();
    this._apiId = Number(auth.apiId);
    this._apiHash = String(auth.apiHash || '');
    this._session = String(auth.session || '');
    if (!this._apiId || !this._apiHash || !this._session) throw localError('No saved Telegram session.');
    const client = new TelegramClient(new StringSession(this._session), this._apiId, this._apiHash, this._options());
    this._client = client;
    await client.connect();
    const authorized = await client.checkAuthorization();
    if (!authorized) {
      const err = new Error('AUTH_KEY_UNREGISTERED');
      err.errorMessage = 'AUTH_KEY_UNREGISTERED';
      throw err;
    }
    this._me = sanitizeUser(await client.getMe());
    return this._me;
  }

  getMe() { return this._me; }
  isConnected() { return !!(this._client && this._client.isConnected && this._client.isConnected()); }

  _requireClient() {
    if (!this._client) throw localError("You're not connected to Telegram. Reconnect and try again.");
    return this._client;
  }

  async requestCode(input) {
    const apiId = Number(input && input.apiId);
    const apiHash = String((input && input.apiHash) || '').trim();
    const phoneNumber = normalizePhone(input && input.phoneNumber);
    if (!Number.isInteger(apiId) || apiId <= 0) throw localError('API ID should be the number shown on my.telegram.org.');
    if (!/^[a-fA-F0-9]{32}$/.test(apiHash)) throw localError('API hash should be the 32-character value shown on my.telegram.org.');
    if (!/^\+\d{7,15}$/.test(phoneNumber)) throw localError('Enter your phone number with country code, for example +213 555 123 456.');

    await this._disposeClient();
    this._pending = null;
    this._me = null;
    const client = new TelegramClient(new StringSession(''), apiId, apiHash, this._options());
    this._client = client;
    await client.connect();
    const res = await client.sendCode({ apiId, apiHash }, phoneNumber);
    this._pending = {
      apiId, apiHash, phoneNumber, phoneCodeHash: res.phoneCodeHash, isCodeViaApp: !!res.isCodeViaApp,
    };
    return { isCodeViaApp: !!res.isCodeViaApp };
  }

  async resendCode() {
    if (!this._pending) throw localError('Enter your phone number to request a new code.');
    const { apiId, apiHash, phoneNumber } = this._pending;
    const client = this._requireClient();
    const res = await client.sendCode({ apiId, apiHash }, phoneNumber);
    this._pending.phoneCodeHash = res.phoneCodeHash;
    this._pending.isCodeViaApp = !!res.isCodeViaApp;
    return { isCodeViaApp: !!res.isCodeViaApp };
  }

  async _finishLogin(user) {
    const client = this._requireClient();
    const pending = this._pending || {};
    this._me = sanitizeUser(user || (await client.getMe()));
    const session = client.session.save();
    this._session = session;
    this._pending = null;
    this.onAuth({ apiId: pending.apiId || this._apiId, apiHash: pending.apiHash || this._apiHash, phoneNumber: pending.phoneNumber, session });
    return this._me;
  }

  async submitCode(input) {
    if (!this._pending || this._pending.needPassword) throw localError('Request a login code first.');
    const code = String((input && input.code) || '').replace(/[^\d]/g, '');
    if (code.length < 4) throw localError('Enter the code Telegram sent you.');
    const { phoneNumber, phoneCodeHash } = this._pending;
    const client = this._requireClient();
    let res;
    try {
      res = await client.invoke(new Api.auth.SignIn({ phoneNumber, phoneCodeHash, phoneCode: code }));
    } catch (err) {
      if (isPasswordNeeded(err)) {
        this._pending.needPassword = true;
        return { loggedIn: false, needPassword: true };
      }
      throw err;
    }
    if (res instanceof Api.auth.AuthorizationSignUpRequired) {
      throw localError('No Telegram account exists for this number yet. Create one in an official Telegram app first.');
    }
    const me = await this._finishLogin(res.user);
    return { loggedIn: true, needPassword: false, me };
  }

  async submitPassword(input) {
    if (!this._pending || !this._pending.needPassword) throw localError('Request a login code first.');
    const password = String((input && input.password) || '');
    if (!password) throw localError('Enter your two-step verification password.');
    const client = this._requireClient();
    const passwordInfo = await client.invoke(new Api.account.GetPassword());
    const check = await passwordUtils.computeCheck(passwordInfo, password);
    const res = await client.invoke(new Api.auth.CheckPassword({ password: check }));
    const me = await this._finishLogin(res.user);
    return { loggedIn: true, me };
  }

  async logout() {
    const client = this._client;
    if (client) {
      try { await client.invoke(new Api.auth.LogOut()); } catch (e) { /* still clear locally */ }
    }
    await this._disposeClient();
    this._pending = null;
    this._me = null;
    this._session = null;
  }

  async sync(onProgress) {
    const client = this._requireClient();
    const items = [];
    let count = 0;
    for await (const msg of client.iterMessages('me', {})) {
      count++;
      const item = itemFromMessage(msg);
      if (item) items.push(item);
      if (count % 20 === 0 && onProgress) onProgress(items.length);
    }
    if (onProgress) onProgress(items.length);
    return items;
  }

  async sendFile({ filePath, fileName, mode, tags, description, onProgress }) {
    const client = this._requireClient();
    const caption = buildCaption(description, tags);
    const ext = extOf(fileName);
    const mime = mimeFor(ext);
    const stat = await fsp.stat(filePath);
    const compress = mode === 'compressed' && isPhotoCompressible(ext) && stat.size <= PHOTO_MAX_BYTES;
    let msg = null;

    if (compress) {
      msg = await client.sendFile('me', {
        file: filePath,
        caption,
        forceDocument: false,
        parseMode: false,
        progressCallback: onProgress,
      });
    } else {
      const custom = new CustomFile(fileName, stat.size, filePath);
      const inputFile = await client.uploadFile({ file: custom, workers: 4, onProgress });
      const attributes = [new Api.DocumentAttributeFilename({ fileName })];
      const media = new Api.InputMediaUploadedDocument({
        file: inputFile,
        mimeType: mime,
        attributes,
        forceFile: true,
      });
      const peer = await client.getInputEntity('me');
      const request = new Api.messages.SendMedia({ peer, media, message: caption });
      const result = await client.invoke(request);
      try {
        msg = client._getResponseMessage(request, result, peer);
      } catch (e) {
        msg = null;
      }
      if (!msg || typeof msg.id !== 'number') {
        const recent = await client.getMessages('me', { limit: 1 });
        msg = recent && recent[0];
      }
    }

    const item = itemFromMessage(msg);
    if (!item) throw localError('Telegram accepted the upload but did not return the saved file.');
    return item;
  }

  async _getMessage(id) {
    const client = this._requireClient();
    const msgs = await client.getMessages('me', { ids: [Number(id)] });
    const msg = msgs && msgs[0];
    if (!msg || msg.className === 'MessageEmpty') return null;
    return msg;
  }

  async downloadFile({ id, item, destPath, onProgress }) {
    const client = this._requireClient();
    const msg = await this._getMessage(id);
    if (!msg) throw localError('This file is no longer in your Saved Messages. Sync to refresh the list.');
    await fsp.mkdir(path.dirname(destPath), { recursive: true });
    let lastEmit = 0;
    const cb = (downloaded, total) => {
      let p = 0;
      const t = Number(total && total.toString ? total.toString() : total || 0);
      const d = Number(downloaded && downloaded.toString ? downloaded.toString() : downloaded || 0);
      if (t > 0) p = Math.min(1, d / t);
      const now = Date.now();
      if (onProgress && (now - lastEmit > 100 || p >= 1)) {
        lastEmit = now;
        onProgress(p, d, t);
      }
    };
    try {
      await client.downloadMedia(msg, { outputFile: destPath, progressCallback: cb });
    } catch (err) {
      try { await fsp.unlink(destPath); } catch (e) { /* ignore */ }
      throw err;
    }
    return destPath;
  }

  async getPreviewPath(item) {
    const client = this._requireClient();
    if (!this.cacheDir) throw localError('Preview cache is unavailable.');
    const safeExt = String(item.ext || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'bin';
    const out = path.join(this.cacheDir, `${Number(item.id)}.${safeExt}`);
    try {
      const st = await fsp.stat(out);
      if (st.size > 0) return out;
    } catch (e) { /* not cached yet */ }
    const msg = await this._getMessage(item.id);
    if (!msg) throw localError('This file is no longer in your Saved Messages. Sync to refresh the list.');
    await fsp.mkdir(this.cacheDir, { recursive: true });
    const tmp = `${out}.${process.pid}.part`;
    try {
      await client.downloadMedia(msg, { outputFile: tmp });
      try { await fsp.unlink(out); } catch (e) { /* ignore */ }
      await fsp.rename(tmp, out);
    } catch (err) {
      try { await fsp.unlink(tmp); } catch (e) { /* ignore */ }
      throw err;
    }
    return out;
  }

  async editCaption(id, caption) {
    const client = this._requireClient();
    await client.editMessage('me', { message: Number(id), text: caption, parseMode: false });
  }

  async deleteMessages(ids) {
    const client = this._requireClient();
    await client.deleteMessages('me', ids.map(Number), { revoke: true });
  }

  async close() {
    await this._disposeClient();
    this._me = null;
  }
}

module.exports = {
  TelegramService, itemFromMessage, sanitizeUser, toUserMessage, isAuthError, isPasswordNeeded,
  localError, normalizePhone, PHOTO_MAX_BYTES, errorCode,
};
