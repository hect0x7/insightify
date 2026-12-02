# Contributing to Insightify

Thank you for contributing to `@hect0x7/insightify`. This project prioritizes zero runtime dependencies, strict schema validation, deterministic offline HTML output, and clean cross-domain usability.

## Development Setup

Requirements:
- Node.js `>= 20.0.0` (Node 22+ recommended)
- npm

Clone and install development dependencies (`typescript` and `@types/node` only):

```bash
git clone https://github.com/hect0x7/insightify.git
cd insightify
npm install
npm test
```

`npm test` automatically runs `npm run build` via `pretest`. Before publishing, `prepublishOnly` runs `npm run typecheck && npm run build && npm test`.

Run the CLI directly from a local build:

```bash
node dist/cli.js demo
node dist/cli.js render examples/microservices-incident.json --open
```

Preview the local browser Playground after building:

```bash
npx serve .   # open http://localhost:3000/playground/
```

## Project Layout

- `schemas/sequence.schema.json` — Draft 2020-12 JSON Schema for Sequence Insight IR (`additionalProperties: false` everywhere).
- `src/types.ts` — TypeScript definitions for raw input specs, validation issues/warnings, and normalized render models.
- `src/schema/` — Zero-dependency strict validator matching the JSON Schema.
- `src/normalize/` — Deterministic normalizer (timestamps, segments, auto-metrics, issue grouping, JSON failure detection, timeline extraction).
- `src/i18n/` — English (`en`) and Simplified Chinese (`zh`) UI string dictionaries and pluralized formatters with key parity.
- `src/renderer/` — Single-file interactive HTML compiler (CSS-variable themed, light/dark/forced-dark safe, XSS-safe DOM construction).
- `src/index.ts` — Browser- and Node-compatible ESM SDK entry point (must remain free of `node:*` imports).
- `src/cli.ts` — Node.js CLI (`validate`, `render`, `init`, `demo`).
- `examples/` — Cross-domain example JSON specs validated in CI.
- `playground/` — Zero-build static browser playground importing `../dist/index.js`.
- `tests/` — Automated suite powered by `node:test` and `node:assert/strict`.
- `.github/workflows/` — Cross-platform CI (`ubuntu-latest` + `windows-latest`, Node 20 & 22) and GitHub Pages deployment for `playground/`.

## GitHub Pages Deployment

The static playground is deployed via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) (`workflow_dispatch` by default so private repositories without Pages do not produce failed push runs). To enable Pages in a public repository or fork:

1. Open **Settings → Pages → Build and deployment**.
2. Set **Source** to **GitHub Actions**.
3. Trigger the **Deploy Playground to GitHub Pages** workflow manually (or add `push: { branches: [main] }` to `pages.yml` once enabled).

## Engineering Guidelines

1. **Zero runtime dependencies**: Do not add packages to `dependencies` in `package.json`. Keep `src/index.ts`, `src/schema/`, `src/normalize/`, `src/i18n/`, and `src/renderer/` pure ES2022 without `node:*` imports so they run directly in modern browsers as well as Node.js.
2. **Schema-first changes**: Any change to the input IR must update `schemas/sequence.schema.json`, `src/types.ts`, `src/schema/validate.ts`, `SKILL.md`, and tests together.
3. **Security & offline integrity**:
   - Compiled HTML runtime (CSS, SVG, i18n, and client scripts) must make zero external CDN or font requests; only optional user-provided `http(s)` image URLs load externally.
   - Never inject untrusted spec fields via `innerHTML`. Construct DOM nodes safely (`createElement` / `textContent`), escape embedded JSON payloads (`<`, `>`, `&`, U+2028, U+2029), and whitelist enums/hex colors even on direct `renderHtml(normalize(spec))` calls.
   - Allow only lowercase `http://` and `https://` URLs without surrounding spaces, backslashes, or embedded credentials.
4. **Dark mode & forced-dark safety**: Drive all UI and SVG colors through CSS variables with `<meta name="color-scheme" content="light dark" />` and `@media (prefers-color-scheme: dark)`.
5. **Bilingual parity**: Every new UI string must be added to both `en` and `zh` in `src/i18n/messages.ts`.
6. **Domain neutrality & privacy**: Keep all examples, tests, docs, and fixtures 100% generic and free of proprietary systems, credentials, or local machine paths.

## Verification Checklist Before Opening a PR

```bash
npm run typecheck
npm run build
npm test
npm pack --dry-run
for f in examples/*.json; do node dist/cli.js validate "$f"; done
```

If you modify `src/renderer/` or `playground/`, also verify light, dark, and Chromium forced-dark rendering in a browser.
