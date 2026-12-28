'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const mp = require(path.join(__dirname, '..', 'src', 'main', 'multipart.js'));

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok — ${name}`);
  } catch (err) {
    console.error(`  FAIL — ${name}`);
    throw err;
  }
}

async function main() {
  console.log('multipart');
  const GB = 1_000_000_000;

  await test('files up to Telegram\'s 2 GB limit stay single; larger files become at least two parts', () => {
    const atLimit = mp.multipartPlan(2 * GB);
    assert.equal(atLimit.multipart, false);
    assert.equal(atLimit.partCount, 1);
    const over = mp.multipartPlan(2 * GB + 1);
    assert.equal(over.multipart, true);
    assert.ok(over.partCount >= 2);
    assert.ok(over.partSize < 2 * GB);
    const exact = mp.multipartPlan(mp.MULTIPART_THRESHOLD_BYTES + 1);
    assert.equal(exact.multipart, true);
    assert.equal(exact.partCount, 2);
    assert.equal(exact.partSize, mp.MULTIPART_PART_BYTES);
    const big = mp.multipartPlan(5 * GB);
    assert.equal(big.multipart, true);
    assert.equal(big.partCount, Math.ceil((5 * GB) / mp.MULTIPART_PART_BYTES));
    assert.ok(big.partCount >= 3);
  });

  await test('part planning respects custom thresholds for tests', () => {
    const plan = mp.multipartPlan(250, 100, 60);
    assert.deepEqual({ multipart: plan.multipart, partCount: plan.partCount, partSize: plan.partSize }, { multipart: true, partCount: 5, partSize: 60 });
    const capped = mp.multipartPlan(250, 100, 1000);
    assert.equal(capped.partCount, 3);
    assert.equal(capped.partSize, 100);
    assert.equal(mp.multipartPlan(100, 100, 60).multipart, false);
  });

  await test('part filenames and captions identify chunks', () => {
    const name = mp.partFileName('vacation.movie.final.mp4', 0, 3);
    assert.match(name, /part001of003\.tgpart$/);
    assert.ok(name.includes('vacation.movie.final'));
    assert.ok(name.length <= 200);
    assert.equal(mp.isPartFileName(name), true);
    assert.equal(mp.isPartFileName('normal.mp4'), false);
    const longName = mp.partFileName('a'.repeat(300) + '.bin', 1, 2);
    assert.ok(longName.length <= 200);
    const longExt = mp.partFileName('a.' + 'b'.repeat(250), 0, 4);
    assert.ok(longExt.length <= 180);
    assert.match(longExt, /part001of004\.tgpart$/);
    assert.equal(mp.isPartCaption(mp.partCaption(1, 3)), true);
    assert.equal(mp.isPartCaption('Some ordinary caption'), false);
  });

  await test('manifest round-trips and rejects malformed data', () => {
    const parts = [
      { index: 0, messageId: 101, fileName: 'report.pdf.part001of002.tgpart', size: 100, sha256: 'a'.repeat(64) },
      { index: 1, messageId: 102, fileName: 'report.pdf.part002of002.tgpart', size: 50, sha256: 'b'.repeat(64) },
    ];
    const manifest = mp.buildManifest({ groupId: 'abcdef0123456789', name: 'report.pdf', size: 150, parts });
    assert.equal(manifest.format, mp.MANIFEST_FORMAT);
    assert.equal(manifest.partCount, 2);
    const parsed = mp.parseManifest(JSON.parse(JSON.stringify(manifest)));
    assert.ok(parsed);
    assert.equal(parsed.name, 'report.pdf');
    assert.equal(parsed.size, 150);
    assert.deepEqual(parsed.parts.map((p) => p.messageId), [101, 102]);
    assert.equal(parsed.mime, 'application/pdf');
    assert.equal(mp.parseManifest(null), null);
    assert.equal(mp.parseManifest({ format: 'other', parts }), null);
    assert.equal(mp.parseManifest({ ...manifest, parts: [{ index: 0, messageId: 0, size: 1 }] }), null);
    assert.equal(mp.parseManifest({ ...manifest, parts: [{ ...parts[0] }, { ...parts[0] }] }), null);
    assert.equal(mp.parseManifest({ ...manifest, parts: [{ ...parts[0], sha256: 'not-a-hash' }, parts[1]] }), null);
    assert.equal(mp.parseManifest({ ...manifest, parts: [{ ...parts[0], size: 99 }, parts[1]] }), null);
    assert.equal(mp.parseManifest({ ...manifest, size: 0 }), null);
    assert.equal(mp.parseManifest({ ...manifest, groupId: 'not-hex' }), null);
    assert.equal(mp.parseManifest({ ...manifest, name: '..' }), null);
    assert.equal(mp.parseManifest({ ...manifest, name: '../report.pdf' }), null);
    assert.equal(mp.parseManifest({ ...manifest, parts: [parts[0], { ...parts[1], messageId: parts[0].messageId }] }), null);
    assert.equal(mp.parseManifest({ ...manifest, parts: [{ ...parts[0], index: 1 }, { ...parts[1], index: 2 }] }), null);
    assert.equal(mp.parseManifest({ ...manifest, parts: [{ ...parts[0], fileName: 'wrong.part001of002.tgpart' }, parts[1]] }), null);
  });

  await test('manifest to dashboard item marks present and missing parts', () => {
    const manifest = mp.buildManifest({
      groupId: 'abcdef0123456789', name: 'archive.7z', size: 300,
      parts: [
        { index: 0, messageId: 201, fileName: 'a.part001of002.tgpart', size: 200, sha256: '11' },
        { index: 1, messageId: 202, fileName: 'a.part002of002.tgpart', size: 100, sha256: '22' },
      ],
    });
    const complete = mp.multipartItemFromManifest(manifest, { id: 900, caption: 'Backup\n\n#work', date: 123, presentIds: new Set([201, 202]) });
    assert.equal(complete.id, 900);
    assert.equal(complete.mediaType, 'multipart');
    assert.equal(complete.fileName, 'archive.7z');
    assert.equal(complete.kind, 'archive');
    assert.equal(complete.partCount, 2);
    assert.equal(complete.storedSize, 300);
    assert.equal(complete.complete, true);
    assert.deepEqual(complete.tags, ['work']);
    assert.equal(complete.description, 'Backup');
    assert.equal(mp.isMultipartItem(complete), true);
    const missing = mp.multipartItemFromManifest(manifest, { id: 901, presentIds: new Set([201]) });
    assert.equal(missing.complete, false);
    assert.equal(missing.parts[1].missing, true);
    assert.equal(mp.multipartItemFromManifest(manifest, { id: 902 }).complete, true);
  });

  await test('files can be split, hashed and appended back byte-for-byte', async () => {
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-mp-test-'));
    try {
      const original = Buffer.alloc(20000);
      for (let i = 0; i < original.length; i++) original[i] = (i * 31 + 7) % 256;
      const source = path.join(dir, 'source.bin');
      await fsp.writeFile(source, original);
      const p1 = path.join(dir, 'p1');
      const p2 = path.join(dir, 'p2');
      const out = path.join(dir, 'out');
      const a = await mp.splitFileRange(source, 0, 7500, p1);
      const b = await mp.splitFileRange(source, 7500, 20000, p2);
      assert.equal(a.size, 7500);
      assert.equal(b.size, 12500);
      await fsp.writeFile(out, '');
      await mp.appendFileTo(p1, out);
      await mp.appendFileTo(p2, out);
      const rebuilt = await fsp.readFile(out);
      assert.ok(rebuilt.equals(original));
      assert.equal(await mp.sha256File(out), await mp.sha256File(source));
      assert.equal(a.sha256, await mp.sha256File(p1));
    } finally {
      await fsp.rm(dir, { recursive: true, force: true });
    }
  });

  await test('multi-megabyte files stream-split and reassemble with matching hashes', async () => {
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-mp-stream-'));
    try {
      const original = crypto.randomBytes(6 * 1024 * 1024 + 123);
      const source = path.join(dir, 'large.bin');
      await fsp.writeFile(source, original);
      const chunkSize = 2 * 1024 * 1024;
      const parts = [];
      for (let offset = 0, index = 0; offset < original.length; offset += chunkSize, index++) {
        const end = Math.min(original.length, offset + chunkSize);
        const dest = path.join(dir, `part-${index}`);
        const { size, sha256 } = await mp.splitFileRange(source, offset, end, dest);
        parts.push({ dest, size, sha256 });
      }
      assert.equal(parts.length, 4);
      const out = path.join(dir, 'reassembled.bin');
      await fsp.writeFile(out, '');
      for (const part of parts) await mp.appendFileTo(part.dest, out);
      assert.equal(fs.statSync(out).size, original.length);
      assert.equal(await mp.sha256File(out), await mp.sha256File(source));
      assert.ok((await fsp.readFile(out)).equals(original));
    } finally {
      await fsp.rm(dir, { recursive: true, force: true });
    }
  });

  await test('TelegramService multipart upload writes parts, manifest and cleans up on failure', async () => {
    const { TelegramService } = require(path.join(__dirname, '..', 'src', 'main', 'telegram-service.js'));
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-mp-send-'));
    try {
      const original = Buffer.alloc(500);
      for (let i = 0; i < original.length; i++) original[i] = (i * 17 + 3) % 256;
      const source = path.join(dir, 'big.bin');
      await fsp.writeFile(source, original);
      const svc = Object.create(TelegramService.prototype);
      const uploads = [];
      let nextId = 900;
      svc._sendDocument = async (_client, opts) => {
        const stat = await fsp.stat(opts.filePath);
        const sha256 = await mp.sha256File(opts.filePath);
        const bytes = stat.size <= 4096 ? await fsp.readFile(opts.filePath) : null;
        uploads.push({ ...opts, size: stat.size, sha256, bytes, id: ++nextId });
        return { id: nextId, date: 1700000000 };
      };
      const fakeClient = { deleteMessages: async () => { throw new Error('should not delete on success'); } };
      const plan = mp.multipartPlan(500, 200, 150);
      assert.equal(plan.partCount, 4);
      let lastProgress = 0;
      const item = await svc._sendMultipart({
        client: fakeClient, filePath: source, fileName: 'big.bin', ext: 'bin',
        mime: 'application/octet-stream', caption: 'Backup\n\n#work', plan,
        onProgress: (p) => { lastProgress = p; },
      });
      assert.equal(lastProgress, 1);
      assert.equal(uploads.length, 5);
      assert.deepEqual(uploads.slice(0, 4).map((u) => u.size), [150, 150, 150, 50]);
      assert.ok(uploads.slice(0, 4).every((u) => /part00[1-4]of004\.tgpart$/.test(u.fileName)));
      assert.equal(uploads[4].mime, 'application/json');
      assert.equal(uploads[4].caption, 'Backup\n\n#work');
      const manifest = mp.parseManifest(JSON.parse(uploads[4].bytes.toString('utf8')));
      assert.ok(manifest);
      assert.equal(manifest.name, 'big.bin');
      assert.equal(manifest.size, 500);
      assert.deepEqual(manifest.parts.map((p) => p.messageId), [901, 902, 903, 904]);
      assert.deepEqual(manifest.parts.map((p) => p.sha256), uploads.slice(0, 4).map((u) => u.sha256));
      assert.equal(item.id, 905);
      assert.equal(item.mediaType, 'multipart');
      assert.equal(item.fileName, 'big.bin');
      assert.equal(item.size, 500);
      assert.equal(item.partCount, 4);
      assert.equal(item.complete, true);
      assert.ok(uploads.every((u) => !fs.existsSync(u.filePath)), 'temporary upload files are removed');

      // A failure midway removes already uploaded parts and propagates the error.
      const deleted = [];
      let calls = 0;
      svc._sendDocument = async () => {
        calls++;
        if (calls === 3) throw new Error('network lost');
        return { id: 1000 + calls, date: 1700000000 };
      };
      svc._getMessage = async () => null;
      const failingClient = { deleteMessages: async (_peer, ids) => { deleted.push(...ids); } };
      await assert.rejects(() => svc._sendMultipart({
        client: failingClient, filePath: source, fileName: 'big.bin', ext: 'bin',
        mime: 'application/octet-stream', caption: '', plan,
      }), /network lost/);
      assert.deepEqual(deleted, [1001, 1002]);
    } finally {
      await fsp.rm(dir, { recursive: true, force: true });
    }
  });

  await test('TelegramService multipart download verifies and reassembles; failures keep existing destination', async () => {
    const { TelegramService } = require(path.join(__dirname, '..', 'src', 'main', 'telegram-service.js'));
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-mp-dl-'));
    try {
      const original = Buffer.alloc(3500);
      for (let i = 0; i < original.length; i++) original[i] = (i * 29 + 11) % 256;
      const source = path.join(dir, 'source.bin');
      await fsp.writeFile(source, original);
      const sizes = [1200, 1200, 1100];
      const partPaths = [];
      const parts = [];
      let offset = 0;
      for (let i = 0; i < sizes.length; i++) {
        const partPath = path.join(dir, `stored-${i}`);
        const { sha256 } = await mp.splitFileRange(source, offset, offset + sizes[i], partPath);
        partPaths.push(partPath);
        parts.push({ index: i, messageId: 500 + i, fileName: `source.bin.part00${i + 1}of003.tgpart`, size: sizes[i], sha256 });
        offset += sizes[i];
      }
      const manifest = mp.buildManifest({ groupId: 'abcdef0123456789', name: 'source.bin', size: original.length, parts });
      const item = mp.multipartItemFromManifest(manifest, { id: 777, caption: 'Snapshot\n\n#backup', date: 123, presentIds: new Set([500, 501, 502]) });
      const byId = new Map(parts.map((p, i) => [p.messageId, { bytes: fs.readFileSync(partPaths[i]), missing: false }]));
      const makeClient = (override = {}) => ({
        getMessages: async (_peer, { ids }) => ids.map((id) => {
          const state = override[id] || byId.get(id);
          return state ? { id, className: 'Message' } : { id, className: 'MessageEmpty' };
        }),
        downloadMedia: async (msg, { outputFile, progressCallback }) => {
          const entry = (override[msg.id] && override[msg.id].bytes) || byId.get(msg.id).bytes;
          if (progressCallback) progressCallback(BigInt(entry.length / 2), BigInt(entry.length));
          await outputFile.write(entry);
          outputFile.close();
          if (progressCallback) progressCallback(BigInt(entry.length), BigInt(entry.length));
        },
      });
      const svc = Object.create(TelegramService.prototype);
      const client = makeClient();
      svc._getMessage = async (id) => (byId.has(id) ? { id, className: 'Message' } : null);
      const outPath = path.join(dir, 'restored', 'source.bin');
      const progress = [];
      const result = await svc._downloadMultipart({ client, item, destPath: outPath, onProgress: (p) => progress.push(p) });
      assert.equal(result, outPath);
      assert.ok(fs.readFileSync(outPath).equals(original));
      assert.equal(progress[progress.length - 1], 1);
      assert.ok(progress.some((p) => p > 0 && p < 1), 'intermediate progress is reported');
      assert.equal(fs.readdirSync(path.dirname(outPath)).filter((n) => n.startsWith('.tgcloud-download-')).length, 0);

      // Missing message: no broken output, existing destination untouched.
      const existing = path.join(dir, 'existing.bin');
      await fsp.writeFile(existing, 'KEEP ME');
      const missingSvc = Object.create(TelegramService.prototype);
      missingSvc._getMessage = async (id) => (id === 501 ? null : { id, className: 'Message' });
      await assert.rejects(() => missingSvc._downloadMultipart({ client, item, destPath: existing }), /Part 2 of 3 is missing/);
      assert.equal(fs.readFileSync(existing, 'utf8'), 'KEEP ME');

      // Corrupted bytes: checksum mismatch aborts before touching the destination.
      const corruptClient = makeClient({ 501: { bytes: Buffer.from(byId.get(501).bytes) .fill(0) } });
      await assert.rejects(() => svc._downloadMultipart({ client: corruptClient, item, destPath: existing }), /integrity check/);
      assert.equal(fs.readFileSync(existing, 'utf8'), 'KEEP ME');

      // Flagged missing part is rejected before any download starts.
      const flagged = { ...item, parts: item.parts.map((p, i) => (i === 1 ? { ...p, missing: true } : p)), complete: false };
      await assert.rejects(() => svc._downloadMultipart({ client, item: flagged, destPath: existing }), /Part 2 of 3 is missing/);
      assert.equal(fs.readFileSync(existing, 'utf8'), 'KEEP ME');
    } finally {
      await fsp.rm(dir, { recursive: true, force: true });
    }
  });

  await test('TelegramService single-file download is atomic and waits for the output stream', async () => {
    const { TelegramService } = require(path.join(__dirname, '..', 'src', 'main', 'telegram-service.js'));
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-dl-single-'));
    try {
      const existing = path.join(dir, 'existing.bin');
      await fsp.writeFile(existing, 'KEEP ME');
      const makeSvc = (downloadMedia) => {
        const svc = Object.create(TelegramService.prototype);
        svc._client = {
          getMessages: async () => [{ id: 42, className: 'Message' }],
          downloadMedia,
        };
        return svc;
      };
      const failing = makeSvc(async (_msg, { outputFile }) => {
        await outputFile.write(Buffer.from('partial'));
        outputFile.close();
        throw new Error('network lost');
      });
      await assert.rejects(() => failing.downloadFile({ id: 42, item: { id: 42, mediaType: 'document' }, destPath: existing }), /network lost/);
      assert.equal(await fsp.readFile(existing, 'utf8'), 'KEEP ME');
      assert.equal(fs.readdirSync(dir).filter((n) => n.startsWith('.tgcloud-download-')).length, 0);

      const chunks = [Buffer.alloc(300000, 7), Buffer.alloc(180000, 9)];
      const expected = Buffer.concat(chunks);
      const successful = makeSvc(async (_msg, { outputFile }) => {
        for (const chunk of chunks) outputFile.write(chunk);
        outputFile.close();
      });
      await successful.downloadFile({ id: 42, item: { id: 42, mediaType: 'document' }, destPath: existing });
      assert.ok((await fsp.readFile(existing)).equals(expected));
      assert.equal(fs.readdirSync(dir).filter((n) => n.startsWith('.tgcloud-download-')).length, 0);
    } finally {
      await fsp.rm(dir, { recursive: true, force: true });
    }
  });

  await test('TelegramService sync hides parts and manifests, verifies part messages and isolates unreadable manifests', async () => {
    const { Api } = require('telegram');
    const { TelegramService } = require(path.join(__dirname, '..', 'src', 'main', 'telegram-service.js'));
    const docMsg = (id, fileName, size, caption, mime = 'application/octet-stream') => {
      const doc = new Api.Document({
        id: BigInt(id), accessHash: BigInt(1), fileReference: Buffer.from('x'), date: 1,
        mimeType: mime, size: BigInt(size), dcId: 1,
        attributes: [new Api.DocumentAttributeFilename({ fileName })],
      });
      return { id, date: 1700000000, message: caption || '', media: new Api.MessageMediaDocument({ document: doc }) };
    };
    const groupId = 'abcdef0123456789abcdef01';
    const sha = 'a'.repeat(64);
    const manifest = mp.buildManifest({
      groupId, name: 'big.bin', size: 150, createdAt: 1700000000,
      parts: [
        { index: 0, messageId: 10, fileName: mp.partFileName('big.bin', 0, 2), size: 100, sha256: sha },
        { index: 1, messageId: 11, fileName: mp.partFileName('big.bin', 1, 2), size: 50, sha256: sha },
      ],
    });
    const manifestBytes = Buffer.from(JSON.stringify(manifest));
    const manifestName = mp.manifestFileName(groupId);
    const completeMessages = [
      docMsg(10, mp.partFileName('big.bin', 0, 2), 100, mp.partCaption(0, 2)),
      docMsg(11, mp.partFileName('big.bin', 1, 2), 50, mp.partCaption(1, 2)),
      docMsg(12, manifestName, manifestBytes.length, 'Snapshot\n\n#backup', 'application/json'),
      docMsg(13, 'notes.txt', 5, 'Notes'),
      docMsg(14, 'orphan.bin.part001of002.tgpart', 9, mp.partCaption(0, 2)),
      docMsg(15, '.tgcloud-manifest-12345678.json', 4, 'not a manifest', 'application/json'),
      docMsg(16, '.tgcloud-manifest-87654321.json', 42, 'unreadable manifest', 'application/json'),
    ];
    const makeClient = (messages) => ({
      iterMessages: async function* () { for (const m of messages) yield m; },
      downloadMedia: async (msg) => {
        if (msg.id === 12) return manifestBytes;
        if (msg.id === 16) throw new Error('expired file reference');
        return Buffer.from('{}');
      },
    });
    const svc = new TelegramService();
    svc._client = makeClient(completeMessages);
    const items = await svc.sync();
    const logical = items.find((i) => i.id === 12);
    assert.ok(logical);
    assert.equal(logical.mediaType, 'multipart');
    assert.equal(logical.fileName, 'big.bin');
    assert.equal(logical.complete, true);
    assert.equal(logical.tags[0], 'backup');
    assert.ok(items.some((i) => i.id === 13));
    assert.ok(items.some((i) => i.id === 15));
    assert.ok(items.some((i) => i.id === 16));
    assert.equal(items.some((i) => [10, 11, 14].includes(i.id)), false);
    assert.equal(items.length, 4);

    const missingMessages = completeMessages.filter((m) => m.id !== 11);
    const missing = (await svc.sync.call(Object.assign(Object.create(TelegramService.prototype), { _client: makeClient(missingMessages) }))).find((i) => i.id === 12);
    assert.equal(missing.complete, false);
    assert.equal(missing.parts[1].missing, true);

    const tamperedMessages = completeMessages.map((m) => (m.id === 11 ? { ...m, message: 'edited caption' } : m));
    const tampered = (await svc.sync.call(Object.assign(Object.create(TelegramService.prototype), { _client: makeClient(tamperedMessages) }))).find((i) => i.id === 12);
    assert.equal(tampered.complete, false);
    assert.equal(tampered.parts[1].missing, true);
  });

  await test('DemoService rejects corrupt or missing parts without touching the destination, then assembles the original', async () => {
    const { DemoService } = require(path.join(__dirname, '..', 'src', 'main', 'demo-service.js'));
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tgcloud-demo-mp-'));
    try {
      const original = Buffer.alloc(250);
      for (let i = 0; i < original.length; i++) original[i] = (i * 17 + 3) % 256;
      const source = path.join(dir, 'source.bin');
      await fsp.writeFile(source, original);
      const dataDir = path.join(dir, 'profile');
      const svc = new DemoService({ dataDir, startLoggedIn: true, multipartThreshold: 100, partSize: 60 });
      const item = await svc.sendFile({
        filePath: source, fileName: 'snapshot.bin', mode: 'file',
        tags: ['backup'], description: 'Nightly snapshot',
      });
      assert.equal(item.mediaType, 'multipart');
      assert.equal(item.partCount, 5);
      assert.equal(item.complete, true);
      assert.deepEqual(item.tags, ['backup']);
      assert.equal((await svc.sync()).filter((i) => i.id === item.id).length, 1);

      const existing = path.join(dir, 'out.bin');
      await fsp.writeFile(existing, 'KEEP ME');
      const partPath = (index) => path.join(dataDir, 'demo-store', `${item.parts[index].messageId}.tgpart`);
      await fsp.writeFile(partPath(2), Buffer.alloc(60, 0));
      await assert.rejects(() => svc.downloadFile({ id: item.id, destPath: existing }), /integrity check/);
      assert.equal(await fsp.readFile(existing, 'utf8'), 'KEEP ME');
      assert.equal(fs.readdirSync(dir).filter((n) => n.includes('.tgcloud-')).length, 0);

      await fsp.unlink(partPath(2));
      await assert.rejects(() => svc.downloadFile({ id: item.id, destPath: existing }), /Part 3 of 5 is missing/);
      assert.equal(await fsp.readFile(existing, 'utf8'), 'KEEP ME');
      assert.equal(fs.readdirSync(dir).filter((n) => n.includes('.tgcloud-')).length, 0);

      await fsp.writeFile(partPath(2), original.subarray(120, 180));
      await svc.downloadFile({ id: item.id, destPath: existing });
      assert.ok((await fsp.readFile(existing)).equals(original));
      assert.equal(fs.readdirSync(dir).filter((n) => n.includes('.tgcloud-')).length, 0);
    } finally {
      await fsp.rm(dir, { recursive: true, force: true });
    }
  });

  console.log(`\n${passed} multipart checks passed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
