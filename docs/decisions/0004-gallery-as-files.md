# 0004 — The gallery is a folder of files

Date: 2026-11-19

## Decision

In the app, every saved card is a real file written by the native side: `<name>.cardconjurer` (the card, importable as is) and `<name>.jpg` (its image). Writes go through a temporary file flushed to disk, then a rename.

- Desktop: `Documents/Card Studio` by default.
- Android: the app storage by default, plus an automatic copy of every card in `Documents/Card Studio`, which stays when the app is uninstalled.
- *Change folder* picks any folder (Storage Access Framework on Android); the cards are copied there first.
- Editing a saved card and saving it under the same name overwrites its files.

The browser version keeps IndexedDB.

## Options rejected

- **IndexedDB in the webview**: lost recent cards when the app was closed on Android ([incident](../history/GALLERY-LOSS-RCA.md)).
- **One backup file holding every card**: rewritten in full at each save (tens of megabytes with illustrations), and one damaged file loses everything.
- **App storage only**: lost on uninstall, cannot be copied to another device.
- **`Documents/Card Studio` only**: since Android 11 the app cannot read its own old files there after a reinstall without picking the folder again.
- **SQLite**: heavier, and a card cannot be copied to another device on its own.
- **Cloud sync**: needs an account and the network.
