# 0005 — Android arm64 and macOS Apple Silicon only

Date: 2026-11-11

## Decision

The Android APK is built for arm64 only, and the macOS app for Apple Silicon only. The images are embedded in the native binary, so each extra architecture would add the whole image set to the package.

## Options rejected

- **Universal APK** (arm64, armv7, x86, x86_64): several times larger, for phones older than about 2017.
- **Universal or Intel macOS app**: doubles the macOS package for machines no longer sold.
- **iPhone and iPad**: need a Mac and a paid Apple developer account to build and install.
