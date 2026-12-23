# Contributing to QR Code Studio

## Workspace architecture

The repository is a Blood workspace with three packages under `packages/`:

- `packages/qr-core`: payload encoders and sanitizers, QR matrix construction (versions 1-40), SVG and PNG rendering, WCAG contrast maths, and the scan verifier, plus the `qr_bench.blood` benchmark harness. It has no external dependencies.
- `packages/qr-frontend`: the browser render engine (`frontend.blood`) compiled to WebAssembly, and the static shell in `web/`. `frontend.blood` calls into `qr-core` and exports `qr_render_raw`, `qr_render`, and `qr_abi_version` through the `qr_*` C ABI. The package declares no host capabilities (`caps: []`).
- `packages/qr-server`: a standalone Blood HTTP/1.1 Keep-Alive server built on `std.sys.Poll` (epoll/kqueue). It preloads the static directory into memory, pre-compresses assets at startup, serves `xxh64` ETags and `304` responses, and exposes `/health`, `/api/generate/vector`, and `/api/verify`. It depends on `qr-core` and the locked `image` package for image decoding. The deployed static site does not use it.

`workspace.blood` lists the workspace members, each package has a `package.blood` manifest, and `package.lock` locks the `image` package.

The frontend is split into two layers:

- **WASM engine** (`packages/qr-frontend/frontend.blood`): validates and sanitises the request, encodes the QR matrix, measures contrast, renders the SVG, and returns metadata plus SVG through `qr_render_raw` (an unescaped `[u32 LE metadata length][metadata JSON][raw SVG]` buffer) or `qr_render` (JSON).
- **Static shell** (`packages/qr-frontend/web/`): `index.html` is the semantic page shell, `style.css` is the hand-written stylesheet, `app.js` collects form state, manages persistent WASM scratch buffers, calls the engine on `requestAnimationFrame`, updates the DOM, and handles the service worker, logo upload, clipboard, and PNG/SVG download flows. `sw.js` provides the offline cache, and the directory also holds the font, manifest, icons, and social image.

`packages/qr-frontend/build.sh` compiles the WASM engine with `--opt s --lto thin` (or reuses the committed `packages/qr-frontend/dist/app.wasm` when Clang 16+ is unavailable), copies `web/` into `dist/`, minifies `app.js` and `sw.js`, minifies and inlines `style.css` into `index.html`, and removes the standalone stylesheet. Only `dist/app.wasm` is committed from `dist/`.

## Prerequisites

- Blood 0.0.19. `build.sh` downloads the release build to `~/.local/blood` if `blood` is missing from `PATH`; set `BLOOD` to use another binary. For direct `blood` commands, put that directory on `PATH` or call `~/.local/blood/blood`.
- Clang 16 or newer for local WebAssembly builds. Set `BLOOD_CC` to use a different compiler. Without Clang, `build.sh` reuses the committed `app.wasm`.
- Python 3 for the CSS minify-and-inline step.
- Bun, or Node.js 20 or newer with `npx`, for JavaScript minification. `build.sh` uses Bun when present and falls back to `npx --yes esbuild`.
- Network access on the first build for `blood pkg fetch` (the locked `image` package).

## Local development

### Build the static site

```bash
./packages/qr-frontend/build.sh
python3 -m http.server 4321 --directory packages/qr-frontend/dist
```

Open `http://localhost:4321`. The page must be served over HTTP, not opened as a file, because WebAssembly streaming and the clipboard require an origin.

To force a fresh local WASM build, keep a Clang 16+ compiler on `PATH` and run `build.sh`; it prints the raw and gzipped sizes of the generated assets. When you change `packages/qr-core` or `packages/qr-frontend/frontend.blood`, commit the regenerated `packages/qr-frontend/dist/app.wasm` so Vercel's prebuilt fallback stays in sync with the source.

### Run the local server

Build the static site first, because the server reads its asset cache from `packages/qr-frontend/dist`:

```bash
./packages/qr-frontend/build.sh
blood run packages/qr-server
```

The server listens on port 4321 by default. Set `PORT` to change it, and `DIST_DIR` to point at a different static directory. If `build.sh` installed Blood, use `~/.local/blood/blood run packages/qr-server` or add `~/.local/blood` to `PATH`. The server logs the number of cached assets at startup; rebuild `dist/` and restart after changing static assets.

## Checks

Run these before opening a pull request:

```bash
blood pkg fetch
blood check
blood test
./packages/qr-frontend/build.sh
```

CI installs Blood 0.0.19, runs `blood pkg fetch`, `blood check`, and `blood test`, builds the static site with `build.sh`, and verifies that `index.html`, `app.js`, `app.wasm`, and `sw.js` were produced with the stylesheet inlined and no standalone `style.css` left behind.

`blood test` runs 39 workspace tests: 35 in `qr-core` and 4 in `qr-server`. Core tests cover URL sanitising, payload escaping, amount normalisation, contrast maths, SVG output, PNG metadata, matrix reference vectors, and scan verification; server tests cover the vector and verify APIs, PNG decode/verification, and malformed input.

The benchmark harness lives in `packages/qr-core/qr_bench.blood`:

```bash
blood bench packages/qr-core/qr_bench.blood
```

## Code style

Blood code in this repository follows the conventions already in the three packages:

- Keep shared QR logic in `qr-core`. The frontend engine and the server should call `qr.core` functions rather than duplicating payload, matrix, contrast, or verification logic.
- Keep browser APIs and DOM work in `packages/qr-frontend/web/app.js`. Do not add host capabilities to the frontend package; `packages/qr-frontend/package.blood` keeps `caps: []` and restricts FFI symbols to `qr_*`.
- Keep the static shell framework-free, with no runtime bundler, third-party scripts, or remote fonts.
- Preserve the WASM boundary: `qr_render_raw` returns `[u32 LE metadata length][metadata JSON][raw SVG]`, and `app.js` depends on its metadata field names and the `qr_render` JSON fallback. Update both sides together.
- Keep hot paths allocation-light and friendly to the existing optimisations in `qr-core` (lookup tables, fixed buffers, `u8x32` SIMD, bitboards).
- Name helpers and constructors consistently with existing modules, for example `VectorRenderConfig.default()`, `Payload.sanitize()`, and `render_svg()`.
- Use `blood check` and `blood test` to verify changes; keep formatting consistent with the surrounding `.blood` files.

## Design system

The visual system is documented in [DESIGN.md](DESIGN.md), with the product record in [PRODUCT.md](PRODUCT.md). Read both before changing the interface.

Styles live in `packages/qr-frontend/web/style.css`: plain CSS with custom properties in `:root`, no Tailwind build step. The short version: AMOLED black, one cyan signal colour, a single monospace family, opaque trays with hairline borders, and amber for a failed measurement.

One centred column, 45rem at its widest, stacks the payload, preview, shapes, palette, and logo trays in that order. There is no desktop two-column split. Cyan marks the wordmark, the selected option, the selected export size, the primary export, links, and keyboard focus; a selected control is a cyan fill with black text. Below 1024 pixels, a fixed quick-action bar takes over once the preview scrolls out of view.

Controls are pill buttons, 10-pixel fields, 32-pixel segments and swatches, and 16-pixel trays. The code sits in a black matted viewfinder with a two-module quiet zone. Every styled control must show its cost, whether that is a contrast ratio, a byte count, or an error message.

When you add a control:

- Use a native input where one exists. Style it rather than rebuilding it.
- Give it a label, a focus state, and a disabled state.
- Use the `--line-control` border token, which clears the 3:1 non-text contrast floor.
- Keep touch targets at least 24 CSS pixels in both axes.
- Respect `prefers-reduced-motion`. The preview's scan pass is decorative and must disappear under that preference.
- Keep copy confirmations in the shared notice line rather than adding a second toast or banner.

## Assets

- The Maple Mono WOFF2 is subsetted to Latin, punctuation, arrows, and the symbols used by the UI. The licence ships beside it at `packages/qr-frontend/web/fonts/OFL.txt`.
- Icons are inline SVG drawn on a 24-unit view box with a 1.6-unit stroke, in `packages/qr-frontend/web/app.js` and `packages/qr-frontend/web/index.html`.
- PWA icons and the social image are committed under `packages/qr-frontend/web`. Regenerate them when the wordmark or the default code changes.
- `packages/qr-frontend/dist/app.wasm` is the committed prebuilt fallback; regenerate it with `./packages/qr-frontend/build.sh` when the Blood sources change.

## Pull request guidelines

1. Branch from `main` and keep the change focused.
2. Add unit tests for new logic in `packages/qr-core`, and server endpoint tests in `packages/qr-server`.
3. Test the interface at 320, 390, 768, 1024, and 1440 pixels wide.
4. Check keyboard navigation and the generated PNG and SVG before submitting.
5. Fill out the pull request template with the payload types and controls you tested.
