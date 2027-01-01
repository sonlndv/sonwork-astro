# Blood static generation

`npm run build` renders 18 public pages, one 404 document and a two-item RSS feed into `dist/`. The browser receives HTML, CSS and JavaScript. Blood runs only on the build host. The Worker, API, public source rules and storage bindings are unchanged. `npm run dev` and `npm run build:preview` still use Astro for drafts. Never deploy preview output.

## Build

Use Node 22.23.4 or newer, Clang 16+ and `npm ci`. On Linux x86-64 the release build downloads the official Blood 0.0.25 archive with curl, checks its pinned SHA-256 before extraction with tar, and caches the toolchain in `blood/.cache/`. Other hosts require [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25) on PATH. The compiler is pre-alpha. Review compiler and digest upgrades together.

The production build renders into a fresh directory and checks the HTML before replacing the root `dist/`. Previous generated output is moved aside inside the ignored local build cache, never overlaid onto the new site. A successful production build keeps that one previous output and removes older `site-*` stages, except the stage referenced by `blood/dist`. Failed stages are removed; if restoring the prior output fails, its stage is retained for recovery. Builds use `blood/.cache/build.lock` to prevent overlapping builds from interfering; if a build is forcibly terminated, remove the stale lock directory before retrying. Only the resulting root `dist/` belongs in the release. See [DEPLOY.md](../DEPLOY.md) for the artifact gate and rollback.

With Blood on PATH, `node blood/build.mjs` without flags produces a separate local comparison under `blood/dist` with a prototype marker. Run `(cd blood/site && blood check && blood test && blood lint)` for native checks. Run `node --test blood/tests/content.test.mjs` for the publication and MDX adapter tests.

## Trace an article

1. `content.mjs` filters drafts, pairs the English and Vietnamese files by topic, and converts the supported subset of trusted MDX without evaluating expressions. The adapter rejects public posts until a writing route is implemented.
2. `assets.mjs` uses Vite and the Astro compiler to bundle the existing browser scripts, images and styles. It embeds the compiled homepage stylesheet to avoid blocking early terrain requests. This costs about 18 KB more on visits with cached assets and fresh HTML.
3. `site/main.blood` decodes the build record. `site/layout.blood` handles navigation and escaping. `site/series.blood` renders both languages on one page and emits a single feed entry. The file writer uses atomic replacement without per-file durability flushes for rebuildable output only.

The Blood templates and Astro preview markup are separate. Keep them in sync. To compare against Astro in a dedicated checkout, first build the Astro control with `node scripts/assert-release-env.mjs && node_modules/.bin/astro build`. Then run `node blood/build.mjs`, `node blood/tests/parity.mjs --capture` once, and `node blood/tests/parity.mjs` for comparisons. Do not use `npm run build` as the reference: that would compare Blood to itself.
