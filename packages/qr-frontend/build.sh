#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$root"

blood="${BLOOD:-blood}"
out="packages/qr-frontend/dist"

mkdir -p "$out"
"$blood" build qr-frontend --emit cdylib --release --opt s --lto thin --target wasm32-unknown-unknown -o "$out/app.wasm"
cp -R packages/qr-frontend/web/. "$out/"
printf 'Built QR Studio static site in %s\n' "$out"
ls -lh "$out/app.wasm" "$out/index.html" "$out/style.css" "$out/app.js"
