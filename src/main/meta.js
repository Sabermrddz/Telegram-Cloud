'use strict';

const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic', 'heif', 'svg', 'tif', 'tiff', 'avif', 'ico', 'jfif'];
const VIDEO_EXTS = ['mp4', 'mkv', 'mov', 'avi', 'webm', 'wmv', 'flv', 'm4v', '3gp', 'mpg', 'mpeg', 'ts', 'ogv'];
const AUDIO_EXTS = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'oga', 'opus', 'm4a', 'wma', 'aiff', 'aif', 'amr', 'mid', 'midi'];
const ARCHIVE_EXTS = ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'tgz', 'iso', 'zst', 'cab', 'lz', 'lzma'];
const DOCUMENT_EXTS = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'markdown', 'rtf', 'odt', 'ods', 'odp',
  'csv', 'tsv', 'epub', 'mobi', 'azw3', 'tex', 'json', 'xml', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'log',
  'html', 'htm', 'css', 'scss', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'java', 'kt', 'c', 'h', 'cpp',
  'hpp', 'cs', 'go', 'rs', 'rb', 'php', 'swift', 'sql', 'sh', 'bat', 'ps1', 'psd', 'ai', 'eps', 'fig', 'sketch',
  'xd', 'dwg', 'dxf', 'pages', 'numbers', 'key', 'vcf', 'ics', 'eml', 'msg', 'srt', 'vtt', 'apk', 'exe', 'dll',
];

const MIME_BY_EXT = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp',
  bmp: 'image/bmp', heic: 'image/heic', heif: 'image/heif', svg: 'image/svg+xml', tif: 'image/tiff', tiff: 'image/tiff',
  avif: 'image/avif', ico: 'image/x-icon',
  mp4: 'video/mp4', m4v: 'video/mp4', mkv: 'video/x-matroska', mov: 'video/quicktime', avi: 'video/x-msvideo',
  webm: 'video/webm', wmv: 'video/x-ms-wmv', flv: 'video/x-flv', '3gp': 'video/3gpp', mpg: 'video/mpeg', mpeg: 'video/mpeg',
  ts: 'video/mp2t', ogv: 'video/ogg',
  mp3: 'audio/mpeg', wav: 'audio/wav', flac: 'audio/flac', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg',
  opus: 'audio/ogg', m4a: 'audio/mp4', wma: 'audio/x-ms-wma', aiff: 'audio/aiff', aif: 'audio/aiff', amr: 'audio/amr',
  mid: 'audio/midi', midi: 'audio/midi',
  zip: 'application/zip', rar: 'application/vnd.rar', '7z': 'application/x-7z-compressed', tar: 'application/x-tar',
  gz: 'application/gzip', tgz: 'application/gzip', bz2: 'application/x-bzip2', xz: 'application/x-xz',
  iso: 'application/x-iso9660-image', zst: 'application/zstd',
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain', md: 'text/markdown', markdown: 'text/markdown', rtf: 'application/rtf', csv: 'text/csv',
  tsv: 'text/tab-separated-values', html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript',
  mjs: 'text/javascript', ts: 'text/plain', json: 'application/json', xml: 'application/xml', yaml: 'text/yaml',
  yml: 'text/yaml', log: 'text/plain', epub: 'application/epub+zip', apk: 'application/vnd.android.package-archive',
  exe: 'application/vnd.microsoft.portable-executable',
};

const MIME_EXT_FALLBACK = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg',
  'image/heic': 'heic', 'image/bmp': 'bmp', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm',
  'video/x-matroska': 'mkv', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav',
  'audio/flac': 'flac', 'application/pdf': 'pdf', 'application/zip': 'zip', 'text/plain': 'txt',
  'application/x-tar': 'tar', 'application/gzip': 'gz', 'application/msword': 'doc',
};

const PHOTO_COMPRESSIBLE_EXTS = ['jpg', 'jpeg', 'png'];

function extOf(name) {
  const base = String(name || '').split(/[\\/]/).pop() || '';
  const idx = base.lastIndexOf('.');
  if (idx <= 0 || idx === base.length - 1) return '';
  return base.slice(idx + 1).toLowerCase();
}

function baseNameOf(p) {
  return String(p || '').split(/[\\/]/).pop() || String(p || '');
}

function kindFor(ext, mime) {
  const e = String(ext || '').toLowerCase().replace(/^\./, '');
  const m = String(mime || '').toLowerCase();
  if (IMAGE_EXTS.includes(e)) return 'image';
  if (VIDEO_EXTS.includes(e)) return 'video';
  if (AUDIO_EXTS.includes(e)) return 'audio';
  if (ARCHIVE_EXTS.includes(e)) return 'archive';
  if (DOCUMENT_EXTS.includes(e)) return 'document';
  if (e) return 'other';
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('audio/')) return 'audio';
  if (m.startsWith('text/') || m === 'application/pdf' || m.includes('document') || m.includes('sheet') || m.includes('presentation')) return 'document';
  if (m === 'application/zip' || m.includes('compressed') || m.includes('archive')) return 'archive';
  return 'other';
}

function mimeFor(ext, fallback) {
  const e = String(ext || '').toLowerCase().replace(/^\./, '');
  return MIME_BY_EXT[e] || fallback || 'application/octet-stream';
}

function extFromMime(mime) {
  const m = String(mime || '').toLowerCase().split(';')[0].trim();
  if (MIME_EXT_FALLBACK[m]) return MIME_EXT_FALLBACK[m];
  if (m.startsWith('image/')) return m.slice(6) || 'img';
  if (m.startsWith('video/')) return m.slice(6) || 'mp4';
  if (m.startsWith('audio/')) return m.slice(6) || 'mp3';
  return '';
}

function normalizeTag(raw) {
  const t = String(raw == null ? '' : raw)
    .trim()
    .replace(/^#+/, '')
    .replace(/[\s-]+/g, '_')
    .replace(/[^\p{L}\p{N}_]/gu, '')
    .slice(0, 64)
    .toLowerCase();
  if (!/[\p{L}_]/u.test(t)) return '';
  return t;
}

function normalizeTags(tags) {
  const out = [];
  for (const t of Array.isArray(tags) ? tags : String(tags || '').split(/[\s,]+/)) {
    const n = normalizeTag(t);
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

function parseCaption(caption) {
  const text = String(caption || '');
  const tags = [];
  for (const m of text.matchAll(/(?:^|\s)#([\p{L}_][\p{L}\p{N}_]{0,63})/gu)) {
    const t = normalizeTag(m[1]);
    if (t && !tags.includes(t)) tags.push(t);
  }
  const description = text
    .replace(/(^|\s)#[\p{L}_][\p{L}\p{N}_]{0,63}/gu, '$1')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { description, tags };
}

const CAPTION_LIMIT = 1024;

function buildCaption(description, tags) {
  const tagList = normalizeTags(tags);
  let desc = String(description || '').replace(/\r\n/g, '\n').trim();
  let keptTags = tagList;
  let tagLine = keptTags.map((t) => '#' + t).join(' ');
  if (tagLine.length > CAPTION_LIMIT) {
    keptTags = [];
    let used = 0;
    for (const tag of tagList) {
      const token = '#' + tag;
      const extra = token.length + (used ? 1 : 0);
      if (used + extra > CAPTION_LIMIT) break;
      keptTags.push(tag);
      used += extra;
    }
    tagLine = keptTags.map((t) => '#' + t).join(' ');
  }
  if (!tagLine) return desc.slice(0, CAPTION_LIMIT);
  const room = CAPTION_LIMIT - tagLine.length - 2;
  if (room < 1) return tagLine;
  if (desc.length > room) {
    desc = desc.slice(0, Math.max(0, room - 1)).replace(/\s+$/, '') + '…';
  }
  return desc ? desc + '\n\n' + tagLine : tagLine;
}

function isPhotoCompressible(ext) {
  return PHOTO_COMPRESSIBLE_EXTS.includes(String(ext || '').toLowerCase());
}

function formatDateForName(unixSeconds) {
  const d = new Date(Number(unixSeconds) * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}

module.exports = {
  IMAGE_EXTS, VIDEO_EXTS, AUDIO_EXTS, ARCHIVE_EXTS, DOCUMENT_EXTS, MIME_BY_EXT, PHOTO_COMPRESSIBLE_EXTS, CAPTION_LIMIT,
  extOf, baseNameOf, kindFor, mimeFor, extFromMime, normalizeTag, normalizeTags, parseCaption, buildCaption,
  isPhotoCompressible, formatDateForName,
};
