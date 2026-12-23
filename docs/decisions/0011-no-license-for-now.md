# 0011 — No license for now

Date: 2026-12-22

## Decision

The repository has no license file for the moment. The code can be read and forked on GitHub, but nobody is given the right to reuse it.

A license chosen later would only cover the app's own code (`web/js/app/`, `src-tauri/`, `scripts/`, `tests/`). It could not cover the imported engine, for which no license was found, the card images and fonts, which belong to Wizards of the Coast or their authors, nor QRious and the Keyrune set symbols, which are under GPL-3.0.

## Options rejected for now

- **GPL-3.0**: matches QRious and Keyrune and prevents closed copies.
- **MIT**: simpler and allows closed copies; the packaged app would still have to follow the GPL for these two components.
- **Apache-2.0**: like MIT with a patent clause, of little use here.
- **Non-commercial license**: not open source, and incompatible with the GPL components.
