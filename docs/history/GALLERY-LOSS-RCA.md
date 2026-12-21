# Saved cards lost after closing the app on Android

Fixed in 1.4.0 (2026-11-19).

## Symptom

On Android, cards saved with *Save and Update Gallery* were shown in the gallery, then missing after the app was closed and opened again. No error was shown.

## Cause

The gallery lived in IndexedDB, inside the Android System WebView. A write reported as complete there is not guaranteed to be on disk: when Android closes the app, recent writes can be lost. The same storage is also wiped by a reinstall and cannot be copied to another device. Nothing in the app's code deleted the cards.

## Fix

- Every card became a file written by the native side (`src-tauri/src/library.rs`): a temporary file, flushed to disk, then renamed. A killed app leaves the previous version intact.
- On Android, an automatic copy in `Documents/Card Studio` survives an uninstall and can be copied to another device; *Change folder* picks any folder through the Storage Access Framework (`LibraryPlugin.kt`).
- Cards still present in IndexedDB are moved to files once, at the first launch of 1.4.0. Cards already lost before that could not be recovered.
- The card being edited (autosave) is also kept in a file.

## How it was checked

- Rust unit tests: atomic write, overwrite, no temporary file left, hidden files ignored, backup copy.
- A browser test with a stand-in for the native commands: migration from IndexedDB, restart with the webview storage wiped (every card still listed), editing a saved card and saving it under the same name, change of folder, delete, multi-file import, Export All, Print PDF, Android copy and its failure message.
- An Android build of the branch. The folder picker itself was not run on a device before the release.

## Lessons

- Webview storage is a cache on Android, not a place for user data.
- What the user must not lose is written by native code, with an explicit flush.
