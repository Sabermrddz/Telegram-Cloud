'use strict';

const fs = require('node:fs');
const path = require('node:path');

function readJson(file, fallback) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === 'ENOENT') return fallback;
    return fallback;
  }
}

function writeJsonAtomic(file, data) {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data), 'utf8');
  fs.renameSync(tmp, file);
}

class AppStore {
  constructor(dataDir, safeStorage) {
    this.dataDir = dataDir;
    this.safeStorage = safeStorage;
    this.authPath = path.join(dataDir, 'auth.json');
    this.indexPath = path.join(dataDir, 'index.json');
  }

  loadAuth() {
    const wrapper = readJson(this.authPath, null);
    if (!wrapper || !wrapper.data) return null;
    try {
      let json;
      if (wrapper.enc) {
        if (!this.safeStorage || !this.safeStorage.isEncryptionAvailable()) return null;
        json = this.safeStorage.decryptString(Buffer.from(wrapper.data, 'base64'));
      } else {
        json = Buffer.from(wrapper.data, 'base64').toString('utf8');
      }
      const parsed = JSON.parse(json);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  saveAuth(auth) {
    const plain = JSON.stringify(auth);
    let enc = false;
    let data;
    if (this.safeStorage && this.safeStorage.isEncryptionAvailable()) {
      enc = true;
      data = this.safeStorage.encryptString(plain).toString('base64');
    } else {
      data = Buffer.from(plain, 'utf8').toString('base64');
    }
    writeJsonAtomic(this.authPath, { version: 1, enc, data });
    return enc;
  }

  clearSession(keepCredentials) {
    const current = this.loadAuth();
    if (!current) return;
    const next = { ...current, session: null };
    if (!keepCredentials) {
      delete next.apiId;
      delete next.apiHash;
      delete next.phoneNumber;
    }
    this.saveAuth(next);
  }

  loadIndex() {
    const data = readJson(this.indexPath, null);
    if (!data || typeof data !== 'object' || !data.items || typeof data.items !== 'object') {
      return { accountId: null, lastSyncAt: 0, items: {} };
    }
    return {
      accountId: data.accountId != null ? String(data.accountId) : null,
      lastSyncAt: Number(data.lastSyncAt) || 0,
      items: data.items,
    };
  }

  saveIndex(index) {
    writeJsonAtomic(this.indexPath, {
      version: 1,
      accountId: index.accountId,
      lastSyncAt: index.lastSyncAt || 0,
      items: index.items || {},
    });
  }
}

module.exports = { AppStore, writeJsonAtomic, readJson };
