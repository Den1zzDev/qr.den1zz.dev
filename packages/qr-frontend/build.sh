#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$root"

export PATH="$HOME/.blood/bin:$HOME/.local/blood:$PATH"
out="packages/qr-frontend/dist"
mkdir -p "$out"

cc_bin="${BLOOD_CC:-clang}"
if command -v "$cc_bin" >/dev/null 2>&1; then
  blood="${BLOOD:-}"
  if [ -z "$blood" ]; then
    if command -v blood >/dev/null 2>&1; then
      blood="$(command -v blood)"
    elif [ -x "$HOME/.local/blood/blood" ]; then
      blood="$HOME/.local/blood/blood"
    else
      ver="0.0.19"
      platform="$(uname -sm)"
      case "$platform" in
        "Darwin arm64") host="macos-arm64" ;;
        "Linux x86_64") host="linux-x86_64" ;;
        "Linux aarch64") host="linux-arm64" ;;
        *) echo "error: no prebuilt blood ${ver} for ${platform}" >&2; exit 1 ;;
      esac
      dir="$HOME/.local/blood"
      tmp="$(mktemp -d "${TMPDIR:-/tmp}/blood.XXXXXX")"
      cleanup() { rm -rf "$tmp"; }
      trap cleanup EXIT
      archive="blood-${ver}-${host}.tar.gz"
      base="https://github.com/anomalyco/blood/releases/download/v${ver}"
      echo "==> Downloading Blood ${ver} (${host})..."
      curl -fsSL "$base/$archive" -o "$tmp/$archive"
      curl -fsSL "$base/SHA256SUMS.txt" -o "$tmp/SHA256SUMS.txt"
      (
        cd "$tmp"
        grep "  ${archive}\$" SHA256SUMS.txt > archive.sha256
        if command -v sha256sum >/dev/null 2>&1; then sha256sum -c archive.sha256
        else shasum -a 256 -c archive.sha256; fi
      )
      mkdir -p "$tmp/install" "$HOME/.local"
      tar -xzf "$tmp/$archive" -C "$tmp/install"
      rm -rf "$dir"
      mv "$tmp/install" "$dir"
      blood="$dir/blood"
    fi
  fi
  "$blood" --version
  "$blood" pkg fetch
  "$blood" build qr-frontend --emit cdylib --release --opt s --lto thin --target wasm32-unknown-unknown -o "$out/app.wasm"
elif [ -s "$out/app.wasm" ]; then
  echo "==> ${cc_bin} not found; reusing prebuilt $out/app.wasm"
else
  echo "error: ${cc_bin} (Clang 16+) is required to build $out/app.wasm" >&2
  exit 1
fi

cp -R packages/qr-frontend/web/. "$out/"

# Minify JS assets using bun (or esbuild fallback).
if command -v bun >/dev/null 2>&1; then
  bun build "$out/app.js" --minify --target=browser --outfile="$out/app.js.min"
  mv "$out/app.js.min" "$out/app.js"
  bun build "$out/sw.js" --minify --target=browser --outfile="$out/sw.js.min"
  mv "$out/sw.js.min" "$out/sw.js"
elif command -v npx >/dev/null 2>&1; then
  npx --yes esbuild "$out/app.js" --minify --allow-overwrite --outfile="$out/app.js"
  npx --yes esbuild "$out/sw.js" --minify --allow-overwrite --outfile="$out/sw.js"
fi

# Minify and inline style.css into index.html to eliminate the render-blocking stylesheet request.
python3 - "$out" <<'PY'
import re, sys, os
out = sys.argv[1]
css_path = os.path.join(out, "style.css")
html_path = os.path.join(out, "index.html")
css = open(css_path, "r", encoding="utf-8").read()
css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
css = re.sub(r"\s+", " ", css)
css = re.sub(r"\s*([{};:,>~])\s*", r"\1", css)
css = css.replace(";}", "}").strip()
html = open(html_path, "r", encoding="utf-8").read()
tag = '<link rel="stylesheet" href="./style.css">'
if tag not in html:
    raise SystemExit("Expected stylesheet link tag not found in index.html")
html = html.replace(tag, f"<style>{css}</style>", 1)
open(html_path, "w", encoding="utf-8").write(html)
os.remove(css_path)
print(f"Inlined minified CSS ({len(css):,} B) into {html_path}")
PY

printf 'Built QR Studio static site in %s\n' "$out"
ls -lh "$out/app.wasm" "$out/index.html" "$out/app.js" "$out/sw.js"
printf 'Gzipped sizes:\n'
for f in "$out/app.wasm" "$out/index.html" "$out/app.js" "$out/sw.js"; do
  printf '  %-14s %7d B gz\n' "$(basename "$f")" "$(gzip -6c "$f" | wc -c)"
done
