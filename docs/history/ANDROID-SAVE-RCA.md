# Files could not be saved on Android

Fixed in 1.3.1 (2026-11-18).

## Symptom

On Android, *Download*, the gallery's *Image* and *Export All*, and *Print PDF* failed with "Could not save the file: expected a binary body".

## Cause

On desktop, the app sends the file's bytes to the `save_file` command as the raw request body. Tauri never uses that channel on Android, because the Android webview cannot read request bodies: it serialises the payload as JSON instead. `save_file` accepted only a raw body and refused the JSON one.

## Fix

- On Android, `platform.js` sends the file as base64 in JSON (`{ data }`), as Tauri recommends for that platform; desktop still sends raw bytes.
- `save_file` accepts raw bytes, base64 in JSON, or an array of byte values (`bytes_from_json`, with unit tests).

## Lessons

- Any native command that receives a file must accept the JSON form used on Android.
- An Android-only path needs an Android build or a test that simulates its payload before release.
