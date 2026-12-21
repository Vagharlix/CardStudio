# 0008 — Every change goes through a reviewed pull request into dev

Date: 2026-12-21

## Decision

`dev` is the integration branch. Every change goes through a draft pull request from a `claude/*` branch into `dev`, is checked by the CI and reviewed, and is squash-merged only when the owner says so, once the merge gate of `AGENTS.md` is met. Releases are prepared by their notes in `docs/releases/`.

## Options rejected

- **Committing straight to `main`** (as before 1.4.1): no review point and no CI before the change lands.
- **Merging as soon as the CI is green**: the owner decides what enters the app.
