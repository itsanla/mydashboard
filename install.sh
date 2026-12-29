#!/usr/bin/env bash
# Menyalakan mydashboard dan memasang perintah itstrack di host. Aman dijalankan berulang.
set -euo pipefail

repo="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")"
deploy="${DEPLOY_DIR:-$HOME/deploy/mydashboard}"

# key yang dipakai bersama oleh CLI (host) dan API (container)
mkdir -p "$repo/data"
[ -s "$repo/data/itstrack-key" ] || (umask 077 && head -c 32 /dev/urandom | base64 >"$repo/data/itstrack-key")

(cd "$deploy" && docker compose up -d)

chmod +x "$repo/cli/itstrack.mjs"
mkdir -p "$HOME/.local/bin"
ln -sfn "$repo/cli/itstrack.mjs" "$HOME/.local/bin/itstrack"
echo "itstrack terpasang. Isi config di https://dash.harpanda.com/pengaturan"
