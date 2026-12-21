# 0002 — Every image ships inside the app, as WebP

Date: 2026-11-11, confirmed 2026-11-18

## Decision

Frame images, symbols, watermarks and fonts are committed in `web/` and embedded in every package, so the app works offline from the first launch. Images are WebP (quality 90; thumbnails 82), converted from the original PNG files (the first import went from 1.9 GB to 253 MB; about 450 MB today with every pack of the site); the engine and saved cards keep their `.png` paths.

On 2026-11-18 the owner chose to keep this as is after a measured study of smaller packages (APK 485 MB).

## Options rejected

- **Original PNG files**: four times larger.
- **WebP quality 80**: about 310 MB APK, visible loss on textures.
- **AVIF for Android only**: about 200 MB APK at the same visual quality, but slower to decode, not readable by WebKitGTK on Linux, and a 3-hour conversion to keep in sync.
- **Download frames on first use**: about 50 MB APK, but a pack never opened before would be missing offline.
