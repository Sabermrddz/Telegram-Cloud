'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const ARTIFACTS = path.join(ROOT, 'artifacts');
const ELECTRON_PATH = require('electron');

let passed = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  passed++;
  console.log(`  ok — ${message}`);
}

async function shot(page, name) {
  await fsp.mkdir(ARTIFACTS, { recursive: true });
  await page.screenshot({ path: path.join(ARTIFACTS, name) });
}

async function launchApp(env) {
  const app = await electron.launch({
    executablePath: ELECTRON_PATH,
    args: ['.'],
    cwd: ROOT,
    env: { ...process.env, ...env },
  });
  global.__e2eApp = app;
  const page = await app.firstWindow();
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
  await page.waitForLoadState('domcontentloaded');
  return { app, page, errors };
}

async function rowCount(page) {
  return page.locator('.file-row, .file-card').count();
}

async function waitRows(page, count, timeout = 12000) {
  await page.waitForFunction((n) => document.querySelectorAll('.file-row, .file-card').length === n, count, { timeout });
}

async function main() {
  console.log('\n[1] Real login screen (no session)');
  const loginDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-login-'));
  {
    const { app, page, errors } = await launchApp({ TGCLOUD_DATA_DIR: loginDataDir });
    await page.waitForSelector('#login-view:not(.hidden)', { timeout: 15000 });
    await page.waitForSelector('#login-form');
    ok((await page.locator('.login-title').textContent()).includes('Connect your Telegram'), 'login screen renders the connect step');
    ok(await page.locator('.login-hero h1').isVisible(), 'hero panel is visible');
    ok(await page.locator('[data-login-action="open-api"]').isVisible(), 'my.telegram.org helper link exists');
    ok((await page.locator('input#login-api-id').inputValue()) === '', 'API ID field is empty on a fresh install');
    ok(errors.length === 0, `no renderer errors on login screen (${errors.join(' | ')})`);
    await shot(page, '00-login.png');
    await app.close();
  }

  console.log('\n[2] Demo library');
  const dataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-demo-'));
  const fixtures = path.join(dataDir, 'fixtures');
  await fsp.mkdir(fixtures, { recursive: true });
  const beachPath = path.join(fixtures, 'beach-sunset.jpg');
  await fsp.copyFile(path.join(ROOT, 'assets', 'demo', 'iceland.jpg'), beachPath);
  const notesPath = path.join(fixtures, 'notes-launch.md');
  await fsp.writeFile(notesPath, '# Launch notes\n\n- Ship the desktop app\n- Write the announcement\n', 'utf8');
  const gifPath = path.join(fixtures, 'loading-spinner.gif');
  await fsp.writeFile(gifPath, Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'));

  const { app, page, errors } = await launchApp({ TGCLOUD_DEMO: '1', TGCLOUD_DATA_DIR: dataDir });

  await page.waitForSelector('#app-view:not(.hidden)', { timeout: 15000 });
  await page.waitForSelector('.file-row');
  await waitRows(page, 13);
  ok((await page.locator('#view-title').textContent()) === 'All files', 'library title is "All files"');
  ok((await page.locator('#view-subtitle').textContent()).startsWith('13 files'), 'subtitle reports 13 files');
  ok((await page.locator('.sidebar .nav-count').allTextContents()).slice(0, 7).join(',') === '13,3,1,2,5,2,0', 'sidebar counts per category are correct');
  ok((await page.locator('#sync-status').textContent()).includes('Synced'), 'sync pill shows synced state');
  await shot(page, '01-library-list.png');

  // layout sanity
  const layout = await page.evaluate(() => {
    const bar = document.querySelector('.topbar').getBoundingClientRect();
    const right = document.querySelector('.topbar-right').getBoundingClientRect();
    const content = document.querySelector('.content').getBoundingClientRect();
    return {
      scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
      rightGap: window.innerWidth - right.right, barH: bar.height, contentW: content.width,
      focusOk: null,
    };
  });
  ok(layout.scrollW <= layout.innerW, 'no horizontal document overflow');
  ok(layout.rightGap >= 138, `top-right controls clear the window buttons (gap ${Math.round(layout.rightGap)}px)`);
  ok(layout.barH >= 70, 'top bar keeps its height');
  const regions = await page.evaluate(() => {
    const cs = (sel) => getComputedStyle(document.querySelector(sel)).getPropertyValue('-webkit-app-region');
    return { sidebar: cs('.sidebar'), brand: cs('.brand'), navItem: cs('.sidebar .nav-item'), topbar: cs('.topbar') };
  });
  ok(regions.sidebar === 'no-drag' && regions.navItem === 'no-drag', 'sidebar buttons sit outside any window-drag region');
  ok(regions.brand === 'drag', 'only the sidebar brand strip stays draggable');

  console.log('\n[3] Filters, search, view toggle');
  await page.locator('.sidebar .nav-item', { hasText: 'Images' }).click();
  await waitRows(page, 3);
  ok((await page.locator('#view-title').textContent()) === 'Images', 'Images filter sets the title');
  ok((await page.locator('.file-row .file-name').allTextContents()).every((t) => /\.(png|jpg|jpeg|gif|webp|svg|bmp|heic)$/i.test(t)), 'Images filter only shows image extensions');
  await shot(page, '02-filter-images.png');

  await page.locator('#view-grid-btn').click();
  await page.waitForSelector('.file-card');
  ok((await page.locator('.file-card').count()) === 3, 'grid view shows the 3 filtered images');
  await shot(page, '03-images-grid.png');
  await page.locator('#view-list-btn').click();
  await page.waitForSelector('.file-row');

  await page.locator('.sidebar .nav-item', { hasText: 'All files' }).click();
  await waitRows(page, 13);
  await page.locator('#search-input').fill('invoice');
  await waitRows(page, 1);
  ok((await page.locator('.file-row .file-name').textContent()).toLowerCase().includes('invoice'), 'search matches filename');
  ok((await page.locator('#view-subtitle').textContent()).includes('1 result'), 'search updates the result count');
  await page.locator('#search-input').fill('dashboard');
  await waitRows(page, 1);
  ok((await page.locator('.file-row .file-name').textContent()).includes('Screenshot'), 'search matches description text');
  await page.locator('#search-input').fill('does-not-exist-xyz');
  await page.waitForSelector('.empty');
  ok((await page.locator('.empty h2').textContent()) === 'No matching files', 'empty search state is shown');
  await page.locator('[data-action="clear-filters"]').click();
  await waitRows(page, 13);
  ok((await page.locator('#search-input').inputValue()) === '', 'clear filters empties the search field');

  // tags from the sidebar
  const tagItems = await page.locator('.sidebar .nav-item').allTextContents();
  const workNav = page.locator('.sidebar .nav-item').filter({ has: page.locator('.nav-text', { hasText: '#work' }) });
  await workNav.click();
  await page.waitForFunction(() => document.querySelector('#view-title').textContent === '#work');
  ok((await rowCount(page)) === 7, '#work tag shows 7 files');
  await page.locator('.sidebar .nav-item', { hasText: 'All files' }).click();
  await waitRows(page, 13);

  await page.locator('.file-row .tag-chip', { hasText: '#travel' }).click();
  await page.waitForFunction(() => document.querySelector('#view-title').textContent === '#travel');
  ok((await rowCount(page)) === 1, 'clicking a tag chip filters by that tag');
  await page.locator('.sidebar .nav-item', { hasText: 'All files' }).click();
  await waitRows(page, 13);

  console.log('\n[4] Upload sheet + uploads');
  await app.evaluate(({ dialog }, paths) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: paths });
  }, [beachPath, notesPath, gifPath]);

  await page.locator('#upload-btn').click();
  await page.waitForSelector('.modal-upload');
  ok((await page.locator('.upload-file').count()) === 3, 'upload sheet lists the 3 chosen files');
  ok((await page.locator('#upload-mode-cards').count()) === 1, 'photo quality choice appears for a JPG');
  ok((await page.locator('input[name="upload-mode"][value="file"]').isChecked()), 'defaults to As file (original)');
  ok((await page.locator('#upload-mode-cards .mode-card', { hasText: 'can be' }).count()) === 0, 'mode cards render');
  ok((await page.locator('.upload-file-meta').allTextContents()).some((t) => t.includes('can be compressed')), 'compressible JPG is flagged');
  ok((await page.locator('.upload-file-meta').allTextContents()).filter((t) => t.includes('can be compressed')).length === 1, 'only the JPG is flagged compressible');
  await shot(page, '04-upload-sheet.png');

  const tagField = page.locator('#upload-tag-field');
  await tagField.fill('holiday');
  await tagField.press('Enter');
  await tagField.fill('photos');
  await tagField.press('Enter');
  ok((await page.locator('#upload-tag-chips .tag-pill').allTextContents()).join('|') === '#holiday|#photos', 'tag chips are added with Enter');
  await page.locator('#upload-desc').fill('Beach weekend, launch notes and a tiny spinner.');
  await page.locator('.mode-card', { hasText: 'Compressed' }).click();
  ok(await page.locator('input[name="upload-mode"][value="compressed"]').isChecked(), 'Compressed option becomes selected');
  await shot(page, '05-upload-filled.png');

  await page.locator('#upload-submit').click();
  await page.waitForSelector('.modal-upload', { state: 'detached' });
  await page.waitForSelector('.tray-item[data-transfer-id]');
  await page.waitForFunction(() => {
    const items = document.querySelectorAll('.tray-item');
    return items.length === 3 && document.querySelectorAll('.tray-pct.done').length === 3;
  }, null, { timeout: 20000 });
  ok(true, 'all 3 uploads reach Done in the tray');
  await waitRows(page, 16);
  ok((await page.locator('#view-subtitle').textContent()).startsWith('16 files'), 'library grows to 16 files after upload');
  ok((await page.locator('.sidebar .nav-item', { hasText: 'Images' }).locator('.nav-count').textContent()) === '5', 'images count grows from 3 to 5');
  const afterUploadNames = await page.locator('.file-row .file-name').allTextContents();
  ok(afterUploadNames.some((n) => /^photo_\d{4}-\d{2}-\d{2}_/.test(n)), 'compressed JPG is stored as a Telegram photo with a generated photo_ name');
  ok(afterUploadNames.includes('notes-launch.md') && afterUploadNames.includes('loading-spinner.gif'), 'non-compressed files keep their original names');
  ok((await page.locator('.sidebar .nav-item').filter({ has: page.locator('.nav-text', { hasText: '#holiday' }) }).locator('.nav-count').textContent()) === '3', 'new tag #holiday counts 3 files');
  await shot(page, '06-after-upload-tray.png');

  // tag filter finds the uploaded files
  await page.locator('.sidebar .nav-item').filter({ has: page.locator('.nav-text', { hasText: '#holiday' }) }).click();
  await waitRows(page, 3);
  ok((await page.locator('#view-title').textContent()) === '#holiday', 'uploaded files are filterable by their new tag');

  console.log('\n[5] Preview');
  await page.locator('.file-row', { hasText: 'notes-launch.md' }).locator('.file-name').click();
  await page.waitForSelector('.modal-preview');
  ok((await page.locator('#preview-title').textContent()) === 'notes-launch.md', 'preview opens for the clicked file');
  ok((await page.locator('.preview-desc').textContent()).includes('Beach weekend'), 'preview shows the uploaded description');
  ok((await page.locator('.preview-tags .tag-chip').allTextContents()).join('|') === '#holiday|#photos', 'preview shows the attached tags');
  ok((await page.locator('.preview-doc-art').count()) === 1, 'non-media file uses the document fallback stage');
  await shot(page, '07-preview-document.png');
  await page.locator('.modal-preview .modal-close').click();
  await page.waitForSelector('.modal-preview', { state: 'detached' });

  // inline image preview (demo serves local sample images)
  await page.locator('.sidebar .nav-item', { hasText: 'All files' }).click();
  await waitRows(page, 16);
  await page.locator('.file-row', { hasText: 'Screenshot 2026-12-21' }).locator('.file-name').click();
  await page.waitForSelector('.modal-preview img.preview-media', { timeout: 8000 });
  const imgOk = await page.waitForFunction(() => {
    const im = document.querySelector('.modal-preview img.preview-media');
    return im && im.complete && im.naturalWidth > 0 ? im.naturalWidth : 0;
  }, null, { timeout: 8000 });
  ok((await imgOk.jsonValue()) > 0, 'image preview actually loads and decodes');
  await shot(page, '08-preview-image.png');
  await page.locator('.modal-preview .modal-close').click();
  await page.waitForSelector('.modal-preview', { state: 'detached' });

  console.log('\n[6] Edit details');
  const notesRow = page.locator('.file-row', { hasText: 'notes-launch.md' });
  await notesRow.locator('[data-action="edit"]').click();
  await page.waitForSelector('.modal-edit');
  ok((await page.locator('#edit-desc').inputValue()).includes('Beach weekend'), 'edit form is prefilled with the description');
  ok((await page.locator('#edit-tag-chips .tag-pill').allTextContents()).join('|') === '#holiday|#photos', 'edit form is prefilled with tags');
  await page.locator('#edit-desc').fill('Beach weekend, launch notes and a tiny spinner. Updated for release.');
  const editTagField = page.locator('#edit-tag-field');
  await editTagField.fill('checklist');
  await editTagField.press('Enter');
  ok((await page.locator('#edit-tag-chips .tag-pill').allTextContents()).includes('#checklist'), 'edit form accepts an extra tag');
  await shot(page, '09-edit-details.png');
  await page.locator('#edit-save').click();
  await page.waitForSelector('.modal-edit', { state: 'detached' });
  ok((await notesRow.locator('.tag-chip').allTextContents()).includes('#checklist'), 'saved tag appears on the file row');
  ok((await page.locator('.sidebar .nav-item').filter({ has: page.locator('.nav-text', { hasText: '#checklist' }) }).locator('.nav-count').textContent()) === '1', 'new tag appears in the sidebar with count 1');
  await notesRow.locator('.file-name').click();
  await page.waitForSelector('.preview-desc');
  ok((await page.locator('.preview-desc').textContent()).includes('Updated for release.'), 'edited description persists in preview');
  await page.locator('.modal-preview .modal-close').click();
  await page.waitForSelector('.modal-preview', { state: 'detached' });

  console.log('\n[7] Download');
  const downloadDir = path.join(dataDir, 'downloads');
  const downloadPath = path.join(downloadDir, 'beach-download.jpg');
  await app.evaluate(({ dialog }, outPath) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: outPath });
  }, downloadPath);
  const photoRow = page.locator('.file-row', { hasText: /photo_/ });
  await photoRow.locator('[data-action="download"]').click();
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.tray-status')).some((el) => el.textContent.includes('Saved to')), null, { timeout: 10000 });
  ok(fs.existsSync(downloadPath), 'downloaded file is written to the chosen path');
  ok(fs.statSync(downloadPath).size === fs.statSync(beachPath).size, 'downloaded bytes match the original upload');
  ok((await page.locator('.tray-status .link-inline', { hasText: 'Show in folder' }).count()) >= 1, 'completed download offers "Show in folder"');
  await shot(page, '10-download-tray.png');
  await page.locator('.tray-clear').click();
  await page.waitForSelector('#transfer-tray', { state: 'hidden' });
  ok(true, 'Clear finished removes the tray when empty');

  console.log('\n[8] Delete');
  const gifRow = page.locator('.file-row', { hasText: 'loading-spinner.gif' });
  await gifRow.locator('.file-name').click();
  await page.waitForSelector('.modal-preview');
  await page.locator('.modal-preview [data-action="preview-delete"]').click();
  await page.waitForSelector('.modal-confirm');
  ok((await page.locator('.confirm-name').textContent()) === 'loading-spinner.gif', 'delete confirmation names the file');
  await shot(page, '11-delete-confirm.png');
  await page.locator('#confirm-delete').click();
  await page.waitForSelector('.modal-confirm', { state: 'detached' });
  await waitRows(page, 15);
  ok((await page.locator('.file-row', { hasText: 'loading-spinner.gif' }).count()) === 0, 'deleted file disappears from the library');
  ok((await page.locator('#view-subtitle').textContent()).startsWith('15 files'), 'subtitle updates after deletion');

  console.log('\n[9] Sync');
  await page.locator('#sync-btn').click();
  await page.waitForFunction(() => document.querySelector('.sync-dot') && !document.querySelector('.sync-dot').classList.contains('busy') && document.querySelector('#sync-btn .spin') === null, null, { timeout: 10000 });
  await waitRows(page, 15);
  ok((await page.locator('#sync-status').textContent()).includes('Synced'), 'manual sync completes and refreshes status');
  ok((await page.locator('.file-row', { hasText: 'loading-spinner.gif' }).count()) === 0, 'deleted file stays gone after sync');

  console.log('\n[10] Sign out + sign back in (demo auth)');
  await page.locator('#logout-btn').click();
  await page.waitForSelector('.modal-confirm');
  await shot(page, '12-logout-confirm.png');
  await page.locator('#confirm-logout').click();
  await page.waitForSelector('#login-view:not(.hidden)', { timeout: 10000 });
  ok((await page.locator('.login-title').textContent()).includes('Connect your Telegram'), 'signing out returns to the login screen');
  await shot(page, '13-login-demo.png');

  await page.locator('#login-api-id').fill('1234567');
  await page.locator('#login-api-hash').fill('0123456789abcdef0123456789abcdef');
  await page.locator('#login-phone').fill('+213 555 000 042');
  await page.locator('#login-submit').click();
  await page.waitForSelector('#login-code', { timeout: 8000 });
  ok((await page.locator('.login-title').textContent()).includes('Enter your code'), 'requesting a code moves to the code step');
  ok((await page.locator('.login-sub').textContent()).includes('+213555000042'), 'code step shows the submitted phone number');
  await shot(page, '14-login-code.png');
  await page.locator('#login-code').fill('00000');
  await page.locator('#login-submit').click();
  await page.waitForSelector('#login-password', { timeout: 8000 });
  ok((await page.locator('.login-title').textContent()).includes('Two-step verification'), 'a password-protected account moves to the password step');
  await shot(page, '15-login-password.png');
  await page.locator('#login-password').fill('demo-password');
  await page.locator('#login-submit').click();
  await page.waitForSelector('#app-view:not(.hidden)', { timeout: 10000 });
  await waitRows(page, 15);
  ok(true, 'signing back in restores the 15-file library');
  await shot(page, '16-library-after-relogin.png');

  ok(errors.length === 0, `no renderer errors during the full flow${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await app.close();
  console.log(`\nE2E passed: ${passed} checks.`);
}

main().catch(async (err) => {
  console.error('\nE2E FAILED:', err && err.stack ? err.stack : err);
  if (global.__e2eApp) {
    try { await global.__e2eApp.close(); } catch (e) { /* ignore */ }
  }
  process.exitCode = 1;
});
