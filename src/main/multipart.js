'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const crypto = require('node:crypto');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { extOf, kindFor, mimeFor, parseCaption } = require('./meta');

// Files larger than 2 GiB are stored as multiple Telegram documents and
// hidden behind one logical library item.
const MULTIPART_THRESHOLD_BYTES = 2_000_000_000;
// Keep every part comfortably below Telegram's 2 GB per-file limit
// (1900 MiB is also below 2,000,000,000 bytes).
const MULTIPART_PART_BYTES = 1900 * 1024 * 1024;

const MANIFEST_FORMAT = 'tgcloud-multipart';
const MANIFEST_VERSION = 1;
const MANIFEST_PREFIX = '.tgcloud-manifest-';
const PART_SUFFIX = '.tgpart';

function positiveInt(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function multipartPlan(size, threshold, partSize) {
  const total = Number(size);
  const limit = Math.min(positiveInt(threshold, MULTIPART_THRESHOLD_BYTES), MULTIPART_THRESHOLD_BYTES);
  const rawChunk = Math.min(positiveInt(partSize, MULTIPART_PART_BYTES), MULTIPART_PART_BYTES);
  if (!Number.isFinite(total) || total <= limit) {
    return { multipart: false, partCount: 1, partSize: null, threshold: limit };
  }
  const chunk = Math.min(rawChunk, limit, MULTIPART_PART_BYTES);
  const partCount = Math.max(2, Math.ceil(total / chunk));
  return { multipart: true, partCount, partSize: chunk, threshold: limit };
}

function newGroupId() {
  return crypto.randomBytes(12).toString('hex');
}

function manifestFileName(groupId) {
  return `${MANIFEST_PREFIX}${groupId}.json`;
}

function isManifestFileName(name) {
  return /^\.tgcloud-manifest-[a-f0-9]{8,64}\.json$/i.test(String(name || ''));
}

function partFileName(name, index, count) {
  const original = String(name || 'file');
  const dot = original.lastIndexOf('.');
  const stem = dot > 0 ? original.slice(0, dot) : original;
  const ext = dot > 0 ? original.slice(dot) : '';
  const tag = `.part${String(index + 1).padStart(3, '0')}of${String(count).padStart(3, '0')}`;
  const tail = `${tag}${PART_SUFFIX}`;
  const budget = 180;
  let useStem = stem || 'file';
  let useExt = ext;
  if (useStem.length + useExt.length + tail.length > budget) {
    const extRoom = Math.max(0, budget - tail.length - Math.min(useStem.length, 80));
    useExt = useExt.slice(0, Math.min(useExt.length, extRoom));
    useStem = useStem.slice(0, Math.max(1, budget - tail.length - useExt.length));
  }
  return `${useStem}${useExt}${tail}`;
}

function isPartFileName(name) {
  return String(name || '').toLowerCase().endsWith(PART_SUFFIX);
}

function partCaption(index, count) {
  return `Telegram Cloud part ${index + 1} of ${count}`;
}

function isPartCaption(caption) {
  return /^\s*Telegram Cloud part \d+ of \d+\b/.test(String(caption || ''));
}

function buildManifest(input) {
  const name = String((input && input.name) || 'file');
  const ext = String((input && input.ext) || extOf(name) || '').toLowerCase();
  const mime = String((input && input.mime) || mimeFor(ext) || 'application/octet-stream');
  const total = Number(input && input.size) || 0;
  const parts = ((input && input.parts) || [])
    .map((p, i) => ({
      index: Number.isInteger(Number(p && p.index)) ? Number(p.index) : i,
      messageId: Number(p && p.messageId),
      fileName: String((p && p.fileName) || ''),
      size: Number(p && p.size) || 0,
      sha256: String((p && p.sha256) || ''),
    }))
    .sort((a, b) => a.index - b.index);
  return {
    format: MANIFEST_FORMAT,
    version: MANIFEST_VERSION,
    groupId: String((input && input.groupId) || newGroupId()),
    name,
    size: total,
    ext,
    mime,
    kind: kindFor(ext, mime),
    partSize: positiveInt(input && input.partSize, MULTIPART_PART_BYTES),
    partCount: parts.length,
    parts,
    createdAt: Number(input && input.createdAt) || Math.floor(Date.now() / 1000),
  };
}

function parseManifest(obj) {
  if (!obj || typeof obj !== 'object' || obj.format !== MANIFEST_FORMAT || Number(obj.version) !== MANIFEST_VERSION || !Array.isArray(obj.parts) || !obj.parts.length) return null;
  const candidateName = String(obj.name || '');
  if (!candidateName || candidateName === '.' || candidateName === '..' || /[\\/\0<>:"|?*\x00-\x1f]/.test(candidateName) || /[. ]$/.test(candidateName)) return null;
  const total = Number(obj.size);
  if (!Number.isFinite(total) || total <= 0) return null;
  const seen = new Set();
  const seenMessages = new Set();
  const parts = [];
  for (const raw of obj.parts) {
    if (!raw || typeof raw !== 'object') return null;
    const messageId = Number(raw.messageId);
    const index = raw.index == null ? parts.length : Number(raw.index);
    const size = Number(raw.size);
    if (!Number.isInteger(messageId) || messageId <= 0 || seenMessages.has(messageId)) return null;
    if (!Number.isInteger(index) || index < 0 || seen.has(index)) return null;
    if (!Number.isSafeInteger(size) || size <= 0 || size > MULTIPART_PART_BYTES) return null;
    if (typeof raw.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(raw.sha256)) return null;
    const fileName = String(raw.fileName || '');
    if (!fileName || /[\\/]/.test(fileName) || !isPartFileName(fileName)) return null;
    if (fileName !== partFileName(candidateName, index, obj.parts.length)) return null;
    seen.add(index);
    seenMessages.add(messageId);
    parts.push({
      index,
      messageId,
      fileName,
      size,
      sha256: raw.sha256.toLowerCase(),
    });
  }
  parts.sort((a, b) => a.index - b.index);
  if (parts.some((part, index) => part.index !== index)) return null;
  if (obj.partCount != null && Number(obj.partCount) !== parts.length) return null;
  if (!Number.isSafeInteger(total) || parts.reduce((sum, part) => sum + part.size, 0) !== total) return null;
  const name = candidateName;
  const groupId = String(obj.groupId || '');
  if (!/^[a-f0-9]{8,64}$/i.test(groupId)) return null;
  const ext = String(obj.ext || extOf(name) || '').toLowerCase();
  const mime = String(obj.mime || mimeFor(ext) || 'application/octet-stream');
  const computedKind = kindFor(ext, mime);
  return {
    format: MANIFEST_FORMAT,
    version: Number(obj.version) || MANIFEST_VERSION,
    groupId,
    name,
    size: total,
    ext,
    mime,
    kind: computedKind === 'other' && obj.kind ? String(obj.kind) : computedKind,
    partSize: Number(obj.partSize) || 0,
    partCount: parts.length,
    parts,
    createdAt: Number(obj.createdAt) || 0,
  };
}

function multipartItemFromManifest(manifest, { id, caption = '', date = 0, presentIds = null } = {}) {
  const parsed = parseCaption(caption);
  const parts = manifest.parts.map((p) => {
    const part = {
      index: p.index,
      messageId: p.messageId,
      fileName: p.fileName,
      size: p.size,
      sha256: p.sha256,
    };
    if (presentIds && !presentIds.has(p.messageId)) part.missing = true;
    return part;
  });
  const storedSize = parts.reduce((sum, p) => sum + (Number(p.size) || 0), 0);
  const computedKind = kindFor(manifest.ext, manifest.mime);
  return {
    id: Number(id),
    fileName: manifest.name,
    ext: manifest.ext,
    mime: manifest.mime,
    kind: computedKind === 'other' && manifest.kind ? manifest.kind : computedKind,
    size: manifest.size,
    date: Number(date) || 0,
    caption,
    description: parsed.description,
    tags: parsed.tags,
    mediaType: 'multipart',
    parts,
    partCount: parts.length,
    storedSize,
    complete: presentIds ? parts.every((p) => !p.missing) : true,
  };
}

function isMultipartItem(item) {
  return !!(item && item.mediaType === 'multipart' && Array.isArray(item.parts) && item.parts.length);
}

async function splitFileRange(sourcePath, start, endExclusive, destPath) {
  const size = endExclusive - start;
  if (!Number.isFinite(size) || size <= 0) throw new Error('Invalid file range');
  const hash = crypto.createHash('sha256');
  const hasher = new Transform({
    transform(chunk, _enc, cb) {
      hash.update(chunk);
      cb(null, chunk);
    },
  });
  await pipeline(fs.createReadStream(sourcePath, { start, end: endExclusive - 1 }), hasher, fs.createWriteStream(destPath));
  return { size, sha256: hash.digest('hex') };
}

async function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const stream = fs.createReadStream(filePath);
  for await (const chunk of stream) hash.update(chunk);
  return hash.digest('hex');
}

async function appendFileTo(sourcePath, destPath) {
  await pipeline(fs.createReadStream(sourcePath), fs.createWriteStream(destPath, { flags: 'a' }));
}

async function safeUnlink(filePath) {
  try { await fsp.unlink(filePath); } catch (e) { /* ignore */ }
}

module.exports = {
  MULTIPART_THRESHOLD_BYTES, MULTIPART_PART_BYTES, MANIFEST_FORMAT, MANIFEST_VERSION,
  MANIFEST_PREFIX, PART_SUFFIX,
  multipartPlan, newGroupId, manifestFileName, isManifestFileName, partFileName,
  isPartFileName, partCaption, isPartCaption, buildManifest, parseManifest,
  multipartItemFromManifest, isMultipartItem, splitFileRange, sha256File, appendFileTo, safeUnlink,
};
