#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$root"

blood="${BLOOD:-blood}"
out="packages/qr-frontend/dist"

mkdir -p "$out"
"$blood" build qr-frontend --emit cdylib --release --opt s --lto thin --target wasm32-unknown-unknown -o "$out/app.wasm"
cp -R packages/qr-frontend/web/. "$out/"

# Minify JS assets using esbuild (or bun fallback).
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
# Safe CSS minification: strip comments and collapse redundant whitespace.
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