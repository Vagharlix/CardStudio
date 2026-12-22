# End-to-end tests

Playwright drives the app as it ships: `web/` served by `scripts/serve.mjs`, in Chromium. They keep only what the Rust unit tests and the lint cannot see: the app, the imported engine and the native side working together.

```bash
npm run test:e2e
```

The first run needs the browser of the Playwright version in the lockfile:

```bash
npx playwright install --with-deps chromium
```

With a Chromium already installed, give its path instead: `CHROMIUM_PATH=/path/to/chrome npm run test:e2e`.

## The native stand-in

`native.mjs` replaces `window.__TAURI__` with a stand-in for the commands of `src-tauri/src/lib.rs` and `library.rs` (`library_*`, `state_*`, `save_file`). Its folders, state and saved files live in the test process, so they survive a restart of the app (a new browser context, with empty webview storage) and the tests read the files the app wrote. A test opened with `launch({ app: false })` runs the app as in a browser, without native commands.

Every test fails on a page error.

## What each suite proves

| Suite | What it proves |
| --- | --- |
| `gallery.spec.mjs` | A saved card is still there after a restart with the webview storage cleared ([incident](../../docs/history/GALLERY-LOSS-RCA.md)). Editing a saved card and saving it under the same name overwrites its two files, without a duplicate. Cards of an earlier version (IndexedDB) move into files once, and a deleted one does not come back. Deleting removes the card file and its image. *Change folder* copies the cards to the new folder and shows the cards already there. *Import File* takes several files at once, shows them right away, and keeps going when one card cannot be written. |
| `files.spec.mjs` | The card image and *Export All* reach the native side intact: as bytes on the desktop, as base64 on Android ([incident](../../docs/history/ANDROID-SAVE-RCA.md)). |
| `editor.spec.mjs` | A frame pack loads, its frame goes on the card and the card renders; the default pack keeps its site frames on a slow start. |
| `untrusted.spec.mjs` | A card file received from someone else runs nothing in the app: no script from elsewhere, no HTML in its names or in the notifications. A saved Saga still opens with the script of its frame. A watermark from another site is only an image, and a set code gives the symbol shipped with the app. |
| `phone.spec.mjs` | Every button of a dialog stays inside the screen, at phone and desktop widths. |

## Writing a test

- Target `id`s, `data-*` attributes (`data-action`, `data-card`, `data-tab`, `data-view`, `data-field`) and ARIA roles, never interface text.
- Add a new or changed scenario before its implementation, with a fixed name and its planned assertions.
- Wait for what the app does (`expect.poll` on the stand-in's files, `toBeVisible`, `toBeFocused`), never for a fixed time.
