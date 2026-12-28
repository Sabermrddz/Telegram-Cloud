# Telegram Cloud

Turn your **Telegram Saved Messages** into a private, searchable personal cloud drive — packaged as a native Windows desktop app (Electron).

Upload files straight into your own Telegram account, tag and describe them, filter them by type or hashtag, preview images, and download originals again whenever you need them. There is no Telegram Cloud server and no third-party storage: your files live in your Saved Messages, and the app is only the client.

![Library view](artifacts/01-library-list.png)

## Features

- **Telegram account login** with phone number, login code and two-step (cloud) password support.
- **Real cloud storage in Saved Messages** — uploads are sent as messages to yourself using Telegram's MTProto API (via GramJS).
- **Photo quality choice** when an upload contains JPG or PNG photos:
  - **Compressed** — sent as a Telegram photo; Telegram re-encodes it and may lower its resolution (JPG/PNG under 10 MB).
  - **As file (Original)** — sent with `forceFile`, keeping every byte, the original filename and extension.
  - Other file types are always uploaded as original files. "Remember my choice" saves the default for the next upload.
- **Large files (over Telegram's 2 GB per-file limit)** — automatically split into 1900 MiB Telegram documents plus a JSON manifest, shown as one library item with a `Multi-part · N parts` badge, and verified and reassembled into the original single file on download.
- **Tags + description** on every upload. Tags are written into the Telegram caption as hashtags (so they are visible and searchable inside any Telegram app too) and mirrored into a local index for instant filtering.
- **Smart categories** based on file extension / MIME / Telegram media class: All files, Images, Videos, Audio, Documents, Archives, Other.
- **Search** across filenames, descriptions, tags and captions.
- **Sort** by newest, oldest, name or size. **List and grid** layouts.
- **Preview** images, videos and audio inline (fetched from Telegram and cached locally), with a document card for other types.
- **Download** original files to any folder, with live progress and a "Show in folder" shortcut. Files are written to a temporary file first, so an existing destination is replaced only after the download completes.
- **Edit details** (description + tags) on any file — updates the caption of the original Telegram message.
- **Delete** removes the file from Saved Messages on every Telegram device (with confirmation).
- **Sync** on startup and on demand; cached library shows instantly while syncing.
- **Drag & drop** files onto the window to start an upload.
- **Transfer tray** with per-file progress, speed, retry on failure, queued uploads and clear-finished.
- **Encrypted session** — API hash and session string are encrypted at rest with Electron's `safeStorage` (Windows DPAPI).

## Screenshots

Screenshots from the automated end-to-end run are in [`artifacts/`](artifacts):

| | |
|---|---|
| ![Login](artifacts/00-login.png) Login | ![Upload sheet](artifacts/05-upload-filled.png) Upload sheet |
| ![Images filter](artifacts/02-filter-images.png) Images filter | ![Grid view](artifacts/03-images-grid.png) Grid view |
| ![Preview](artifacts/08-preview-image.png) Preview | ![Transfers](artifacts/10-download-tray.png) Transfer tray |

## Run it

Requirements: Windows 10/11 x64 and Node.js 20+ (developed with Node 26, Electron 45).

```powershell
# from the project folder
npm install
npm start          # the real app — sign in with your Telegram account
npm run demo       # explore the full UI with a local sample library (no Telegram login needed)
```

The Windows installer is built locally and is not hosted in this repository. Run `npm run dist` to produce `dist/Telegram-Cloud-Setup-<version>.exe` and an unpacked build at `dist/win-unpacked/Telegram Cloud.exe`. The installer is not code-signed, so Windows SmartScreen may show a warning — choose "More info → Run anyway".

## First-time login

1. Go to <https://my.telegram.org> and sign in with your phone number.
2. Open **API development tools**, create an app (any name / platform), and copy its **API ID** and **API hash**.
3. In Telegram Cloud enter the API ID, API hash and your phone number **with country code** (e.g. `+213 555 123 456`).
4. Telegram sends a login code to your Telegram app (or by SMS if you have no other session). Enter it.
5. If two-step verification is enabled on your account, enter your Telegram **cloud password**.

The API hash and the resulting session are stored only on this computer, encrypted with Windows DPAPI. Your password is only sent to Telegram to unlock the session and is never stored.

> Telegram Cloud is an independent client built on the open-source [GramJS](https://gramjs.org) MTProto library. It is not affiliated with Telegram. Use it with your own account at your own discretion.

## Using the app

- **Upload** — click **Upload** (or drag files onto the window). In the upload sheet add tags (press Enter or comma after each), an optional description, and choose **Compressed** or **As file** for eligible photos. Click **Upload N files**. Files upload one after another; the tray in the bottom-right shows progress and speed.
- **Find** — pick a category or a `#tag` in the sidebar, type in the search box (try `invoice`, `#work`, `pdf dashboard`), and sort using the dropdown. Click any tag chip to filter by it; click a sidebar tag again or **All files** to clear.
- **Preview** — click a file row or card. Images, video and audio load from Telegram; documents show a summary card. The preview lists description, tags, type, size and date.
- **Download** — hover a row and press the download icon (or **Download** in preview). Pick where to save; the tray tracks progress. Completed downloads offer **Show in folder**.
- **Edit** — the pencil icon (or **Edit details** in preview) opens description + tags. Saving edits the caption of the original Saved Messages message.
- **Delete** — the trash icon asks for confirmation; confirming removes the message from Saved Messages (this affects every Telegram client).
- **Sync** — the Sync button re-scans Saved Messages to pick up files added from other Telegram apps or to drop files deleted elsewhere. Syncing also runs automatically at startup.

### How tags work

Tags are normalized to lowercase letters/digits/underscores and written to the caption after the description, e.g.:

```
Quarterly marketing review — final version.

#work #reports
```

Telegram treats these as clickable hashtags, so they are searchable in official apps too. When reading messages, the app parses `#hashtags` back into tags. A tag must contain at least one letter (pure numbers like `#42` are not treated as tags). Captions are limited to 1024 characters; the builder trims the description if needed.

### Photo quality — exact behaviour

| File | Compressed chosen | As file chosen |
|---|---|---|
| `.jpg` / `.jpeg` / `.png` ≤ 10 MB | Sent as Telegram **photo** (`InputMediaUploadedPhoto`). Telegram may re-encode it and reduce resolution; the original filename is not preserved — the app names it `photo_<date>_<id>.jpg` in the index. | Uploaded as a **document** with `forceFile: true`. Original bytes, filename and extension preserved. |
| Other images (GIF, WebP, HEIC, SVG, BMP, TIFF, …) | Not offered; uploaded as original file. | Original file. |
| Videos, audio, documents, archives, everything else | Always uploaded as original file (no client-side transcoding/compression). | Original file. |

Telegram's own limits apply: 2 GB per file on free accounts, 4 GB with Telegram Premium.

### Large files (over 2 GB)

Files larger than 2,000,000,000 bytes are uploaded in parts so each Telegram document stays below Telegram's 2 GB per-file limit:

- The original is split into chunks of 1900 MiB. Each chunk is uploaded as a document named `<original>.part001of004.tgpart`, with a `Telegram Cloud part 1 of 4` caption.
- A small manifest (`.tgcloud-manifest-<id>.json`) is uploaded last. It records the original filename, size, MIME type, tags/description, and the Telegram message ID, size and SHA-256 of every part.
- The library shows **one logical file** with a `Multi-part · N parts` badge, not the individual parts. Parts and manifests are hidden during sync. If a part is missing in Telegram, the item shows `Incomplete` and download is refused.
- Download verifies each part's size and SHA-256, streams the parts into a temporary assembled file in the chosen folder, checks the total size, then renames it to the original filename. On any failure the existing destination is untouched and the temporary files are removed. The destination drive needs free space for roughly the original's size, in addition to any existing file being replaced.
- Deleting a multi-part item removes all its parts and manifest. Editing details updates the manifest caption. Preview shows a summary card instead of streaming.
- In Telegram itself the parts are ordinary documents. Do not delete or rename them there; manage multi-part files from Telegram Cloud.

Single-file uploads, downloads, previews and captions are unchanged for files up to the 2,000,000,000-byte threshold.

## Where your data lives

| Path | Contents |
|---|---|
| `%APPDATA%\Telegram Cloud\auth.json` | API ID, API hash, phone number and session string — encrypted with Windows DPAPI. |
| `%APPDATA%\Telegram Cloud\index.json` | Local metadata index (file names, sizes, dates, tags, descriptions) used for fast search and offline display. File contents are **not** stored here. |
| `%APPDATA%\Telegram Cloud\preview-cache\` | Files downloaded for inline previews. Safe to delete at any time. |

Demo mode uses a separate `%APPDATA%\Telegram Cloud Demo` folder (or the directory in `TGCLOUD_DATA_DIR`), so it never touches your real library.

Deleting a file in the app deletes the Saved Messages message. Deleting `index.json` only clears local metadata; the next sync rebuilds it from the captions in Telegram. Descriptions and tags live in Telegram captions, so they survive reinstalls; a description edited after upload is stored there too.

## Project structure

```
src/
  main/
    main.js              Electron main process, IPC handlers, window, sync orchestration
    telegram-service.js  GramJS/MTProto service: login, sync, upload, download, preview, edit, delete
    multipart.js         Multi-part naming, manifest, hashing, splitting and reassembly helpers
    demo-service.js      Local sample backend used by `npm run demo` and the E2E test
    store.js             Atomic JSON storage + encrypted auth storage
    meta.js              Extension/kind classification, tag + caption parsing, formatting helpers
  preload.js             contextBridge API exposed as window.cloud
  renderer/
    index.html           App shell
    styles.css           UI styling
    app.js               UI logic (login, library, upload sheet, tray, preview, edit, delete)
assets/demo/             Sample images for demo mode
build/icon.png           App icon
tests/meta.test.js       Unit tests for metadata/caption/error helpers
tests/multipart.test.js  Unit tests for multi-part planning, manifests, hashing and service orchestration
scripts/e2e.js           Playwright-driven Electron end-to-end test
scripts/e2e-multipart.js Multi-part upload/download end-to-end test against the demo backend
```

## Security notes

- `contextIsolation: true`, `nodeIntegration: false`, a strict CSP, and a narrow preload API. External links are restricted to `my.telegram.org` / `telegram.org`.
- API credentials and session are encrypted with the OS keystore via Electron `safeStorage`. If `safeStorage` is unavailable the app still functions but falls back to base64 storage in `auth.json`; on Windows DPAPI is available.
- The local index and preview cache are not encrypted. They contain metadata and preview copies of files. Use full-disk encryption (BitLocker) if that matters for your threat model.
- The app talks only to Telegram's API servers; there is no analytics, telemetry or other network service.

## Development

```powershell
npm test           # unit tests (14 metadata/caption checks + 12 multi-part/transfer checks)
npm run test:e2e   # launches Electron with the demo backend and drives the full UI (65 checks + 41 multi-part checks)
npm run test:e2e:multipart  # only the multi-part end-to-end test
npm run dist       # builds the Windows NSIS installer + win-unpacked into dist/
```

`npm run test:e2e` covers: login screen, category filters, sidebar tag filters, search, list/grid toggle, drag-sheet upload modal, tags via Enter, Compressed vs As-file handling, transfer tray completion, preview (document + decoded image), edit details, download bytes, delete confirmation, manual sync, sign-out and the full code + 2FA sign-in flow, all against the local demo backend. The multi-part E2E test uses a lowered threshold in demo mode: it uploads a 200 KB file as four parts, checks the upload hints and `Multi-part · 4 parts` badges in list and grid views, downloads and compares bytes with the original, verifies sync and relaunch persistence, and confirms that deleting removes every `.tgpart` part. Both tests drive real Electron windows through `playwright-core`; the main UI test also writes screenshots to `artifacts/`.

The real Telegram path was additionally probed with dummy credentials inside the packaged app: it connects to Telegram and surfaces `API ID or API hash is incorrect` in the login form.

## Known limitations

- **Real-account login was not exercised end-to-end here** because it needs your phone number, API credentials and login codes. The MTProto calls use GramJS 2.26's public API and the project's unit/E2E tests cover everything up to the network boundary; the first real login is the remaining verification step.
- No client-side video compression/transcoding; the compressed/original choice applies to Telegram's photo pipeline for JPG/PNG. Other files are always originals.
- Uploads are sequential (one file at a time) to keep progress reliable.
- No folder tree beyond categories + tags; tags are the organization layer.
- Inline previews download the whole file to a local cache first (no streaming video/audio preview yet).
- Multi-part uploads (files over 2,000,000,000 bytes) are tested against the demo backend with lowered thresholds and a simulated Telegram client in unit tests; a real-account transfer of an actual >2 GB file has not been exercised here. Parts upload sequentially, inline preview is not available for multi-part files, and each part counts against your Telegram storage.
- The Windows installer is unsigned.

## License

MIT
