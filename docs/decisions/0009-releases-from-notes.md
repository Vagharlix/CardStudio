# 0009 — A release is published by merging its notes

Date: 2026-12-22

## Decision

Merging `docs/releases/X.Y.Z.md` into `dev`, with the version bump, publishes the release `vX.Y.Z`: the *Build apps* workflow builds every system and publishes one GitHub release whose text is the notes followed by the installation instructions (`.github/release-install.md`). A tag that already exists is never published again. Only the publishing job has write access, and a release stops if the Android signing secrets are missing. Pre-releases are published from the Actions tab.

The workflow file keeps its name `build.yml`, because the README's build badge points to it.

## Options rejected

- **A tag or a run from the Actions tab, typed by hand, for every release** (as up to 1.4.1): the version, the notes and the published files could disagree, and nothing ties a release to a reviewed change.
- **Renaming the workflow to `release.yml`**: it breaks the README's build badge, and the README changes only when the owner asks.
- **Publishing on every merge into `dev`**: a release would follow each pull request instead of the owner's choice of when to ship.
