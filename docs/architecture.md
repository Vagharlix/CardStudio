# Architecture

Card Studio is a card editor that runs entirely offline. The same web app runs in the Tauri shell on Linux, Windows, macOS and Android (system webview: WebKitGTK, WebView2, WKWebView, Android System WebView), and in a plain browser for development.

## Code map

```
web/                     the app, served as is (no build step)
  index.html             editor, gallery and print views; loads the scripts in order
  css/                   app.css (layout, themes, phone layout), card-fonts.css (generated), ui-fonts.css
  js/app/                the app's own code
    assets.js            loaded first: .png → .webp, local copies of remote images
    storage.js           gallery store: files (app) or IndexedDB (browser)
    platform.js          saving files, links, version in the footer
    ui.js                start-up (init); the interface itself is in ES modules:
    ui/                  dom (helpers), dialog, views, render, drag, text, sliders, site-frames,
                         watermarks, card (load, autosave, card back), gallery (and presets), phone
    print.js             Print PDF (small PDF writer, cards at 63×88 mm)
    generated.js         offline set codes and keyrune names (scripts/build-data.mjs)
    custom-frames.js     the site's custom frames per pack (scripts/import-site-custom-frames.mjs)
  js/creator-23.js       card rendering engine (imported)
  js/main-1.js, frameSearch.js, qrious.min.js   engine helpers (imported)
  js/frames/             group, pack, version and mana symbol scripts (imported)
  img/, fonts/           frame images (WebP), symbols, watermarks, card fonts (imported)
src-tauri/
  src/lib.rs             Tauri builder, save_file, open_url
  src/library.rs         gallery files, chosen folder, settings, Android copy
  gen/android/           Android project (versioned: LibraryPlugin.kt, launcher icons, signing)
  icons/                 desktop icons (npx tauri icon)
scripts/                 import and generation scripts
.github/                 workflows, issue and pull request templates, issue bot, Dependabot
eslint.config.mjs        ESLint: our code, with the engine globals it relies on declared
rust-toolchain.toml, .node-version, package.json (packageManager)   pinned tool versions
```

## How the app starts

`index.html` loads `assets.js` synchronously, then, deferred and in this order: `main-1.js`, `creator-23.js`, `frameSearch.js`, `generated.js`, `custom-frames.js`, `storage.js`, `platform.js`, `ui.js`, `print.js`. `ui.js` is the only ES module entry: it imports the modules of `ui/`, which put on `window` what the HTML and the engine call. The other files stay classic scripts, because the engine works through globals. `ui.js` ends with `init()`: it migrates old localStorage cards, lists the gallery, waits for the default frame pack, restores the card being edited (autosave), then marks `<html class="ready">`.

## Engine hooks

The engine works through global functions. The app changes its behavior by replacing some of them after it loads, never by editing the imported scripts (except the patches listed under [known pitfalls](#known-pitfalls)).

| File | Engine globals replaced | Why |
| --- | --- | --- |
| `assets.js` | `HTMLImageElement.prototype.src` (getter and setter), `setAttribute('src')` | serve `.webp` while every path stays `.png`; read back the address that was asked for |
| `storage.js` | `saveCard`, `loadCard`, `loadAvailableCards`, `deleteCard`, `deleteSavedCards`, `downloadSavedCards`, `uploadSavedCards` | the gallery lives in files (app) or IndexedDB (browser), not in localStorage |
| `platform.js` | `HTMLAnchorElement.prototype.click` for `download` links, `notify`, `setSymbol.onerror` | every download goes through `saveBlob` (native save in the app); notifications show text, never HTML |
| `ui/render.js` | `drawCard`, `drawTextBuffer`, `loadScript`, `bottomInfoEdited`, `loadBottomInfo`, `toggleCardBackgroundColor`, `downloadCard` | one redraw per frame, script loading tracked, legal lines, export with the rotation |
| `ui/text.js` | `loadTextOptions` | remembers where the frame placed each text, for *Reset position* |
| `ui/site-frames.js` | `loadFramePack` | site custom frames appended to packs |
| `ui/watermarks.js` | `getSetSymbolWatermark` | only the app's own SVG files are inserted in the page to be cropped; another address is loaded as an image |
| `ui/phone.js` | `toggleCreatorTabs` | drag target and scrolling follow the open tab |

## Gallery and settings

- **App**: `storage.js` (`FileStore`) calls the native commands of `library.rs`: `library_info`, `library_pick`, `library_use`, `library_list`, `library_read`, `library_write`, `library_delete`, `library_backup_sync`, `state_get`, `state_set`.
- A card is `<name>.cardconjurer` (`{key, category, updated, thumb, data}`) plus `<name>.jpg`. An index of the folder (`state` key `library-index`) avoids reading every file at start-up.
- Default folder: `Documents/Card Studio` on desktop; on Android the app storage, plus an automatic copy in `Documents/Card Studio`.
- *Change folder*: desktop folder dialog; on Android the system folder picker through `LibraryPlugin.kt` (Storage Access Framework, persisted permission). Cards are copied to the new folder before it is used.
- Settings (the card being edited, the index, the migration flag) are files in the app data folder (`state/<key>.json`).
- **Browser**: `IdbStore`, IndexedDB.
- Cards saved in IndexedDB by versions before 1.4.0 are moved to files once (`idb-migrated`).

## Saving files

`saveBlob(name, blob)` in `platform.js`: in the app it calls `save_file` with the bytes as the request body on desktop (native save dialog), and as base64 in JSON on Android (written to `Download/Card Studio`). In a browser it is a regular download.

## CI and publishing

`.github/workflows/checks.yml` (*Checks*) runs on every pull request and push to `dev`: ESLint, the end-to-end tests (`tests/e2e/`: Playwright in Chromium, with a stand-in for the native commands), `cargo fmt --check`, clippy on desktop and Android (warnings are errors), and the Rust unit tests. SonarQube Cloud analyses each pull request.

`.github/workflows/issue-template.yml` closes a new issue whose template sections are missing or empty (except the owner's and collaborators'), and tests that script on the pull requests that change it. Dependabot proposes monthly updates of the actions, npm and cargo dependencies into `dev`, grouped per ecosystem; Tauri is updated by hand.

`.github/workflows/build.yml` (*Build apps*; the file keeps this name because the README's build badge points to it) builds the apps and publishes the releases. It runs when a push to `dev` adds or changes release notes `docs/releases/X.Y.Z.md` (the version of `src-tauri/tauri.conf.json`, nothing if its tag already exists), on a pushed `v*` tag, from the Actions tab (tick the systems, give a tag or build only), and on the pull requests that change it (build only).

- **plan**: picks the tag, the version, the systems (all, or the ticked ones from the Actions tab) and whether to publish; a release without its notes file stops here.
- **desktop**: Linux (ubuntu-22.04: `.AppImage`, `.deb`, `.rpm`), Windows (`.exe`, `.msi`; `.exe` only for a pre-release, which WiX refuses), macOS Apple Silicon (`.dmg`), `tauri build` with the version of the tag (the CLI installed by `npm ci --ignore-scripts`, not `npx`).
- **android**: arm64 APK named `Card-Studio-main-arm64.apk` (the README's direct link), signed with the key from the `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` secrets (alias `card-studio`). Without them a release stops, and a build-only run uses a throw-away key that cannot update an installed app.
- **release**: once every build succeeded, it publishes every file in one GitHub release, whose text is the release notes followed by `.github/release-install.md`; a tag with a hyphen (`v1.5.0-beta.1`) is a pre-release.
- **main**: after a release published from `dev` (not a pre-release), fast-forwards `main` to the released commit, so that the default branch holds the last release ([decision](decisions/0012-main-is-the-last-release.md)).

Only `release` and `main` have write access.

Every action is pinned on a commit SHA.

The frame images are embedded in the native binary, so each extra architecture would add the whole image set to the package (see [decision 0005](decisions/0005-arm64-only-builds.md)).

## Known pitfalls

- **Invisible rules text on Linux and macOS**: `mplantin.ttf` ships TrueType hinting that WebKit renders as empty glyphs. `scripts/fix-fonts.py` strips it; run it after every font import.
- **Engine patches live in two places**: a fix inside `creator-23.js` must also be replayed by `scripts/import-engine.mjs` (missing `bottomInfo.midLeft` on some frames, copyright line moved under frames named `… PT`, complementary frames given by name), or a re-import brings the bug back.
- **Paths stay `.png`**: packs, saved cards and some version scripts compare `img.src` with their own `.png` paths. `assets.js` makes `src` read back the requested address; without it, some scripts reload their image forever.
- **No binary IPC on Android**: the Android webview cannot send a request body to Rust. Files go as base64 in JSON ([incident](history/ANDROID-SAVE-RCA.md)).
- **Webview storage is not durable on Android**: IndexedDB writes were lost when the app was closed ([incident](history/GALLERY-LOSS-RCA.md)). Anything that must survive goes through the native file commands.
- **A card file is untrusted**: it may come from someone else, and the page can call the native commands. The engine loads the scripts a card names (`onload`, `manaSymbols`) and shows its names as HTML, so `loadCardFromObject` first keeps only the scripts of `/js/frames/` and removes `<` from the names (`disarm` in `ui/card.js`). A new use of card data goes through `textContent` or `escapeHtml`.
- **New module in `web/js/app/ui/`**: add its `modulepreload` line in `web/index.html`. Without it the browser finds the module only after reading `ui.js`, and start-up slows down (measured: about 300 ms for the twelve modules).
- **`gen/android` is hand-maintained**: `tauri android init` would overwrite `LibraryPlugin.kt`, the launcher icons and the signing setup.
- **Android-only Rust code** is not compiled by a desktop `cargo check`; check it with `--target aarch64-linux-android`.
- **Large packages**: about 450 MB of frame images are embedded, so packages weigh 440 to 520 MB. Android may report a failed install while the update did install; the version in the footer tells which one runs.
