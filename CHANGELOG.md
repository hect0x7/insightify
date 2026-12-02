# Changelog

All notable changes to `@hect0x7/insightify` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.1] - 2026-12-02

### Added
- **Visual Skins (`Clean` & `Studio`)**: Added `--skin clean|studio` CLI flag and `RenderOptions.skin` API option (`clean` default, `studio` blueprint grid), plus a unified Header `⚙ Settings` popover consolidating Style, Theme, and Language controls.

### Changed
- **Sequence Layout Proportions**: Improved shared sequence layout geometry with snug content-fit card widths (zero arrow overhang), flush card-to-arrow anchoring, compact participant headers, slim unidirectional arrowheads, and compact U-loop-free self-event cards.
- **Default Viewport Fit**: Standalone rendered pages now automatically fit-to-width on initial load.

### Fixed
- **Forced-Dark Light Mode Guard**: Enforced `color-scheme: only light` and live `<meta name="color-scheme">` synchronization when Light mode is explicitly selected under Chrome Force Dark.

## [0.1.0] - 2026-12-02

### Added
- **Strict Sequence IR & JSON Schema (`schemas/sequence.schema.json`)**: Draft 2020-12 schema supporting progressive disclosure from minimal 20-line specs up to full diagnostic traces with identities, verdicts, KPI metrics, grouped segments, rich event details, decision steps, JSON IO error-field highlights, timeline entries, and explicit issues.
- **Zero-Dependency Validator & Normalizer (`src/schema/`, `src/normalize/`)**: Deterministic browser- and Node-compatible ESM validator with UTF-8 BOM support, strict ISO-8601 UTC normalization, stable error codes (`E_INVALID_JSON`, `E_REQUIRED`, `E_UNKNOWN_PROP`, `E_INVALID_TYPE`, `E_INVALID_ENUM`, `E_INVALID_FORMAT`, `E_REF_NOT_FOUND`, `E_DUPLICATE_ID`, `E_URL_PROTOCOL`), non-fatal warnings (`W_EPOCH_SECONDS`, `W_SEGMENT_OVERLAP`), automatic KPI/participant/issue derivation, JSON failure envelope detection, and enum/URL/color sanitization.
- **Interactive Single-File HTML Compiler (`src/renderer/`)**: Self-contained HTML output (zero external runtime/CDN requests) with a compact 2-row top chrome and 3-layer HTML+SVG forced-dark-safe sequence canvas, in-diagram keyword search, zoom/pan controls, participant lane focus with animated lifeline, KPI & verdict popovers, grouped issues popover with one-click **Locate** navigation, click-to-expand inline detail inspection and `<dialog>` detail inspector with `<mark class="io-error-field">` highlighting, built-in chronological Timeline drawer, live `EN / 中文` switching with locale-aware duration formatting, 3-state `Auto / Dark / Light` theming with Chrome forced-dark safety, pristine-snapshot HTML download, and origin-checked embedded `postMessage` bridge (`parentOrigin`).
- **Scoped npm Package, CLI & SDK (`@hect0x7/insightify`)**: CLI binary `insightify` (`validate`, `render`, `init`, `demo`) with zero-argument `insightify demo` ergonomics (defaults to `microservices-incident` and auto-opens in the browser unless `-o`/`--out`, `--no-open`, or `INSIGHTIFY_NO_OPEN=1` is set) and pure ESM programmatic API (`validate`, `validateJson`, `normalize`, `renderHtml`, `compile`).
- **AI Agent Skill (`SKILL.md`)**: Agent-native specification authoring, validation, and compilation workflow compatible with Claude Code, Codex, Cursor, and Antigravity.
- **Cross-Domain Examples (`examples/`)**: Five bundled end-to-end specs covering microservices checkout postmortems, multi-agent cloud quota workflows, OAuth2 PKCE + webhook signature reconciliation, CI/CD canary rollback pipelines, and a minimal Chinese epoch-ms auto-metrics cache fallback trace.
- **Real-World Open-Source Showcase (`showcase/`)**: Four source-analyzed real-world repositories (`JMComic-Crawler-Python`, `JMComic-APK`, `jm-view-server`, and `jmcomic-ai`) authored with `SKILL.md`, linking to verified upstream source lines and passing zero-warning validation.
- **Static Browser Playground (`playground/`)**: GitHub Pages-ready single-bar embedded Playground with interactive JSON editor, live validator, drag-and-drop file loader, EN/中文 & theme toggles, live iframe preview, and standalone HTML download.
- **CI & Pages Workflows (`.github/workflows/`)**: Cross-platform (`ubuntu-latest` + `windows-latest`, Node 20 & 22) build, `node --test`, example validation, and `npm pack --dry-run` tarball verification, plus automated GitHub Pages deployment for the playground.

[Unreleased]: https://github.com/hect0x7/insightify/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/hect0x7/insightify/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/hect0x7/insightify/releases/tag/v0.1.0
