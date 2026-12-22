#!/bin/bash
# Sessions Claude Code cloud : installe ce qu'il faut pour le lint, les tests
# de bout en bout et les vérifications Rust dès le départ.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# bibliothèques système de Tauri (clippy et tests de src-tauri), si elles manquent
if ! dpkg -s libwebkit2gtk-4.1-dev >/dev/null 2>&1; then
  apt-get update
  apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf
fi

# dépendances JS, seulement si ce script, le manifeste ou le lockfile a changé ;
# aucun paquet n'a besoin de script d'installation (comme dans la CI)
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  npm ci --ignore-scripts
  sha256sum .claude/hooks/session-start.sh package.json package-lock.json > "$hashes"
fi

# Chromium préinstallé dans les sessions cloud : les tests de bout en bout
# l'utilisent au lieu d'en télécharger un (voir tests/e2e/README.md)
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  for chrome in /opt/pw-browsers/chromium-*/chrome-linux64/chrome; do
    if [ -x "$chrome" ]; then
      echo "export CHROMIUM_PATH=\"$chrome\"" >> "$CLAUDE_ENV_FILE"
      break
    fi
  done
fi
