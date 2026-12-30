'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const meta = require(path.join(__dirname, '..', 'src', 'main', 'meta.js'));
const svc = require(path.join(__dirname, '..', 'src', 'main', 'telegram-service.js'));

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ok — ${name}`);
  } catch (err) {
    console.error(`  FAIL — ${name}`);
    throw err;
  }
}

console.log('meta');

test('extOf handles normal, dotted and missing extensions', () => {
  assert.equal(meta.extOf('Report.v2.PDF'), 'pdf');
  assert.equal(meta.extOf('C:\\Users\\me\\archive.tar.gz'), 'gz');
  assert.equal(meta.extOf('README'), '');
  assert.equal(meta.extOf('.gitignore'), '');
  assert.equal(meta.extOf('photo.JPG'), 'jpg');
});

test('kindFor classifies every filter category', () => {
  assert.equal(meta.kindFor('jpg', 'image/jpeg'), 'image');
  assert.equal(meta.kindFor('png', ''), 'image');
  assert.equal(meta.kindFor('gif', ''), 'image');
  assert.equal(meta.kindFor('heic', ''), 'image');
  assert.equal(meta.kindFor('mp4', 'video/mp4'), 'video');
  assert.equal(meta.kindFor('mkv', ''), 'video');
  assert.equal(meta.kindFor('mp3', ''), 'audio');
  assert.equal(meta.kindFor('flac', ''), 'audio');
  assert.equal(meta.kindFor('pdf', ''), 'document');
  assert.equal(meta.kindFor('docx', ''), 'document');
  assert.equal(meta.kindFor('md', ''), 'document');
  assert.equal(meta.kindFor('zip', ''), 'archive');
  assert.equal(meta.kindFor('tar', ''), 'archive');
  assert.equal(meta.kindFor('xyz', ''), 'other');
  assert.equal(meta.kindFor('', 'image/webp'), 'image');
  assert.equal(meta.kindFor('', 'application/pdf'), 'document');
});

test('normalizeTag produces Telegram-safe hashtags', () => {
  assert.equal(meta.normalizeTag('  #Work '), 'work');
  assert.equal(meta.normalizeTag('Q4 Reports'), 'q4_reports');
  assert.equal(meta.normalizeTag('finance-2026'), 'finance_2026');
  assert.equal(meta.normalizeTag('héllo!!'), 'héllo');
  assert.equal(meta.normalizeTag('###'), '');
  assert.deepEqual(meta.normalizeTags(['Work', 'work', ' Travel ', '#photos', 'a-b']), ['work', 'travel', 'photos', 'a_b']);
});

test('parseCaption extracts tags and leaves a clean description', () => {
  const parsed = meta.parseCaption('Quarterly review — final.\n\n#work #Q4_Reports');
  assert.equal(parsed.description, 'Quarterly review — final.');
  assert.deepEqual(parsed.tags, ['work', 'q4_reports']);
});

test('parseCaption ignores mid-word hashes and plain captions', () => {
  assert.deepEqual(meta.parseCaption('just a note').tags, []);
  assert.equal(meta.parseCaption('issue #42 is fixed').description, 'issue #42 is fixed');
  assert.deepEqual(meta.parseCaption('').tags, []);
});

test('buildCaption round-trips through parseCaption', () => {
  const caption = meta.buildCaption('  Trip to Iceland  ', ['Travel', 'photos', 'travel']);
  assert.equal(caption, 'Trip to Iceland\n\n#travel #photos');
  const parsed = meta.parseCaption(caption);
  assert.equal(parsed.description, 'Trip to Iceland');
  assert.deepEqual(parsed.tags, ['travel', 'photos']);
});

test('buildCaption handles empty pieces', () => {
  assert.equal(meta.buildCaption('', []), '');
  assert.equal(meta.buildCaption('Only text', []), 'Only text');
  assert.equal(meta.buildCaption('  ', ['work']), '#work');
});

test('buildCaption keeps the Telegram 1024 character limit', () => {
  const longDesc = 'word '.repeat(400);
  const caption = meta.buildCaption(longDesc, ['work', 'reports']);
  assert.ok(caption.length <= meta.CAPTION_LIMIT, `length ${caption.length}`);
  assert.ok(caption.endsWith('#work #reports'));
  const parsed = meta.parseCaption(caption);
  assert.deepEqual(parsed.tags, ['work', 'reports']);
  const onlyTags = meta.buildCaption('x'.repeat(2000), []);
  assert.ok(onlyTags.length <= meta.CAPTION_LIMIT);
});

test('buildCaption keeps whole tags when many long tags approach the caption limit', () => {
  const tags = Array.from({ length: 20 }, (_, i) => `tag${String(i).padStart(2, '0')}_` + 'x'.repeat(44));
  const caption = meta.buildCaption('description '.repeat(200), tags);
  assert.ok(caption.length <= meta.CAPTION_LIMIT, `length ${caption.length}`);
  const parsed = meta.parseCaption(caption);
  assert.ok(parsed.tags.length > 0 && parsed.tags.length < tags.length);
  assert.ok(parsed.tags.every((tag) => tags.includes(tag)));
  assert.ok(parsed.description.length > 0);
  assert.ok(caption.endsWith(parsed.tags.map((tag) => '#' + tag).join(' ')));
});

test('photo compression only qualifies JPG and PNG', () => {
  assert.equal(meta.isPhotoCompressible('jpg'), true);
  assert.equal(meta.isPhotoCompressible('JPEG'), true);
  assert.equal(meta.isPhotoCompressible('png'), true);
  assert.equal(meta.isPhotoCompressible('gif'), false);
  assert.equal(meta.isPhotoCompressible('webp'), false);
  assert.equal(meta.isPhotoCompressible('svg'), false);
});

test('formatDateForName is filesystem-safe', () => {
  const s = meta.formatDateForName(1798450000);
  assert.match(s, /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/);
});

console.log('service helpers');

test('toUserMessage maps Telegram error codes to readable text', () => {
  const err = new Error('PHONE_CODE_INVALID (caused by auth.SignIn)');
  err.errorMessage = 'PHONE_CODE_INVALID (caused by auth.SignIn)';
  assert.match(svc.toUserMessage(err), /incorrect/i);
  assert.match(svc.toUserMessage({ errorMessage: 'FLOOD_WAIT_42' }), /42 s/);
  assert.match(svc.toUserMessage({ errorMessage: 'FLOOD_WAIT_120' }), /2 min/);
  assert.match(svc.toUserMessage({ errorMessage: 'AUTH_KEY_UNREGISTERED' }), /sign in again/i);
  assert.equal(svc.isAuthError({ errorMessage: 'AUTH_KEY_UNREGISTERED' }), true);
  assert.equal(svc.isAuthError({ errorMessage: 'FLOOD_WAIT_42' }), false);
  assert.equal(svc.isPasswordNeeded({ errorMessage: 'SESSION_PASSWORD_NEEDED' }), true);
  const local = svc.localError('Friendly local message');
  assert.equal(svc.toUserMessage(local), 'Friendly local message');
});

test('normalizePhone adds a plus and strips formatting', () => {
  assert.equal(svc.normalizePhone('+213 555 123 456'), '+213555123456');
  assert.equal(svc.normalizePhone('(213) 555-123-456'), '+213555123456');
  assert.equal(svc.normalizePhone('00213555123456'), '+213555123456');
});

test('sanitizeUser builds a display name and masks the phone', () => {
  const u = svc.sanitizeUser({ id: 42, firstName: 'Ada', lastName: 'Lovelace', username: 'ada', phone: '+213555123456' });
  assert.equal(u.name, 'Ada Lovelace');
  assert.equal(u.username, 'ada');
  assert.ok(!u.phone.includes('5551'));
  assert.ok(u.phone.endsWith('56'));
});

test('itemFromMessage ignores plain text messages', () => {
  assert.equal(svc.itemFromMessage({ id: 1, message: 'hello' }), null);
  assert.equal(svc.itemFromMessage(null), null);
});

console.log(`\n${passed} checks passed.`);
