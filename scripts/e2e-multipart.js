'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const ELECTRON_PATH = require('electron');

const THRESHOLD = 100000;
const PART_SIZE = 60000;
const ENV = {
  TGCLOUD_DEMO: '1',
  TGCLOUD_MULTIPART_THRESHOLD: String(THRESHOLD),
  TGCLOUD_PART_SIZE: String(PART_SIZE),
};

let passed = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  passed++;
  console.log(`  ok — ${message}`);
}

async function launchApp(dataDir) {
  const packaged = process.env.TGCLOUD_E2E_EXE;
  const app = await electron.launch({
    executablePath: packaged || ELECTRON_PATH,
    args: packaged ? [] : ['.'],
    cwd: packaged ? path.dirname(packaged) : ROOT,
    env: { ...process.env, ...ENV, TGCLOUD_DATA_DIR: dataDir },
  });
  global.__e2eApp = app;
  const page = await app.firstWindow();
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
  await page.waitForLoadState('domcontentloaded');
  return { app, page, errors };
}

async function waitRows(page, count, timeout = 15000) {
  await page.waitForFunction((n) => document.querySelectorAll('.file-row, .file-card').length === n, count, { timeout });
}

async function main() {
  const dataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-multipart-e2e-'));
  const fixtures = path.join(dataDir, 'fixtures');
  await fsp.mkdir(fixtures, { recursive: true });
  const bigPath = path.join(fixtures, 'big-backup.bin');
  const bigBytes = Buffer.alloc(200000);
  for (let i = 0; i < bigBytes.length; i++) bigBytes[i] = (i * 73 + 19) % 256;
  await fsp.writeFile(bigPath, bigBytes);
  const smallPath = path.join(fixtures, 'small-note.txt');
  await fsp.writeFile(smallPath, 'small ordinary file\n', 'utf8');
  const demoStore = path.join(dataDir, 'demo-store');

  console.log('\n[1] Launch demo with small multipart thresholds for testing');
  let { app, page, errors } = await launchApp(dataDir);
  await page.waitForSelector('#app-view:not(.hidden)', { timeout: 15000 });
  await page.waitForSelector('.file-row');
  await waitRows(page, 13);
  ok(true, 'demo library loads with 13 seeded files');

  console.log('\n[2] Upload sheet flags the large file');
  await app.evaluate(({ dialog }, paths) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: paths });
  }, [bigPath, smallPath]);
  await page.locator('#upload-btn').click();
  await page.waitForSelector('.modal-upload');
  const bigUploadRow = page.locator('.upload-file', { hasText: 'big-backup.bin' });
  const smallUploadRow = page.locator('.upload-file', { hasText: 'small-note.txt' });
  ok((await page.locator('.upload-file').count()) === 2, 'upload sheet lists both chosen files');
  ok((await bigUploadRow.locator('.upload-file-meta').textContent()).includes('stored as 4 parts'), 'large file is flagged as stored in 4 parts');
  ok(!(await smallUploadRow.locator('.upload-file-meta').textContent()).includes('stored as'), 'small file is not flagged as multi-part');
  ok((await page.locator('.modal-foot-note').textContent()).includes('multiple parts'), 'upload sheet explains multi-part storage');
  const tagField = page.locator('#upload-tag-field');
  await tagField.fill('backup');
  await tagField.press('Enter');
  await page.locator('#upload-desc').fill('Nightly snapshot that must download as one file.');
  await page.locator('#upload-submit').click();
  await page.waitForSelector('.modal-upload', { state: 'detached' });
  await page.waitForFunction(() => {
    const items = document.querySelectorAll('.tray-item');
    return items.length === 2 && document.querySelectorAll('.tray-pct.done').length === 2;
  }, null, { timeout: 25000 });
  ok(true, 'both uploads complete in the tray');
  await waitRows(page, 15);
  ok((await page.locator('#view-subtitle').textContent()).startsWith('15 files'), 'library count grows from 13 to 15 logical files');
  ok((await page.locator('.sidebar .nav-item', { hasText: 'Other' }).locator('.nav-count').textContent()) === '1', 'large binary is counted once under Other');
  ok((await page.locator('.sidebar .nav-item', { hasText: 'Documents' }).locator('.nav-count').textContent()) === '6', 'small text file is counted once under Documents');
  const partFiles = fs.readdirSync(demoStore).filter((n) => n.endsWith('.tgpart'));
  ok(partFiles.length === 4, 'large file is actually stored as 4 part files');

  console.log('\n[3] Dashboard marks the logical file as multi-part');
  const bigRow = page.locator('.file-row', { hasText: 'big-backup.bin' });
  const smallRow = page.locator('.file-row', { hasText: 'small-note.txt' });
  ok((await bigRow.count()) === 1, 'dashboard shows one row for the multi-part file');
  ok((await bigRow.locator('.part-badge').textContent()).replace(/\s+/g, ' ').trim() === 'Multi-part · 4 parts', 'row shows the Multi-part · 4 parts badge');
  ok((await smallRow.locator('.part-badge').count()) === 0, 'ordinary single file has no multi-part badge');
  ok((await bigRow.locator('.tag-chip').allTextContents()).includes('#backup'), 'tags are shown on the multi-part file');
  ok((await page.locator('.file-row', { hasText: 'big-backup.bin.part001' }).count()) === 0, 'part messages are hidden from the dashboard');

  await page.locator('#view-grid-btn').click();
  await page.waitForSelector('.file-grid');
  const bigCard = page.locator('.file-card', { hasText: 'big-backup.bin' });
  ok((await bigCard.count()) === 1 && (await bigCard.locator('.part-badge').textContent()).includes('4 parts'), 'grid card also shows the multi-part badge');
  ok((await page.locator('.file-card').count()) === 15, 'grid still has 15 logical files');
  await page.locator('#view-list-btn').click();
  await page.waitForSelector('.file-row');

  console.log('\n[4] Preview explains multi-part storage without trying to stream a part');
  await bigRow.locator('.file-name').click();
  await page.waitForSelector('.modal-preview');
  ok((await page.locator('.modal-preview #preview-title').textContent()) === 'big-backup.bin', 'preview opens with the original filename');
  ok((await page.locator('.preview-desc').textContent()).includes('Nightly snapshot'), 'preview shows the description');
  ok((await page.locator('.preview-tags .tag-chip').allTextContents()).join('|') === '#backup', 'preview shows the tags');
  ok((await page.locator('.preview-doc-art .part-badge').count()) === 1, 'preview stage carries the multi-part badge');
  ok((await page.locator('.parts-info strong').textContent()).includes('Stored in 4 parts'), 'preview details state the part count');
  ok((await page.locator('.parts-info span').textContent()).includes('one original file'), 'preview explains reassembly on download');
  ok((await page.locator('.preview-media').count()) === 0, 'preview does not attempt to play a raw part');
  ok(await page.locator('.modal-preview [data-action="preview-download"]').isVisible(), 'download action remains available');
  await page.locator('.modal-preview .modal-close').click();
  await page.waitForSelector('.modal-preview', { state: 'detached' });

  console.log('\n[5] Download reassembles the original single file');
  const downloadDir = path.join(dataDir, 'downloads');
  const downloadPath = path.join(downloadDir, 'big-backup.bin');
  await app.evaluate(({ dialog }, outPath) => {
    global.__lastSaveOptions = null;
    dialog.showSaveDialog = async (_win, options) => {
      global.__lastSaveOptions = options;
      return { canceled: false, filePath: outPath };
    };
  }, downloadPath);
  await bigRow.locator('[data-action="download"]').click();
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.tray-status')).some((el) => el.textContent.includes('Saved to')), null, { timeout: 15000 });
  const saveOptions = await app.evaluate(() => global.__lastSaveOptions);
  ok(path.basename(saveOptions.defaultPath) === 'big-backup.bin', 'save dialog suggests the original filename');
  ok(fs.existsSync(downloadPath), 'reassembled file exists at the chosen output path');
  const rebuilt = fs.readFileSync(downloadPath);
  ok(rebuilt.length === bigBytes.length, 'reassembled file has the original size');
  ok(rebuilt.equals(bigBytes), 'reassembled bytes match the original file exactly');
  ok(fs.readdirSync(downloadDir).filter((n) => n.startsWith('.tgcloud-download-')).length === 0, 'temporary download files are cleaned up');
  ok((await page.locator('.tray-filename', { hasText: 'big-backup.bin' }).count()) >= 1, 'transfer tray names the original file');
  await page.locator('.tray-clear').click();
  await page.waitForSelector('#transfer-tray', { state: 'hidden' });

  console.log('\n[6] Sync keeps the logical file and its badge');
  await page.locator('#sync-btn').click();
  await page.waitForFunction(() => document.querySelector('.sync-dot') && !document.querySelector('.sync-dot').classList.contains('busy') && document.querySelector('#sync-btn .spin') === null, null, { timeout: 10000 });
  await waitRows(page, 15);
  ok((await page.locator('.file-row', { hasText: 'big-backup.bin' }).locator('.part-badge').textContent()).includes('4 parts'), 'manual sync preserves the multi-part badge');
  ok((await page.locator('.file-row', { hasText: 'big-backup.bin' }).count()) === 1, 'sync keeps the multi-part file as one logical row');

  console.log('\n[7] Relaunch preserves multi-part metadata');
  ok(errors.length === 0, `no renderer errors during first session${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await app.close();
  ({ app, page, errors } = await launchApp(dataDir));
  await page.waitForSelector('#app-view:not(.hidden)', { timeout: 15000 });
  await page.waitForSelector('.file-row');
  await waitRows(page, 15);
  const persistedRow = page.locator('.file-row', { hasText: 'big-backup.bin' });
  ok((await persistedRow.count()) === 1 && (await persistedRow.locator('.part-badge').textContent()).includes('4 parts'), 'after relaunch the file still shows as Multi-part · 4 parts');

  console.log('\n[8] Deleting the logical file removes every part');
  await persistedRow.locator('[data-action="delete"]').click();
  await page.waitForSelector('.modal-confirm');
  ok((await page.locator('.confirm-name').textContent()) === 'big-backup.bin', 'delete confirmation names the original file');
  await page.locator('#confirm-delete').click();
  await page.waitForSelector('.modal-confirm', { state: 'detached' });
  await waitRows(page, 14);
  ok((await page.locator('.file-row', { hasText: 'big-backup.bin' }).count()) === 0, 'multi-part file disappears after deletion');
  ok((await page.locator('.file-row', { hasText: 'small-note.txt' }).count()) === 1, 'the ordinary file remains');
  ok(fs.readdirSync(demoStore).filter((n) => n.endsWith('.tgpart')).length === 0, 'all part files are removed from storage');
  ok((await page.locator('#view-subtitle').textContent()).startsWith('14 files'), 'library count drops to 14 files');
  ok(errors.length === 0, `no renderer errors during second session${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await app.close();
  console.log(`\nMultipart E2E passed: ${passed} checks.`);
}

main().catch(async (err) => {
  console.error('\nMultipart E2E FAILED:', err && err.stack ? err.stack : err);
  if (global.__e2eApp) {
    try { await global.__e2eApp.close(); } catch (e) { /* ignore */ }
  }
  process.exitCode = 1;
});
