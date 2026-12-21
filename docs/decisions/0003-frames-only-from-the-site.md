# 0003 — Frames come only from mtgcardbuilder.com

Date: 2026-11-16

## Decision

Frame packs, frame images, fonts and the site's custom frames are copied from mtgcardbuilder.com with `scripts/import-site-frames.mjs` and `scripts/import-site-custom-frames.mjs`, and nothing else is added: the app offers exactly the site's options (382 packs). Custom frames are appended at the end of their pack, as on the site, with the pack's masks.

## Options rejected

- **Generated colour variants** (frames recoloured from existing ones for the packs the site does not cover): removed in 1.2.0, they were not the site's.
- **Keeping the older frame set of the engine's source**: 123 packs fewer than the site, and 69 out of date.
