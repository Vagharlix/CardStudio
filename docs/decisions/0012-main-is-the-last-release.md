# 0012 — main is the last published release

Date: 2026-12-23

## Decision

Work happens in `dev`: every pull request targets it. `main` is the default branch on GitHub and always holds the code of the last published release, so that visitors see what they can download.

`main` moves only through the *Build apps* workflow: once `vX.Y.Z` is published from `dev`, its last job fast-forwards `main` to the released commit. If a build fails, `main` stays at the previous release. A pre-release does not move it. The fast-forward is never forced: GitHub refuses it if `main` holds a commit that `dev` lacks. This job is the second one with write access, next to the publishing job of [decision 0009](0009-releases-from-notes.md).

Consequences: a README change shows on the repository page at the next release; the issue template, the issue bot and the Dependabot settings, read from the default branch, also change at the next release; a new pull request must be pointed at `dev` by hand.

`main` had stayed at 1.4.1 since `dev` was created ([decision 0008](0008-pull-request-workflow.md)); it was moved to 1.4.3 once, by a fast-forward the owner approved.

## Options rejected

- **A pull request from `dev` to `main` for each release**: a second merge to approve each time, and its merge commit, absent from `dev`, makes the two histories diverge.
- **Deleting `main`**: visitors would see the work in progress.
- **`dev` as the default branch**: simpler for new pull requests, but visitors would see unreleased code.
