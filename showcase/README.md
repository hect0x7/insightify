# Real-World Showcase / 真实开源项目实测示例

[English README](../README.md) · [简体中文 README](../README.zh-CN.md) · [Agent Skill Guide (`SKILL.md`)](../SKILL.md)

Four real-world open-source repositories analyzed blind from source code using [`SKILL.md`](../SKILL.md). Each spec links directly to verified upstream source lines, uses sanitized synthetic IDs, passes `insightify validate` with zero warnings, and compiles into a standalone interactive HTML sequence diagram (specs use Chinese domain labels with live `EN / 中文` and Light/Dark UI switching).

以下 4 个示例均由 AI Agent 直接依据 [`SKILL.md`](../SKILL.md) 盲测真实开源仓库源码生成，包含真实代码行链接与脱敏合成数据，全部通过 `insightify validate` 零警告校验，可直接渲染为独立交互式 HTML 时序图。

## Render Locally (From a Repository Clone)

The `showcase/*.json` files live in this repository and are not bundled inside the npm package. Run these commands from a local clone of `hect0x7/insightify`:

```bash
# From a local clone using npx
npx github:hect0x7/insightify render showcase/<name>.json --open

# Or using the local build (after npm install && npm run build)
node dist/cli.js render showcase/<name>.json --open
```

## Overview

| Project | Real Flow & Failure Modes Captured | Scale | Spec |
| --- | --- | --- | --- |
| [JMComic-Crawler-Python](https://github.com/hect0x7/JMComic-Crawler-Python) | Multi-domain failover, AES-ECB decryption, empty-images validation retry, isolated CDN failover, MD5 slice descrambling & partial-failure escalation | 6 lanes · 5 phases · 18 events · 6 diagnostics | [`jmcomic-crawler-python.json`](jmcomic-crawler-python.json) |
| [JMComic-APK](https://github.com/hect0x7/JMComic-APK) | 2-hour GitHub Actions release polling (`v2.1.12 -> v2.1.13`), dual-mirror failover, Release-before-Commit tag drift audit & idempotent next-cycle skip | 6 lanes · 5 phases · 15 events · 4 diagnostics | [`jmcomic-apk.json`](jmcomic-apk.json) |
| [jm-view-server](https://github.com/hect0x7/jm-view-server) | Anti-DNS-rebinding `Origin`/`Host` gate (HTTP 403), Gzip HTML rendering, LRU WebP thumbnail fallback, `ReadableStream` retry & HTTP 409 sync recovery | 5 lanes · 4 phases · 17 events · 5 diagnostics | [`jm-view-server.json`](jm-view-server.json) |
| [jmcomic-ai](https://github.com/hect0x7/jmcomic-ai) | Preflight `img2pdf` fallback, daemonless worker OS file-lock lease, `ExportFailed` artifact verification, cooperative cancellation & cached selective retry | 5 lanes · 4 phases · 16 events · 4 diagnostics | [`jmcomic-ai.json`](jmcomic-ai.json) |

---

## 1. [JMComic-Crawler-Python](https://github.com/hect0x7/JMComic-Crawler-Python)

**Spec:** [`jmcomic-crawler-python.json`](jmcomic-crawler-python.json) · **Scale:** 6 participants, 5 phases, 18 events, 6 diagnostics · **Outcome:** 47/48 pages descrambled and archived; 1 page retry-exhausted (`PartialDownloadFailedException`)

![JMComic-Crawler-Python interactive sequence diagram](../assets/showcase/jmcomic-crawler-python.png)

<p align="center">
  <sub>
    Full-width sequence diagram of <code>download_album('422866')</code>: API HTTP 524 failover, AES-ECB decryption, empty-images dirty-response guard, isolated CDN failover, and <code>ZipPlugin</code> archival.
  </sub>
</p>

Captures the full `download_album('422866')` pipeline across `JmDownloader`, `JmApiClient`, mobile API nodes, image CDNs, and `ZipPlugin`:

- **Bootstrap & Domain Routing**: Context initialization, dynamic domain discovery, failure-rate domain sorting, and `APP_VERSION` alignment.
- **API Failover & AES-ECB Decryption**: Primary API node HTTP 524 timeout fails over to a healthy node, followed by MD5 key derivation and AES-ECB payload decryption.
- **Silent Dirty-Response Guard**: `validate_api_resp_for_retry()` catches an HTTP 200 `/chapter` response with an empty `images` list and sinks the retry inside the API layer, paired with `SCRAMBLE_CACHE` lookup.
- **Isolated CDN Failover & Descrambling**: Image CDN HTTP 502 errors increment `_image_domain_fail_count` independently of API domain routing; valid pages run `JmImageTool.get_num()` MD5 vertical-slice descrambling while one retry-exhausted page is isolated by `@catch_exception`.
- **Plugin Archive & Escalation**: `after_album` invokes `ZipPlugin` safely (`safe=True`), records artifacts in `DownloadManifest`, and surfaces `PartialDownloadFailedException` via `raise_if_has_exception()`.

```bash
# Run from a local clone of this repository:
npx github:hect0x7/insightify render showcase/jmcomic-crawler-python.json --open
# Or with local build: node dist/cli.js render showcase/jmcomic-crawler-python.json --open
```

---

## 2. [JMComic-APK](https://github.com/hect0x7/JMComic-APK)

**Spec:** [`jmcomic-apk.json`](jmcomic-apk.json) · **Scale:** 6 participants, 5 phases, 15 events, 4 diagnostics · **Outcome:** `v2.1.13` released after mirror failover, with 2 workflow drift warnings and clean next-cycle skip

![JMComic-APK interactive sequence diagram](../assets/showcase/jmcomic-apk.png)

<p align="center">
  <sub>
    Full-width sequence diagram of the 2-hour GitHub Actions pipeline: <code>v2.1.12 -> v2.1.13</code> detection, primary mirror 503 failover, Release-before-Commit tag drift audit, and next-cycle idempotent skip.
  </sub>
</p>

Traces the real `v2.1.12 -> v2.1.13` automated GitHub Actions release pipeline (`auto_release.yml` + `main.py` + `op.yml`):

- **Scheduled Bootstrap**: 2-hour cron trigger (`0 */2 * * *`), repository checkout, Python dependency setup, cookie-less `JmApiClient` init, and HTML mirror configuration.
- **Version Gate**: `JmApiClient.setting()` fetches remote metadata, normalizes download paths via `get_download_path()`, compares versions via `JmcomicText.compare_versions()`, and writes `$GITHUB_OUTPUT`.
- **Dual-Mirror Failover**: Primary HTML mirror fails with 503/timeout and automatically fails over to the secondary mirror configured in `op.yml` to save the APK and update `APK_VERSION.txt`.
- **Release & Commit Drift Audit**: `softprops/action-gh-release@v1` runs before `git commit`, leaving release tag `2.1.13` pointing at the pre-bump commit while `git push` omits `--tags` so the local annotated tag stays unpushed.
- **Next-Cycle Idempotent Skip**: The `+2h` run observes `compare_versions("2.1.13", "2.1.13") == 0` and skips cleanly with `found_new=false`.

```bash
# Run from a local clone of this repository:
npx github:hect0x7/insightify render showcase/jmcomic-apk.json --open
# Or with local build: node dist/cli.js render showcase/jmcomic-apk.json --open
```

---

## 3. [jm-view-server](https://github.com/hect0x7/jm-view-server)

**Spec:** [`jm-view-server.json`](jm-view-server.json) · **Scale:** 5 participants, 4 phases, 17 events, 5 diagnostics · **Outcome:** Security probe blocked (403), media degradation self-healed, and sync converged atomically at `revision 14`

![jm-view-server interactive sequence diagram](../assets/showcase/jm-view-server.png)

<p align="center">
  <sub>
    Full-width sequence diagram of LAN reader requests: DNS-rebinding HTTP 403 block, Gzip HTML rendering, Pillow thumbnail fallback, <code>ReadableStream</code> retry, and HTTP 409 optimistic-lock convergence.
  </sub>
</p>

Traces mobile LAN reading, security gating, media fallback, and cross-device progress synchronization in `jm-view-server` (`v0.3.13`):

- **Origin & Host Security Gate**: `_validate_request_origin` rejects an external DNS-rebinding probe (`rebind.example`) with HTTP 403 (`CWE-346`), then allows `library.local:8080` to establish a signed session cookie.
- **Directory Indexing & Gzip HTML**: `FileManager` groups and naturally sorts album chapters, precomputes the next chapter, and `finalize_response` gzips HTML payloads (`>= 1024 B`) to avoid mobile Chrome `ERR_CONTENT_LENGTH_MISMATCH`.
- **Thumbnail Fallback & Streaming Retry**: LRU WebP cache miss and `ETag` 304 revalidation, Pillow decode failure gracefully falling back to `send_from_directory` for images, and `ReadableStream` byte verification recovering from `LengthMismatch` via exponential backoff.
- **Optimistic-Lock Sync Convergence**: Debounced progress write hits HTTP 409 `SyncConflictError` (`base_revision: 12` vs server `13`), discards stale pending writes to avoid state resurrection, refreshes to `rev 13`, and commits `rev 14` atomically via `NamedTemporaryFile + fsync + os.replace`.

```bash
# Run from a local clone of this repository:
npx github:hect0x7/insightify render showcase/jm-view-server.json --open
# Or with local build: node dist/cli.js render showcase/jm-view-server.json --open
```

---

## 4. [jmcomic-ai](https://github.com/hect0x7/jmcomic-ai)

**Spec:** [`jmcomic-ai.json`](jmcomic-ai.json) · **Scale:** 5 participants, 4 phases, 16 events, 4 diagnostics · **Outcome:** Recovered after cancellation and selective retry (`3 / 3` targets delivered with 18 cached images reused)

![jmcomic-ai interactive sequence diagram](../assets/showcase/jmcomic-ai.png)

<p align="center">
  <sub>
    Full-width sequence diagram of the <code>jmai</code> batch runtime: <code>img2pdf</code> preflight fallback, daemonless OS file-lock lease, <code>ExportFailed</code> verification, cooperative cancel, and cached selective retry.
  </sub>
</p>

Traces the `jmai` CLI, daemonless background worker, `TaskStore` OS file-lock lease, and `JmSyncRuntime` batch download state machine (`v0.1.11`):

- **Preflight & Dependency Gate**: Inspects targets and catches missing `img2pdf` upfront before downgrading export format to ZIP.
- **Daemonless Spawn & OS Lease Handshake**: `TaskStore.reserve()` atomically writes `0o600` request metadata (storing only `option_path`, never credentials); the detached worker acquires an OS file lock (`flock` / `msvcrt.locking`), freezes the option snapshot, and publishes `.ready.json`.
- **Bounded Execution, Export Verification & Cooperative Cancel**: One target finishes while the second triggers `ExportFailed` when expected ZIP output is missing; `jmai task cancel` writes `.cancel.json`, the worker's 250 ms control poll raises `DownloadCancelledException`, preserves settled records, drains pending work as `unfinished`, and releases `TaskLease` in `finally`.
- **Selective Retry with Cache Reuse**: `jmai task retry` skips the completed target, launches a new batch only for `unfinished_ids`, reuses 18 cached images to build the missing ZIP, and delivers all 3 targets.

```bash
# Run from a local clone of this repository:
npx github:hect0x7/insightify render showcase/jmcomic-ai.json --open
# Or with local build: node dist/cli.js render showcase/jmcomic-ai.json --open
```
