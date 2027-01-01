# Blood static generation

`npm run build` renders 18 public pages, one 404 document and a two-item RSS feed into `dist/`. The browser receives HTML, CSS and JavaScript. Blood runs only on the build host. The Worker, API, public source rules and storage bindings are unchanged. `npm run dev` and `npm run build:preview` still use Astro for drafts. Never deploy preview output.

## Build

Use Node 22.23.4 or newer, Clang 16+ and `npm ci`. On Linux x86-64 the release build downloads the official Blood 0.0.25 archive with curl, checks its pinned SHA-256 before extraction with tar, and caches the toolchain in `blood/.cache/`. Other hosts require [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25) on PATH. The compiler is pre-alpha. Review compiler and digest upgrades together.

The production build renders into a fresh directory and checks the HTML before replacing the root `dist/`. Previous generated output is moved aside inside the ignored local build cache, never overlaid onto the new site. A successful production build keeps that one previous output and removes older `site-*` stages, except the stage referenced by `blood/dist`. Failed stages are removed; if restoring the prior output fails, its stage is retained for recovery. Builds use `blood/.cache/build.lock` to prevent overlapping builds from interfering; a lock left by an interrupted build is taken over once its process is gone. Only the resulting root `dist/` belongs in the release. See [DEPLOY.md](../DEPLOY.md) for the artifact gate and rollback.

With Blood on PATH, `node blood/build.mjs` without flags produces a separate local comparison under `blood/dist` with a prototype marker. Run `(cd blood/site && blood check && blood test && blood lint)` for native checks. Run `node --test blood/tests/content.test.mjs` for the publication and MDX adapter tests.

## Trace an article

1. `content.mjs` filters drafts, pairs the English and Vietnamese files by topic, and converts the supported subset of trusted MDX without evaluating expressions. The adapter rejects public posts until a writing route is implemented.
2. `assets.mjs` uses Vite and the Astro compiler to bundle the existing browser scripts, images and styles. It embeds the compiled homepage stylesheet to avoid blocking early terrain requests. This costs about 18 KB more on visits with cached assets and fresh HTML. It also embeds the theme and language toggle script in every page, as Astro does, which saves a request and adds under 1 KB to each document. The shared stylesheet in every page is minified with Lightning CSS, the minifier Astro uses, so its bytes match the Astro build's.
3. `site/main.blood` decodes the build record. `site/layout.blood` handles navigation and escaping. `site/series.blood` renders both languages on one page and emits a single feed entry. The file writer uses atomic replacement without per-file durability flushes for rebuildable output only.

Run `npm run test:parity` to compare fresh Astro and Blood release builds in a temporary directory. The gate checks HTML routes, RSS, redirects, headers, and browser state at mobile and desktop widths. Run `npm run test:parity -- --screenshots` for an exact pixel comparison. Homepage terrain rendering can vary with timing, so CI gates on the route, file and browser-state checks.
