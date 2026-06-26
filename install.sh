#!/usr/bin/env bash
# Symlink all extensions/ into pi's global extensions dir.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${HOME}/.pi/agent/extensions"
mkdir -p "$DEST"

shopt -s nullglob
for src in "$REPO"/extensions/*.ts "$REPO"/extensions/*/index.ts; do
  name="$(basename "$src")"
  ln -sfn "$src" "$DEST/$name"
  echo "linked: $DEST/$name -> $src"
done

echo
echo "Done. Run /reload in pi (or restart) to activate."
