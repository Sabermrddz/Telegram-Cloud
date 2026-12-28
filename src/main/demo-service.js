'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const {
  extOf, kindFor, mimeFor, parseCaption, buildCaption, isPhotoCompressible, formatDateForName,
} = require('./meta');
const { readJson, writeJsonAtomic } = require('./store');
const {
  multipartPlan, newGroupId, partFileName, buildManifest, multipartItemFromManifest,
  isMultipartItem, splitFileRange, sha256File, appendFileTo, safeUnlink,
} = require('./multipart');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const HOUR = 3600;

function demoError(message) {
  const err = new Error(message);
  err.friendly = true;
  return err;
}

class DemoService {
  constructor({ dataDir, startLoggedIn = true, multipartThreshold, partSize } = {}) {
    this.dataDir = dataDir;
    this.storeDir = path.join(dataDir, 'demo-store');
    this.assetsDir = path.join(__dirname, '..', '..', 'assets', 'demo');
    this.metaPath = path.join(this.storeDir, 'index.json');
    this.multipartThreshold = multipartThreshold;
    this.partSize = partSize;
    this.authorized = startLoggedIn;
    this.pending = null;
    this.me = {
      id: 424242, firstName: 'Demo', lastName: 'Account', username: 'demo_cloud',
      phone: '+213 ••• ••• 42', name: 'Demo Account',
    };
    this.items = [];
    this.files = new Map();
    this.nextId = 115;
    this._loaded = false;
  }

  _ensureLoaded() {
    if (this._loaded) return;
    this._loaded = true;
    fs.mkdirSync(this.storeDir, { recursive: true });
    const saved = readJson(this.metaPath, null);
    if (saved && Array.isArray(saved.items)) {
      this.items = saved.items;
      this.nextId = Number(saved.nextId) || this.nextId;
      for (const [id, rel] of Object.entries(saved.files || {})) this.files.set(Number(id), path.join(this.storeDir, rel));
      return;
    }
    this._seed();
  }

  _persist() {
    const relFiles = {};
    for (const [id, abs] of this.files.entries()) relFiles[id] = path.basename(abs);
    writeJsonAtomic(this.metaPath, { items: this.items, nextId: this.nextId, files: relFiles });
  }

  _seed() {
    const now = Math.floor(Date.now() / 1000);
    const seed = [
      { id: 114, fileName: 'Screenshot 2026-12-21 at 14.08.32.png', kind: 'image', ext: 'png', mime: 'image/png', size: 18696, ago: 2 * HOUR, tags: ['work', 'screenshots'], description: 'Analytics dashboard — draft layout for review.', asset: 'workspace.png' },
      { id: 113, fileName: 'Q4-marketing-report.pdf', kind: 'document', ext: 'pdf', mime: 'application/pdf', size: 2480000, ago: 5 * HOUR, tags: ['work', 'reports'], description: 'Quarterly marketing review, final version.' },
      { id: 112, fileName: 'Iceland-ring-road.jpg', kind: 'image', ext: 'jpg', mime: 'image/jpeg', size: 25788, ago: 26 * HOUR, tags: ['travel', 'photos'], description: 'Seljalandsfoss on the ring road, September trip.', asset: 'iceland.jpg' },
      { id: 111, fileName: 'Product-demo.mp4', kind: 'video', ext: 'mp4', mime: 'video/mp4', size: 128400000, ago: 2 * 24 * HOUR, tags: ['work', 'demo'], description: 'Walkthrough recording for the December release.' },
      { id: 110, fileName: 'Team-dinner.jpg', kind: 'image', ext: 'jpg', mime: 'image/jpeg', size: 25292, ago: 3 * 24 * HOUR, tags: ['photos', 'team'], description: 'End-of-year dinner downtown.', asset: 'team.jpg' },
      { id: 109, fileName: 'Invoice-0427.pdf', kind: 'document', ext: 'pdf', mime: 'application/pdf', size: 184320, ago: 6 * 24 * HOUR, tags: ['invoices', 'finance'], description: 'Studio North — November design retainer.' },
      { id: 108, fileName: 'Team-offsite-notes.md', kind: 'document', ext: 'md', mime: 'text/markdown', size: 12800, ago: 8 * 24 * HOUR, tags: ['work', 'notes'], description: 'Decisions and action items from the planning day.' },
      { id: 107, fileName: 'Office-playlist.mp3', kind: 'audio', ext: 'mp3', mime: 'audio/mpeg', size: 8430000, ago: 10 * 24 * HOUR, tags: ['music'], description: 'Friday afternoon playlist.' },
      { id: 106, fileName: 'Backup-2026-12-01.tar.gz', kind: 'archive', ext: 'gz', mime: 'application/gzip', size: 512000000, ago: 14 * 24 * HOUR, tags: ['backup'], description: 'Monthly laptop backup.' },
      { id: 105, fileName: 'Brand-assets-2026.zip', kind: 'archive', ext: 'zip', mime: 'application/zip', size: 84300000, ago: 18 * 24 * HOUR, tags: ['brand', 'work'], description: 'Logos, palettes and social templates.' },
      { id: 104, fileName: 'Contract-draft-v3.docx', kind: 'document', ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 96256, ago: 22 * 24 * HOUR, tags: ['legal', 'work'], description: 'Draft 3 — pending review.' },
      { id: 103, fileName: 'Voice-memo-idea.m4a', kind: 'audio', ext: 'm4a', mime: 'audio/mp4', size: 3200000, ago: 25 * 24 * HOUR, tags: ['ideas'], description: 'Voice note: offline-first sync idea.' },
      { id: 102, fileName: 'Design-tokens.json', kind: 'document', ext: 'json', mime: 'application/json', size: 24576, ago: 30 * 24 * HOUR, tags: ['brand', 'work'], description: 'Colour and spacing tokens for the new site.' },
    ];
    for (const s of seed) {
      const date = now - s.ago;
      const { description, tags } = parseCaption(buildCaption(s.description, s.tags));
      const local = path.join(this.storeDir, `${s.id}_${s.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
      if (s.asset) {
        fs.copyFileSync(path.join(this.assetsDir, s.asset), local);
        const real = fs.statSync(local).size;
        s.size = real;
      } else {
        fs.writeFileSync(local, this._placeholderText(s.id, s.fileName, description), 'utf8');
        if (s.kind === 'document') s.size = fs.statSync(local).size;
      }
      this.files.set(s.id, local);
      this.items.push({
        id: s.id, fileName: s.fileName, ext: s.ext, mime: s.mime, kind: s.kind, size: s.size, date,
        caption: buildCaption(description, tags), description, tags, mediaType: 'document',
      });
    }
    this._persist();
  }

  _placeholderText(id, fileName, description) {
    return [
      `Telegram Cloud — demo placeholder for "${fileName}" (message #${id})`,
      '',
      description || '',
      '',
      'This file only exists so the demo mode can preview, download and delete something real.',
      'In the real app this is the original file stored in your own Telegram Saved Messages.',
    ].join('\n');
  }

  _requireAuth() {
    if (!this.authorized) throw demoError('Connect to Telegram first.');
  }

  // ---------- auth ----------
  async requestCode(input) {
    this.pending = { phoneNumber: (input && input.phoneNumber) || '+213 555 000 042' };
    return { isCodeViaApp: true };
  }

  async resendCode() {
    if (!this.pending) throw demoError('Enter your phone number to request a new code.');
    return { isCodeViaApp: true };
  }

  async submitCode(input) {
    this._ensureLoaded();
    const code = String((input && input.code) || '').replace(/[^\d]/g, '');
    if (code.length < 4) throw demoError('Enter the code Telegram sent you.');
    if (code === '00000') return { loggedIn: false, needPassword: true };
    this.authorized = true;
    this.pending = null;
    return { loggedIn: true, needPassword: false, me: this.me };
  }

  async submitPassword(input) {
    this._ensureLoaded();
    if (!String((input && input.password) || '')) throw demoError('Enter your two-step verification password.');
    this.authorized = true;
    this.pending = null;
    return { loggedIn: true, me: this.me };
  }

  async reconnect() {
    this.authorized = true;
    this._ensureLoaded();
    return this.me;
  }

  async logout() {
    this.authorized = false;
  }

  // ---------- files ----------
  async sync(onProgress) {
    this._requireAuth();
    this._ensureLoaded();
    await sleep(350);
    if (onProgress) onProgress(this.items.length);
    return this.items.map((i) => ({ ...i }));
  }

  async sendFile({ filePath, fileName, mode, tags, description, onProgress }) {
    this._requireAuth();
    this._ensureLoaded();
    const st = await fsp.stat(filePath);
    const caption = buildCaption(description, tags);
    const parsed = parseCaption(caption);
    const ext = extOf(fileName);
    const compress = mode === 'compressed' && isPhotoCompressible(ext) && st.size <= 10 * 1024 * 1024;
    const date = Math.floor(Date.now() / 1000);
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      await sleep(55);
      if (onProgress) onProgress(i / steps);
    }
    const plan = multipartPlan(st.size, this.multipartThreshold, this.partSize);
    if (plan.multipart) {
      return this._saveMultipart({
        filePath, fileName, ext, caption, description: parsed.description, tags: parsed.tags,
        st, plan, date,
      });
    }
    const id = this.nextId++;
    let item;
    let local;
    if (compress) {
      local = path.join(this.storeDir, `${id}.jpg`);
      await fsp.copyFile(filePath, local);
      item = {
        id, fileName: `photo_${formatDateForName(date)}_${id}.jpg`, ext: 'jpg', mime: 'image/jpeg', kind: 'image',
        size: st.size, date, caption, description: parsed.description, tags: parsed.tags, mediaType: 'photo',
      };
    } else {
      local = path.join(this.storeDir, `${id}.${ext || 'bin'}`);
      await fsp.copyFile(filePath, local);
      const mime = mimeFor(ext);
      item = {
        id, fileName, ext, mime, kind: kindFor(ext, mime), size: st.size, date, caption,
        description: parsed.description, tags: parsed.tags, mediaType: 'document',
      };
    }
    this.files.set(id, local);
    this.items.push(item);
    this._persist();
    return { ...item };
  }

  async _saveMultipart({ filePath, fileName, ext, caption, description, tags, st, plan, date }) {
    const count = plan.partCount;
    const chunkSize = plan.partSize;
    const groupId = newGroupId();
    const parts = [];
    const created = [];
    try {
      for (let i = 0; i < count; i++) {
        const start = i * chunkSize;
        const end = Math.min(st.size, start + chunkSize);
        const size = end - start;
        const messageId = this.nextId++;
        const pName = partFileName(fileName, i, count);
        const local = path.join(this.storeDir, `${messageId}.tgpart`);
        const { sha256 } = await splitFileRange(filePath, start, end, local);
        this.files.set(messageId, local);
        created.push(messageId);
        parts.push({ index: i, messageId, fileName: pName, size, sha256 });
      }
      const manifest = buildManifest({
        groupId, name: fileName, size: st.size, ext, mime: mimeFor(ext), parts,
        partSize: chunkSize, createdAt: date,
      });
      const id = this.nextId++;
      const item = multipartItemFromManifest(manifest, { id, caption, date });
      this.items.push(item);
      this._persist();
      return { ...item };
    } catch (err) {
      for (const messageId of created) {
        const local = this.files.get(messageId);
        this.files.delete(messageId);
        if (local) await safeUnlink(local);
      }
      throw err;
    }
  }

  async downloadFile({ id, destPath, onProgress }) {
    this._requireAuth();
    this._ensureLoaded();
    const item = this.items.find((i) => i.id === Number(id));
    if (isMultipartItem(item)) return this._downloadMultipart(item, destPath, onProgress);
    const local = this.files.get(Number(id));
    if (!local || !fs.existsSync(local)) throw demoError('This file is no longer in your Saved Messages.');
    const st = fs.statSync(local);
    for (let i = 1; i <= 8; i++) {
      await sleep(45);
      if (onProgress) onProgress(i / 8, Math.round(st.size * i / 8), st.size);
    }
    await fsp.mkdir(path.dirname(destPath), { recursive: true });
    await fsp.copyFile(local, destPath);
    return destPath;
  }

  async _downloadMultipart(item, destPath, onProgress) {
    const parts = item.parts.slice().sort((a, b) => a.index - b.index);
    const total = Number(item.size) || parts.reduce((sum, p) => sum + (Number(p.size) || 0), 0) || 1;
    await fsp.mkdir(path.dirname(destPath), { recursive: true });
    const tmpPath = `${destPath}.tgcloud-${process.pid}-${Date.now()}.tmp`;
    await fsp.writeFile(tmpPath, '');
    try {
      let done = 0;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const local = this.files.get(Number(part.messageId));
        if (!local || !fs.existsSync(local)) {
          throw demoError(`Part ${i + 1} of ${parts.length} is missing from your Saved Messages. Download cancelled.`);
        }
        if (part.sha256) {
          const actual = await sha256File(local);
          if (actual !== part.sha256) {
            throw demoError(`Part ${i + 1} of ${parts.length} failed its integrity check. Download cancelled.`);
          }
        }
        const partSize = Number(part.size) || fs.statSync(local).size;
        for (let step = 1; step <= 3; step++) {
          await sleep(25);
          if (onProgress) onProgress((done + (partSize * step) / 3) / total, null, total);
        }
        await appendFileTo(local, tmpPath);
        done += partSize;
      }
      if (onProgress) onProgress(1, total, total);
      await fsp.rename(tmpPath, destPath);
      return destPath;
    } catch (err) {
      await safeUnlink(tmpPath);
      throw err;
    }
  }

  async getPreviewPath(item) {
    this._requireAuth();
    this._ensureLoaded();
    if (isMultipartItem(item)) {
      throw demoError('Preview is not available for multi-part files. Download the file to reassemble the original.');
    }
    const local = this.files.get(Number(item.id));
    if (!local || !fs.existsSync(local)) throw demoError('This file is no longer in your Saved Messages.');
    if (item.kind === 'image') return local;
    throw demoError('Inline preview is only available for images in demo mode. In the real app, files are fetched straight from your Saved Messages.');
  }

  async editCaption(id, caption) {
    this._requireAuth();
    this._ensureLoaded();
    const item = this.items.find((i) => i.id === Number(id));
    if (!item) throw demoError('That file no longer exists in your Saved Messages.');
    const parsed = parseCaption(caption);
    item.caption = caption;
    item.description = parsed.description;
    item.tags = parsed.tags;
    this._persist();
  }

  async deleteMessages(ids) {
    this._requireAuth();
    this._ensureLoaded();
    const set = new Set(ids.map(Number));
    const targets = this.items.filter((i) => set.has(i.id));
    const fileIds = new Set(set);
    for (const target of targets) {
      if (isMultipartItem(target)) for (const p of target.parts) fileIds.add(Number(p.messageId));
    }
    this.items = this.items.filter((i) => !set.has(i.id));
    for (const id of fileIds) {
      const local = this.files.get(id);
      if (local) { try { await fsp.unlink(local); } catch (e) { /* ignore */ } }
      this.files.delete(id);
    }
    this._persist();
  }

  async close() { /* nothing to close */ }
}

module.exports = { DemoService };
