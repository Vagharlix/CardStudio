# AGENTS.md

These instructions apply to the entire repository.

Card Studio is an offline custom card editor for desktop (Linux, Windows, macOS) and Android: a Tauri 2 shell (Rust, `src-tauri/`) around a plain HTML/CSS/JavaScript app with no build step (`web/`), a third-party card rendering engine (`web/js/creator-23.js`) and its frame packs. The owner decides, reviews and merges.

## Working agreement

- Never edit `README.md` (the repository root README) unless the owner explicitly asks for that change. Leave it out of every other pull request, including documentation updates and releases; describe user-visible changes in the release notes or `docs/` instead.
- Deliver every repository change through a pull request from a dedicated `claude/*` branch, created from an up-to-date `origin/dev`, into `dev`. `main` is the default branch on GitHub but only holds the last published release: never start a branch from it or target it ([decision](docs/decisions/0012-main-is-the-last-release.md)). Never push directly to `dev` or `main`, never force-push, never rewrite their history. Do not stop at a local commit or branch: push it and open the pull request as a draft.
- Merge only when the owner explicitly says so ("fusionne"), and only once the merge gate below is met.
- Keep each pull request to one coherent outcome that can be understood, tested and reviewed on its own. When a piece of work needs several pull requests, each one says in which order to merge them.
- Commit frequently in small, coherent units with conventional messages (`feat`, `fix`, `chore`, `docs`, `ci`, `style`, `refactor`, `test`, `perf`). Prefer a failing focused test followed promptly by its implementation commit when test-first work is practical.
- Prefer the smallest straightforward change that satisfies the request and fits the existing architecture.
- Prefer established, maintained libraries for standard functionality over code written from scratch; check existing dependencies first and keep custom code focused on application-specific integration.
- Do not mix requested work with drive-by refactors, renames, formatting churn, dependency updates or unrelated cleanup.
- Deduplicate an invariant or algorithm when two places genuinely need the same behavior; do not introduce a framework for a one-off.
- Read `CONTRIBUTING.md` and [docs/architecture.md](docs/architecture.md), including its [known pitfalls](docs/architecture.md#known-pitfalls), before changing an unfamiliar area.
- Propose a large behavior or architecture change to the owner (message or issue) and wait for approval before writing it. Record the owner's decisions in `docs/decisions/`, dated, with the options rejected; do not reopen one without new evidence.
- Update the documentation a change affects in the same pull request: `docs/`, `CONTRIBUTING.md`, and `docs/releases/unreleased.md` for a user-visible change.
- Never commit secrets: the Android signing key and its password live only in the repository's GitHub secrets.
- Never write the owner's name or other personal details (email address, real names) anywhere: files, code comments, test data, commit messages, issues, pull requests, release notes. Say "the owner"; in tests use neutral placeholders (`Zoé`, `player@example.com`). Before pushing, check the diff and the pull request text, and never quote the name in a command or a report shown there.
- Never write a model identifier in commits, pull requests, code or documentation.
- Never present another project as the inspiration for a rule or a feature: describe what it brings.
- Languages: reply to the owner in French. The app's interface, the documentation, the templates and the release notes are in English. Code comments are in French; existing English comments are translated when the code around them changes, not in a separate churn.

## Scope, tests, and guards

- Implement the requested behavior rather than hypothetical adjacent requirements.
- Before building a feature request, check whether an existing feature already achieves it (frame layers and masks, sliders, the gallery's categories and presets, Export All / Import File, Print PDF). If it can, do not build it; answer with how to do it instead.
- Do not add speculative abstractions, fallbacks, compatibility layers, validation, resource limits or safety guards. A new guard addresses an explicit requirement, a reproducible failure or a documented invariant, and its reason is clear in the pull request.
- `.cardconjurer` files and gallery folders are user-selected inputs: do not invent limits on file size or card counts, and keep the format readable by the engine's own import.
- Do not add broad test coverage by default. Add a focused regression test when behavior changes or a bug needs to stay fixed; do not duplicate coverage already provided by a suitable suite. End-to-end tests only keep what unit tests cannot see.
- End-to-end tests target `id`s, `data-*` attributes and ARIA roles, never interface text. Add a new or changed scenario before its implementation, with a fixed name and its planned assertions, so a path that never runs cannot look like a passing suite.
- Never skip, disable or quarantine a test to get a green run. A timeout too short for the CI runner is lengthened; the code is not "fixed" for it.

## Accessibility

- Changes to colour, contrast, focus or keyboard navigation, screen-reader semantics (roles, ARIA labels), motion or font sizing affect accessibility.
- Open an accessibility-affecting change with the `accessibility` label and screenshots of both themes (light and dark), on desktop and phone widths when both change.

## Engine and frames contract

- `web/js/creator-23.js`, `web/js/main-1.js`, `web/js/frameSearch.js`, `web/js/qrious.min.js` and `web/js/frames/*` are imported, not written here. Change the app's behavior from `web/js/app/` (overrides of engine globals, see [the engine hooks](docs/architecture.md#engine-hooks)). A fix that must live inside the engine is applied in `creator-23.js` **and** replayed by `scripts/import-engine.mjs`, so a re-import keeps it.
- Frames, packs, fonts and custom frames come only from mtgcardbuilder.com, through `scripts/import-site-frames.mjs` and `scripts/import-site-custom-frames.mjs` ([decision](docs/decisions/0003-frames-only-from-the-site.md)). Never generate or invent frame images.
- Images ship as WebP and keep their `.png` paths in the engine and in saved cards; `web/js/app/assets.js` maps them. Saved cards must stay loadable after any change.
- The app works offline. Only the optional Scryfall import and the online set symbol sources use the network.

## Gallery and native contract

- In the app, the gallery is a folder of files written by the native side (`src-tauri/src/library.rs`, `LibraryPlugin.kt` on Android): one `<name>.cardconjurer` and its `<name>.jpg` per card. Writes go through a temporary file flushed to disk, then a rename. Never move gallery data back into webview storage ([decision](docs/decisions/0004-gallery-as-files.md), [incident](docs/history/GALLERY-LOSS-RCA.md)).
- On Android, files reach Rust as base64 in JSON: the webview cannot send a binary body ([incident](docs/history/ANDROID-SAVE-RCA.md)).
- Editing a saved card (Edit, then save under the same name) overwrites its files and must keep working.
- Keep trust checks in Rust: file names inside the gallery folder (`check_name`), state keys (`check_state_key`), saved file names (`sanitize_file_name`), links opened outside (`open_url`, http(s) only).

## Repository map

- `web/` is the app, served as is: `index.html`, `css/`, `js/app/` (the app's own code: `assets.js`, `storage.js`, `platform.js`, `ui.js` and its modules in `ui/`, `print.js`, generated `generated.js` and `custom-frames.js`), the imported engine and `js/frames/`, `img/` and `fonts/` (imported assets). [docs/architecture.md](docs/architecture.md) maps it.
- `src-tauri/` is the native shell: `src/lib.rs` (commands, saving files), `src/library.rs` (gallery files, settings), `gen/android/` (the Android project, versioned because it holds `LibraryPlugin.kt`, the launcher icons and the signing setup; never regenerate it with `tauri android init`).
- `.claude/` holds the cloud session start-up script (`hooks/session-start.sh`) and the project's skills (`skills/`: `release`, `ideas-to-issues`, `refresh-site-frames`); follow the matching skill for those tasks.
- `scripts/` holds the import and generation scripts; `tests/e2e/` the end-to-end tests and their stand-in for the native commands; `.github/` the workflows (`checks.yml` lints and tests every pull request, `build.yml` builds the apps and publishes a release from merged release notes, `issue-template.yml` runs the issue bot), the issue and pull request templates and Dependabot.
- Generated files change only with their source or through their script: `web/js/app/generated.js` (`build-data.mjs`), `web/js/app/custom-frames.js` (`import-site-custom-frames.mjs`), `web/css/card-fonts.css`, `web/js/frames/*`, `web/img/`, `web/fonts/` (`import-site-frames.mjs`, then `fix-fonts.py`), `src-tauri/icons/` and the Android launcher icons (`npx tauri icon`), `docs/assets/` (README captures), lockfiles.

## Validation

Run the narrowest existing checks that exercise the change; `CONTRIBUTING.md` lists the commands.

- Documentation-only changes: inspect the rendered Markdown, the links and the final diff; code tests are not required.
- Every JavaScript change (app, scripts, issue bot): `npm run lint` (ESLint: undeclared names, unused bindings, useless assignments). A new engine global used by the app is declared in `eslint.config.mjs`, never silenced inline.
- Rust changes: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test --lib` in `src-tauri/`. Android-only Rust code (`#[cfg(target_os = "android")]`) also needs `cargo clippy --lib --target aarch64-linux-android -- -D warnings`.
- Kotlin or Android resources: an Android build (the *Build apps* workflow with only Android ticked, on the branch).
- Web app changes: `npm run test:e2e` (the native commands are replaced by a stand-in, see `tests/e2e/README.md`), then open the app through `npm run serve` and exercise the changed flow in Chromium at desktop and phone widths.
- Frame or engine changes: load the affected packs, add frames, type text, render, with no page error.

Do not claim a check that was not run. Report each command and its exact outcome in the pull request, and each relevant check that did not run with the reason.

## Diagnostics coverage

- Keep what diagnoses the app current: the version in the footer (`platform.js`), the gallery's location line and its warnings (lost folder, failed copy, unreadable files), the error notifications of file saving.
- Keep each diagnostic independent, so one that fails leaves the others readable.
- Never put tokens, secrets, email addresses or gallery content in a log, an error message or a request to a third-party service.

## Performance

- Benchmark changes that may affect speed with representative inputs and the production path: frame pack loading, card rendering, gallery start-up with many cards, APK size. Compare before and after under the same conditions, with repeated samples. Documentation-only changes do not need benchmarks.
- Fix measured in-scope regressions before merging, then repeat the benchmark and the relevant correctness checks; do not stop at reporting the slowdown.
- Do not hide a problem behind an arbitrary cap. Record the command, the compared revisions, the input size, the environment and the limitations in the pull request; do not claim a speedup from a single noisy run.

## Reviewable pull requests

Before opening the pull request:

- Perform a simplification pass over the complete diff (`/simplify`). Apply worthwhile reuse when semantics, ownership and trust boundaries match; do not force it. Summarize the result in the pull request.
- Self-review `git diff --check` and the complete branch diff against its base, and run `/code-review` for bugs.
- Remove accidental generated files, debug logging and unrelated edits.
- Use a clear conventional title and a body following `.github/PULL_REQUEST_TEMPLATE.md`: the problem, the chosen behavior, the important implementation details and the validation performed.
- Include screenshots for visible changes and call out intentional generated updates (imported frames, icons, captures, lockfiles).

Before merging a pull request:

- Require every CI check completed and green (`checks`, `e2e`, `rust`, SonarCloud, and the others that ran), and a clean merge state, for the exact head SHA.
- Fix every substantive review finding and resolve every review thread.
- Query SonarQube Cloud directly for the pull request and require zero unresolved issues, zero security hotspots and zero new-code duplication. A green quality-gate check alone is insufficient when it still reports issues.
- The whole project stays at zero open issues too, not only the new code: SonarQube adds rules over time, so query the project itself before a release and after it reaches `main` (the branch SonarQube analyses), and fix what it reports at its cause (never by marking it accepted without the owner's agreement).
- Re-run the gate after every follow-up commit, including documentation-only fixes, then squash-merge with a neutral title and message, and start again from an up-to-date `dev`.
- After the merge, nothing of the pull request stays open: its head branch is deleted (the repository's *Automatically delete head branches* setting). A pull request whose content reached `dev` through another one is closed with a comment naming that one.

## Dependencies

- A Dependabot pull request based on an old `dev`, or one that rewrites the whole lockfile, is redone on a fresh branch with a minimal lockfile diff (versions compared in the description); the original is then closed with a link to the new one.
- Tauri, its CLI and its plugins move together.

## Releases

- Release notes live in `docs/releases/X.Y.Z.md`, with `### Added`, `### Changed` and `### Fixed` sections, one line per change from the user's point of view, no technical detail. Unreleased user-visible changes accumulate in `docs/releases/unreleased.md`.
- The version is set in `src-tauri/tauri.conf.json` and nowhere else (`src-tauri/Cargo.toml` stays at `0.0.0`, `package.json` has none).
- A release is published by merging its notes `docs/releases/X.Y.Z.md`, with the version bump, into `dev`: *Build apps* then builds every system and publishes `vX.Y.Z` ([Publishing a release](CONTRIBUTING.md#publishing-a-release)). Never publish by hand a version whose notes are not merged.
- After publishing, check every file of the release (one per system) and its size.
