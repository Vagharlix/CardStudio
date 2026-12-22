# 0010 — No installable web version

Date: 2026-12-22

## Decision

The browser-only mode (service worker `web/sw.js`, `web/manifest.webmanifest` and its two PNG icons) is removed. It let a hosted copy of the app be installed from a browser and reopened offline, mainly for the iPhone; no copy is hosted, and the Windows, macOS, Linux and Android apps never used it.

The app still opens in a browser (`npm run serve`, the end-to-end tests), without installation or offline cache.

## Options rejected

- **Keep it**: a cache name to bump at every release, and a cache that can serve old code, for a version nobody can open.
- **Host the app for the iPhone**: about 500 MB of images to serve, and the gallery would depend on browser storage, which the browser may evict (see [decision 0004](0004-gallery-as-files.md)).
