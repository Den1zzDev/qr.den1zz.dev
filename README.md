# QR Code Studio

QR Code Studio is a QR code generator that runs in the browser. It is written in Blood and compiled to WebAssembly. Generation, styling, contrast checks, and export all happen in the tab; the studio sends no payload data over the network.

Live site: [qr.den1zz.dev](https://qr.den1zz.dev)

## What it does

- **Payload types**: links, plain text, Wi-Fi credentials, vCard 3.0 contacts, email drafts, phone numbers, location coordinates, and crypto payment URIs.
- **Styling**: four module shapes, three eye frame shapes, three eye dot shapes, separate colours for modules, eye frame, eye dot, and background, a transparent background, and an optional centre logo. Each palette hex readout copies its value when clicked.
- **Contrast checks**: each coloured region is measured against the background. A region below 3:1 is marked amber in the palette and in the preview.
- **Exports**: PNG at 512, 1024, or 2048 pixels, PNG copied to the clipboard, standalone SVG, and raw SVG copied to the clipboard.
- **Offline use**: a service worker caches the site after the first load, and the page installs as a PWA.
- **Keyboard support**: native radio and file inputs, a keyboard-operable content-type menu, a skip link, and visible focus rings.
- **Mobile quick actions**: below 1024 pixels, a fixed bar shows the current code and the PNG export once the preview scrolls out of view.

The studio checks contrast. It does not decode the generated code in the browser. The optional local server (`packages/qr-server`) exposes a separate `POST /api/verify` endpoint that decodes images with the Blood `image` package and checks them against the shared core verifier; the static deployment does not call it. Test-scan exported files before a print run.

## Payload details

| Type | Format | Notes |
|---|---|---|
| Link | URL | Adds `https://` when the scheme is missing. Counts query parameters and identifies tracking parameters (`utm_*`, `fbclid`, `gclid`, `mc_eid`, and similar) so they can be removed. |
| Text | UTF-8 | Preserves line breaks, emoji, and non-Latin scripts. |
| Wi-Fi | `WIFI:S:...;T:...;P:...;;` | WPA, WEP, and open networks. Supports hidden SSIDs and escapes `\`, `;`, `,`, `:`, and `"`. |
| Contact | vCard 3.0 | Structured name, company, title, phone, email, website, address, and note. |
| Email | `mailto:` | RFC 6068 percent-encoding for the recipient, subject, and multiline body. |
| Phone | `tel:` | RFC 3966, including `;ext=` parameters. |
| Location | `geo:` | RFC 5870 coordinates with an optional place label. |
| Crypto | BIP-21-style URI | Bitcoin, Ethereum, Solana, Monero, and Litecoin. Amounts are normalised without floating-point arithmetic. |

The preview footer summarises Wi-Fi, vCard, email, and crypto payloads instead of echoing them, so a Wi-Fi password or an email body does not appear in plain text. If a coordinate pair or crypto amount is incomplete or invalid, the preview stays empty and the field explains what is missing.

## Workspace layout

```
.
├── packages
│   ├── qr-core       # Payload encoders, QR matrix, SVG renderer, PNG export, contrast, verifier, benchmarks
│   ├── qr-frontend   # Blood WASM render engine, static web shell, build script, prebuilt app.wasm
│   │   ├── frontend.blood
│   │   ├── web       # index.html, app.js, style.css, manifest, service worker, fonts, icons
│   │   └── dist/app.wasm
│   └── qr-server     # Blood HTTP/1.1 server with asset cache, vector API, and verifier API
├── package.lock      # Locked Blood dependency graph (image package for qr-server)
├── workspace.blood   # Blood workspace manifest
└── vercel.json       # Build, header, and routing configuration
```

The site is a single page. One centred column, 45rem at its widest, stacks the payload, preview, shapes, palette, and logo trays in the order the work happens. There is no two-column desktop layout. The code sits in a black matted viewfinder inside the preview tray, on a square stage with a two-module quiet zone, and the stage switches to a checkerboard when the background is transparent. Below 1024 pixels, a fixed quick-action bar keeps the PNG export reachable once the preview scrolls out of view.

The browser runs the QR engine from `packages/qr-frontend/frontend.blood`, compiled to WebAssembly and called from `packages/qr-frontend/web/app.js`. The engine handles sanitising, matrix encoding, styling, contrast checks, and SVG generation. The surrounding HTML, CSS, and JavaScript own the controls, accessibility, service worker, logo loading, and clipboard and canvas download flows.

`qr-core` keeps the hot paths lean: a bit-parallel mask scorer picks the QR mask, the SVG renderer emits compact 2-decimal path data with reused relative eye geometry, and `export_matrix_png` writes two-colour QR PNGs as 1-bit indexed images (a few kilobytes instead of a megabyte of RGBA). The verifier uses a fast two-colour scan before falling back to general RGBA-to-luma conversion.

## Benchmarks

Native `qr-core` comparison on the same `x86_64` Linux machine (median ns per iteration; lower is better). The Rust column is the pre-Blood implementation at commit `d27939b`, built with its shipped workspace release profile (`opt-level = "z"`, fat LTO). The Blood column is this tree on Blood 0.0.21, from `blood bench packages/qr-core/qr_bench.blood` in native release mode.

| Benchmark | Rust version | Blood version | Speedup |
|---|---:|---:|---:|
| `contrast_ratio` | 92.6 ns | 4.9 ns | 18.9× |
| `encode_v2` | 304.9 µs | 6.7 µs | 45.7× |
| `encode_v16` | 2.53 ms | 61.7 µs | 41.0× |
| `encode_v30` | 9.02 ms | 164.4 µs | 54.8× |
| `render_svg_classy_v2` | 185.6 µs | 2.13 µs | 87.1× |
| `render_svg_classy_v16` | 2.44 ms | 15.0 µs | 162.4× |
| `render_svg_square_v16` | 829.5 µs | 10.4 µs | 79.6× |
| `inspect_url` | 2.33 µs | 71.7 ns | 32.5× |
| `sanitize_vcard` | 711.9 ns | 110.6 ns | 6.4× |
| `rasterize_512` | 48.4 µs | 14.7 µs | 3.3× |
| `export_png_512` | 2.02 ms | 17.2 µs | 117.7× |
| `verify_rgba_512` | 9.33 ms | 37.8 µs | 247.2× |

The Rust version used the `qrcode`, `image`, and `rqrr` crates for the same operations. Blood uses its own bit-parallel encoder, bitboard SVG emitter, indexed 1-bit PNG export, and two-colour verifier.

## Prerequisites

- Blood 0.0.21. `packages/qr-frontend/build.sh` downloads the release build to `~/.local/blood` automatically when `blood` is not on `PATH`; set `BLOOD` to use a specific binary.
- Clang 16 or newer for local WebAssembly builds. Set `BLOOD_CC` to use a different compiler. When Clang is unavailable, `build.sh` reuses the committed `packages/qr-frontend/dist/app.wasm` and still builds the static shell.
- Python 3 for the CSS minify-and-inline step.
- Bun, or Node.js 20 or newer with `npx`, to minify the JavaScript assets.
- Network access on the first build for `blood pkg fetch` (the locked `image` package used by `qr-server`).

## Build the static site

```bash
./packages/qr-frontend/build.sh
python3 -m http.server 4321 --directory packages/qr-frontend/dist
```

Open `http://localhost:4321`. Use a local server rather than opening `index.html` directly, because WebAssembly streaming and the clipboard need an HTTP origin.

`build.sh` compiles `frontend.blood` and `qr-core` to `app.wasm` with `--opt s --lto thin`, copies `packages/qr-frontend/web/` into `dist/`, minifies `app.js` and `sw.js`, minifies and inlines `style.css` into `index.html`, and removes the standalone stylesheet. Only `packages/qr-frontend/dist/app.wasm` is committed from the output directory; the rest of `dist/` is generated.

## Run the local server

Build the static site first so `packages/qr-frontend/dist` exists, then run the server package:

```bash
./packages/qr-frontend/build.sh
blood run packages/qr-server
```

If `build.sh` installed Blood itself, run `~/.local/blood/blood run packages/qr-server` or add `~/.local/blood` to `PATH`.

The server preloads the static directory into memory at startup and listens on port 4321 by default. Set `PORT` to change the port, and `DIST_DIR` to point at a different static directory. It serves gzip-compressed assets with `xxh64` ETags, `304` responses, Keep-Alive connections, and single-syscall vectored sends.

Endpoints:

- `GET /health` returns `OK`.
- `POST /api/generate/vector` accepts a JSON payload and render configuration and returns JSON with the generated SVG and sanitised-content metadata.
- `POST /api/verify` accepts a base64 image and expected payload, decodes the image with the Blood `image` package, and returns a verification report.

All other `GET` requests serve files from the static directory with SPA fallback for extensionless routes. `GET` on a missing asset returns `404`, `POST` is limited to the API routes, and path traversal segments are rejected.

## Checks

Run the same checks as CI before opening a pull request:

```bash
blood pkg fetch
blood check
blood test
./packages/qr-frontend/build.sh
```

`blood test` runs 42 workspace tests: 38 in `qr-core` (URL sanitising, payload escaping, amount normalisation, contrast maths, SVG output, PNG metadata, matrix reference vectors, and scan verification) and 4 in `qr-server` (API, PNG export, verification, and malformed input). The build step regenerates the static bundle and verifies the output in CI.

The benchmark harness lives in `packages/qr-core/qr_bench.blood`; run it with `blood bench packages/qr-core/qr_bench.blood`.

## Deployment

The project builds to static files and deploys on Vercel:

- Build command: `./packages/qr-frontend/build.sh`
- Output directory: `packages/qr-frontend/dist`

On Vercel the build container may lack Clang 16 or newer. In that case `build.sh` reuses the committed `packages/qr-frontend/dist/app.wasm` while still minifying and inlining the static shell; push a fresh `app.wasm` from a local build whenever the Blood sources change.

`vercel.json` sets framing denial, `nosniff`, `X-XSS-Protection`, a permissions policy, and a content security policy that allows the inline bootstrap, the self-hosted font, the WebAssembly module, and local image data only. It also sets caching for `app.wasm`, `index.html`, JavaScript assets, and the service worker, keeps the legacy `/blood` alias pointed at the Blood deployment, and applies the SPA fallback. The service worker uses a network-first strategy with a 2.5-second timeout and falls back to the cache when offline.

## Fonts and assets

The studio self-hosts Maple Mono as a subsetted variable WOFF2 at `packages/qr-frontend/web/fonts/maple-mono.woff2`. The font is licensed under the SIL Open Font License 1.1, and the licence text ships at `packages/qr-frontend/web/fonts/OFL.txt`.

The icons are inline SVG drawn on a 24-unit grid with a 1.6-unit stroke, in `packages/qr-frontend/web/index.html` and `app.js`. The social image and PWA icons are committed under `packages/qr-frontend/web`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the architecture, local workflow, and pull request checklist.

## License

MIT. See [LICENSE](LICENSE).
