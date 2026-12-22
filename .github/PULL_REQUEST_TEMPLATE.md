## Problem and change
<!-- The problem, then the resulting behavior. Link the related issue if there is one. -->

## Benefit
<!-- How this helps when making cards (frames, text, art, gallery, printing…), with a concrete example. For a fix or documentation: how it improves the current workflow. -->

## Scope and trade-offs
<!-- Why this is the smallest useful change. Any new setting, dependency or maintenance, and why the benefit justifies it. What is left out on purpose. When several pull requests belong together: the merge order. -->

## Validation
<!-- Each check that ran and its exact outcome; relevant checks that did not run, and why. Never tick a check that did not run. -->
- [ ] Root: `npm run lint`
- [ ] `src-tauri/`: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test --lib`
- [ ] Android-only Rust code: `cargo clippy --lib --target aarch64-linux-android -- -D warnings`; Kotlin or Android resources: Android build of the branch
- [ ] Root: `npm run test:e2e`
- [ ] Web app: changed flow exercised through `npm run serve` in Chromium, desktop and phone widths
- [ ] Frames or engine: affected packs loaded, frames added, text typed, rendered, no page error
- [ ] Screenshots of visible changes (light and dark themes, desktop and phone width when both change)
- [ ] Before and after measurements for changes that may affect speed or package size
- [ ] Simplification pass over the whole diff, `git diff --check`, `/code-review`

## Checklist
- [ ] I have read [CONTRIBUTING.md](https://github.com/Vagharlix/CardStudio/blob/dev/CONTRIBUTING.md) and the documentation of the area changed.
- [ ] I understand the owner may decline a change that does not fit the app, however well it is made.
- [ ] Accessibility (colour, contrast, focus, keyboard, screen reader, motion, font size, themes): labelled `accessibility`, with screenshots of both themes
- [ ] User-visible change: line added to `docs/releases/unreleased.md`
