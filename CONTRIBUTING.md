# Contributing

Thanks for helping. Card Studio is maintained by its owner, who may decline a change that does not fit the app, however well it is made. Open an issue first for anything larger than a small fix.

Read [docs/architecture.md](docs/architecture.md) (and its [known pitfalls](docs/architecture.md#known-pitfalls)) before changing an unfamiliar area. [AGENTS.md](AGENTS.md) holds the working rules for every change.

## Branches and pull requests

- `dev` is the integration branch: every pull request targets it, from a `claude/*` (or feature) branch. Nobody pushes to `dev` or `main` directly.
- `main` is the default branch, so that visitors see the code of the last published release. *Build apps* moves it there after each release; no pull request targets it. GitHub proposes `main` for a new pull request: choose `dev`.
- GitHub reads the issue template, the issue bot and the Dependabot settings from `main`: a change to them takes effect at the next release.
- One pull request = one outcome, with a conventional title (`feat:`, `fix:`, `docs:`, `ci:`, `chore:`, `refactor:`, `test:`, `perf:`, `style:`) and the body of the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).
- Pull requests are squash-merged; the head branch is deleted on merge.

## Setup

- Node (the version in `.node-version`) and npm.
- Rust: the version in `rust-toolchain.toml` (rustup installs it on the first `cargo` command), and on Linux the Tauri system packages:

```bash
sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf rpm libfuse2
```

- Install the JavaScript dependencies (the Tauri CLI and the tools used by the scripts):

```bash
npm ci
```

In a Claude Code cloud session, `.claude/hooks/session-start.sh` does this setup at start-up: the Tauri system packages when they are missing, `npm ci --ignore-scripts` when `package.json`, `package-lock.json` or the script changed, and `CHROMIUM_PATH` pointing at the preinstalled Chromium for the end-to-end tests.

The project's skills live in `.claude/skills/`: `release` (prepare and follow a release), `ideas-to-issues` (turn ideas or feedback into issues) and `refresh-site-frames` (re-import the site's frames and fonts, in order).

## Running the app

In a browser (the app falls back to browser storage, the native commands are absent):

```bash
npm run serve
```

Then open `http://127.0.0.1:8080`.

The desktop app in development mode:

```bash
npx tauri dev
```

## Checks

JavaScript (ESLint on `web/js/app/`, `scripts/`, `tests/` and `.github/scripts/`; the imported engine and frame packs are left out):

```bash
npm run lint
```

Rust, from `src-tauri/`:

```bash
cargo fmt --check
```

```bash
cargo clippy --all-targets -- -D warnings
```

```bash
cargo test --lib
```

Android-only Rust code:

```bash
rustup target add aarch64-linux-android
```

```bash
cargo clippy --lib --target aarch64-linux-android -- -D warnings
```

The Rust unit tests live next to the code (`#[cfg(test)]` modules of `src/lib.rs` and `src/library.rs`). They prove that file names are sanitized and checked, that the gallery files are written atomically (no temporary file left, overwrite in place), that hidden files are not listed, that the Android copy only adds missing or changed files, and that a file sent as JSON (base64 or byte array) is decoded.

End-to-end tests (Playwright, in Chromium; [tests/e2e/README.md](tests/e2e/README.md) says what each suite proves). The first run needs their browser:

```bash
npx playwright install --with-deps chromium
```

```bash
npm run test:e2e
```

## What the CI runs

The *Checks* workflow (`.github/workflows/checks.yml`) runs on every pull request and every push to `dev`:

```bash
npm ci --ignore-scripts
```

```bash
npm run lint
```

```bash
npx playwright install --with-deps chromium
```

```bash
npm run test:e2e
```

And from `src-tauri/`:

```bash
cargo fmt --check
```

```bash
cargo clippy --all-targets --locked -- -D warnings
```

```bash
cargo clippy --lib --locked --target aarch64-linux-android -- -D warnings
```

```bash
cargo test --lib --locked
```

SonarQube Cloud analyses every pull request (`.sonarcloud.properties`: the code written here, without the imported engine, frame packs and generated files).

The *Issue template* workflow runs on pull requests that change the issue bot, its template or `.node-version`:

```bash
node --test .github/scripts/*.test.mjs
```

The tests prove that the template declares exactly the sections the bot checks, that the unfilled template (comments only) is refused, that a filled issue passes, that an issue missing a section is commented on and closed, and that the owner's and collaborators' issues are never closed. On every new issue, the same workflow closes it when a section is missing or empty.

The *Build apps* workflow (`.github/workflows/build.yml`) builds the apps on the pull requests that change it, from the Actions tab (tick the systems), and for a release (see [Publishing a release](#publishing-a-release)):

```bash
npm ci
```

```bash
npx tauri build
```

On Linux, Windows and macOS (Apple Silicon, `--target aarch64-apple-darwin`), and for Android:

```bash
npx tauri android build --apk --target aarch64
```

A final job publishes every file in one GitHub release.

## Publishing a release

A release is published by merging its notes into `dev`:

1. Move the lines of `docs/releases/unreleased.md` into a new `docs/releases/X.Y.Z.md` (`## Card Studio X.Y.Z`, then `### Added`, `### Changed`, `### Fixed`), and empty the sections of `unreleased.md`.
2. Set the version `X.Y.Z` in `src-tauri/tauri.conf.json`, the only place that holds it.
3. Open the pull request into `dev`. Once it is merged, *Build apps* builds every system and publishes the release `vX.Y.Z`, with the notes and `.github/release-install.md` as its text, then moves `main` to the released commit.
4. Check every file of the release (one per system) and its size, and that `main` is at the tag.

A pre-release (`v1.5.0-beta.1`) is published from the Actions tab: *Build apps*, *Run workflow*, the tag in *release*. Its notes file is `docs/releases/1.5.0-beta.1.md`.

## Building for Android locally

Android SDK and NDK (`NDK_HOME`), Java 21, the `aarch64-linux-android` Rust target, then:

```bash
npx tauri android build --apk --target aarch64
```

Never run `tauri android init`: `src-tauri/gen/android/` is versioned and holds hand-written code.

## Updating frames and fonts

Frames, packs and fonts come from mtgcardbuilder.com (needs Internet):

```bash
node scripts/import-site-frames.mjs
```

It only downloads the images the app does not have. When the site has redrawn a pack (its frames sit in the wrong place in the app), download that pack's folder again:

```bash
node scripts/import-site-frames.mjs --images-only --refresh /img/frames/vault/
```

```bash
node scripts/import-site-custom-frames.mjs
```

Then strip the font hinting that WebKit cannot render (needs `pip install fonttools`):

```bash
python3 scripts/fix-fonts.py
```

And the list of offline set symbols:

```bash
node scripts/build-data.mjs
```

## Reporting a bug

Use the issue template and include the version shown at the bottom of the app. Leave out anything private.
