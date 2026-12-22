---
name: release
description: Prepare a published Card Studio version (number, release notes, version bump, pull request to dev, then checking the published release). Use when the owner asks to publish, ship or prepare a version ("fais une release", "publie la 1.5.0", "sors une version").
---

# Publish a version

Merging `docs/releases/X.Y.Z.md` into `dev`, with the version bump, publishes `vX.Y.Z`: the *Build apps* workflow (`.github/workflows/build.yml`) builds every system and publishes the release, with the notes and `.github/release-install.md` as its text. Nothing happens if the tag already exists. See [CONTRIBUTING.md](../../../CONTRIBUTING.md#publishing-a-release) and [decision 0009](../../../docs/decisions/0009-releases-from-notes.md).

## 1. Choose the number

- `MAJOR.MINOR.PATCH`: fixes only → `x.y.Z+1`; a new feature → `x.Y+1.0`; a change that older versions cannot read (saved cards, gallery folder) → decide with the owner.
- Last published version: `gh api repos/Vagharlix/CardStudio/releases/latest --jq .tag_name`.
- A pre-release (`x.y.z-beta.N`) is published from the Actions tab (*Build apps*, *Run workflow*, the tag in *release*), with its notes in `docs/releases/x.y.z-beta.N.md`; never through a version bump.

## 2. Write the notes

- Create `docs/releases/X.Y.Z.md` from `docs/releases/unreleased.md`, then empty the sections of `unreleased.md` (keep its heading and its three sections). Never edit the file of a published version.
- **English**. First line `## Card Studio X.Y.Z`, then `### Added`, `### Changed`, `### Fixed`, only those that apply, in that order.
- One line per change, from the user's point of view, no technical detail, no model name, no personal detail. Fixed = the defect that is gone (*Cards imported from the Gallery appear right away*).
- Check them against `git log --oneline vLAST..origin/dev` and the merged pull requests: list only what shows in the app.

## 3. Bump the version

The same `X.Y.Z` in `package.json`, `package-lock.json` (its two `version` fields of the root package), `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and the `card-studio` entry of `src-tauri/Cargo.lock`; bump the cache name `CACHE` in `web/sw.js`.

Check: `grep -rn '"version"' package.json src-tauri/tauri.conf.json`, `grep -n '^version' src-tauri/Cargo.toml`, `grep -n -A1 'name = "card-studio"' src-tauri/Cargo.lock`.

## 4. Pull request

- A `claude/release-X.Y.Z` branch from `origin/dev`, one commit `chore(release): vX.Y.Z`, a draft pull request to `dev` titled `chore(release): vX.Y.Z`, with the notes in its body.
- Checks: `npm run lint`, `cargo test --lib` in `src-tauri/` (the version moved), the CI and the merge gate of [AGENTS.md](../../../AGENTS.md#reviewable-pull-requests).
- Before asking the owner, say in French what the release contains and that merging it publishes it.
- Merge only on the owner's "fusionne".

## 5. Follow the publication

- The run: `gh api "repos/Vagharlix/CardStudio/actions/runs?branch=dev&event=push&per_page=5" --jq '.workflow_runs[] | "\(.name) \(.status) \(.conclusion) \(.html_url)"'` (about 30 to 40 minutes; a macOS job that no runner picks up is re-run with `POST .../actions/runs/<id>/rerun-failed-jobs`).
- The release: `gh api repos/Vagharlix/CardStudio/releases/tags/vX.Y.Z --jq '.body, (.assets[] | "\(.name) \(.size)")'` → 7 files with sensible sizes (`.AppImage`, `.deb`, `.rpm`, `-setup.exe`, `.msi`, `.dmg`, `Card-Studio-main-arm64.apk`; no `.msi` for a pre-release), and a body = the notes, `---`, then the installation text.
- Tell the owner in French: the link, the file per system, and on Android to install over the old version without uninstalling.

## Known failures

- Missing notes for the version → the `plan` job stops (*Missing release notes*).
- Android signing secrets missing → the `android` job stops on purpose: a release never ships an APK that could not update the installed app.
- WiX refuses a `-beta` version: no `.msi` for a pre-release.
