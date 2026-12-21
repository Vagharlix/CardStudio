# 0001 — An offline Tauri app for desktop and Android

Date: 2026-11-11

## Decision

Card Studio is the card editor of mtgcardbuilder.com's Creator page, rebuilt as an app that works without Internet, on Linux (every distribution), Windows, macOS and Android. It is a Tauri 2 shell around the web app: the system webview renders it, Rust adds what a webview cannot do (saving files, the gallery folder).

No account, no AI features, no premium features. Personal use. The interface is in English, like the editor it reproduces.

## Options rejected

- **Electron**: ships its own Chromium, so a much larger and slower app.
- **A website or PWA only**: needs the network the first time, and the browser may evict its storage.
- **Native apps per platform**: one code base per system for the same editor.
