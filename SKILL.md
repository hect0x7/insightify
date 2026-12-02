---
name: insightify
description: Compile structured sequence JSON specs into self-contained, interactive HTML diagrams with KPI metrics, grouped diagnostics, one-click node location, JSON error-field highlighting, and bilingual EN/中文 UI. Use when visualizing or investigating distributed traces, microservices incidents, multi-agent runs, OAuth/webhook flows, CI/CD pipelines, or API call chains.
---

# Insightify Agent Skill

Use `@hect0x7/insightify` (CLI binary: `insightify`) to turn raw logs, traces, source code, or incident timelines into a validated JSON specification and compile it into a self-contained, interactive HTML diagram.

## Workflow

Follow these four steps in order whenever producing a sequence diagram:

### 1. Gather Evidence

Inspect the target repository, logs, OpenTelemetry traces, CI output, or API captures to collect:
- **Participants**: Services, agents, queues, browsers, or databases (`min 2`).
- **Chronological Events**: Requests, RPC/tool calls, internal lifecycle checks, and aborts/terminations (`min 1`, `max 10000`).
- **Diagnostics**: Failures, timeouts, retries, queueing delays, policy evaluations, and request/response payloads.

Redact credentials, bearer tokens, private keys, and personal data before embedding payloads in the spec.

### 2. Author the Sequence JSON Spec

Write a UTF-8 JSON file conforming strictly to [`schemas/sequence.schema.json`](schemas/sequence.schema.json) (leading UTF-8 BOM is handled automatically).

- Every object enforces `additionalProperties: false` — do not invent ad-hoc keys.
- For editor autocompletion and validation in user projects, set `"$schema"` to:
  - `"./node_modules/@hect0x7/insightify/schemas/sequence.schema.json"` when installed locally (recommended), or
  - `"https://raw.githubusercontent.com/hect0x7/insightify/main/schemas/sequence.schema.json"` (when the repository is public).
- Start with the minimal required structure (Layer 1 below) and add richer diagnostic blocks only where evidence supports them.

### 3. Validate Strictly

Always validate before compiling:

```bash
insightify validate trace.json --json
```

> If `insightify` is not on `PATH`, install once with `npm install -g github:hect0x7/insightify` (fastest for repeated runs), or fall back to `npx github:hect0x7/insightify <cmd>` (or `node dist/cli.js <cmd>` inside a local clone).

If validation fails (exit code `1`), fix each reported diagnostic using its `code`, JSON Pointer `path`, and `hint`, then re-run `validate` until exit code `0`.

`validate --json` always emits the same 4-key payload (both when valid and on validation or I/O errors), so scripts can inspect `res.warnings.length` without undefined checks:

```json
{
  "valid": true,
  "file": "trace.json",
  "errors": [],
  "warnings": []
}
```

Each entry in `errors[]` and `warnings[]` has shape `{ code, path, message, hint? }`. Exit code is `0` when `valid` is `true` (warnings alone do not fail validation) and `1` when `valid` is `false` (including `E_IO` if the input file cannot be read).

| Code | Severity | Meaning |
| --- | --- | --- |
| `E_IO` | Error | Input file could not be read (`validate --json` CLI error) |
| `E_INVALID_JSON` | Error | Malformed JSON syntax |
| `E_REQUIRED` | Error | Missing required root or nested property |
| `E_UNKNOWN_PROP` | Error | Unrecognized key rejected by strict schema |
| `E_INVALID_TYPE` | Error | Value does not match expected JSON type or array minimum length |
| `E_INVALID_ENUM` | Error | Value not in allowed enum set |
| `E_INVALID_FORMAT` | Error | Invalid color (`#rgb`/`#rrggbb`), strict ISO-8601 timestamp or numeric timestamp bounds (`0..8640000000000000`), `events` count exceeding `10000`, ID whitespace/length (`<= 128` code points), empty/non-contiguous segment range, or blank string |
| `E_REF_NOT_FOUND` | Error | Broken participant, segment, or event ID reference |
| `E_DUPLICATE_ID` | Error | Duplicate `id` in `participants`, `segments`, `events`, or `issues` |
| `E_URL_PROTOCOL` | Error | Unsafe URL (only lowercase `http://` or `https://` without leading/trailing spaces, backslashes, or embedded credentials) |
| `W_EPOCH_SECONDS` | Warning | Numeric timestamp `< 1e11` looks like epoch seconds instead of epoch milliseconds |
| `W_SEGMENT_OVERLAP` | Warning | Two segments partially cross/overlap in post-order event indices |

### 4. Compile to Standalone HTML

```bash
insightify render trace.json -o trace.html
```

Common options:
- `-o, --out <file>` — Output HTML file path (use `-` for stdout).
- `--skin clean|studio` — Choose visual skin (`clean` default, or `studio` blueprint grid).
- `--theme light|dark|auto` — Override initial color theme (`auto` follows system preference and guards against forced-dark inversion).
- `--locale en|zh` — Override initial UI language (both `en` and `zh` remain switchable live inside the output HTML).
- `--embedded` — Omit standalone top header chrome for iframe or web-app embedding.
- `--parent-origin <url>` — Trusted parent origin (`http://` or `https://`) for origin-locked `postMessage` bridging when `--embedded` is enabled.
- `--no-interactive` — Render static HTML without client-side scripts.
- `--title <text>` — Override HTML document `<title>`.
- `--open` — Open the generated HTML in the default browser.

Verify exit code `0` and inspect the output file path before reporting completion.

---

## Progressive Schema Cheat Sheet

### Layer 1: Minimal Spec (~20 lines)

A minimal spec validates cleanly and automatically generates KPI metrics, participant colors/stats, timeline entries, and issue grouping for `status: "error"` or `kind: "termination"` events.

```json
{
  "schemaVersion": "1.0",
  "diagramType": "sequence",
  "meta": {
    "title": "Checkout Timeout Trace"
  },
  "participants": [
    { "id": "api", "label": "API Gateway" },
    { "id": "pay", "label": "Payment Service" }
  ],
  "events": [
    {
      "id": "e1",
      "from": "api",
      "to": "pay",
      "kind": "call",
      "label": "AuthorizeCharge ($99.00)",
      "status": "error",
      "durationMs": 5004
    }
  ]
}
```

### Layer 2: Overview, Grouping & Diagnostics

Add top-level context as needed (all objects enforce `additionalProperties: false`):
- **`meta`**: `{ title, subtitle?, locale?: "en" | "zh", theme?: "light" | "dark" | "auto", generatedAt?: ISO-8601 | epochMs, source?, tags?: string[] }` (`title` required; offsetless ISO-8601 defaults to UTC `Z`; epoch ms `0..8640000000000000`).
- **`header`**:
  - `identities[]`: `{ label, value, href?, copyable?: boolean, relatedHref?, relatedLabel? }` (`copyable` defaults to `true`).
  - `links[]`: `{ label, href, icon? }` (`icon`: `external | logs | trace | repo | docs | alert | link`; no `title`).
  - `verdict`: `{ label, category?, status?, tone?, summary?, code? }`.
    - **Visual placement**: `label` is the small KPI caption in the overview strip; `category` is the primary visible pill/headline (falling back to `status`, then `label`); `status` (free-text pill — not `event.status` enum), `code`, and `summary` live inside the verdict popover (`?` / hover).
- **`metrics[]`**: `{ label, value: string | number, unit?, tooltip?, tone? }` (overrides auto-derived KPI cards when supplied; omit to use localized auto-derived metrics).
- **`participants[]`**: `{ id, label, sublabel?, color?, status?, description? }` (`color` must be `#rgb` or `#rrggbb` with no surrounding whitespace; `status` is free text, not `event.status` enum).
- **`segments[]`**: `{ id, label, owner?, eventIds?: string[], fromEventId?, toEventId?, links?: [{ label, href, title? }], tone? }`.
  - **3-way binding**: Member events are the **union** of `eventIds`, the inclusive `fromEventId`..`toEventId` range, and any events with `event.segmentId === segment.id`. Combining them (for example `fromEventId`+`toEventId` alongside `event.segmentId`) is valid as long as the union has ≥ 1 event and forms a contiguous index range after chronological ordering. Disjoint or strictly nested segments are clean; partial boundary crossings emit `W_SEGMENT_OVERLAP`.
- **`issues[]`**: `{ id, kind, source, actor?, message, eventId?, timestamp?, durationMs?, detail? }` (`kind`: `error | warning | termination | inefficiency`).
  - **Auto-extraction & deduplication**: Events with `status: "error"` or `kind: "termination"` automatically populate Issues unless an explicit `issues[]` entry already covers the same `(eventId, kind)` pair (so adding a custom issue for an error/termination event will not create a duplicate row). Repeated occurrences sharing `(kind, actor, source, message)` are automatically grouped with individual **Locate** jumps.

### Layer 3: Rich Events & Detail Inspector (`events[]`)

Each event supports:
- Required: `id`, `from`, `to` (`from === to` allowed for self-calls/lifecycle/termination), `kind`, `label`.
- Visual & timing: `summary?`, `timestamp?`, `durationMs?`, `segmentId?`, `style?`, `display?`, `status?`.
- `badges[]`: `{ text, tone?, icon?, tooltip? }` (**`text` is required — not `label`**).
- `thumbnails[]`: `{ url, alt?, href? }` (`http://` or `https://` URLs without embedded credentials).
- `timeline`: `{ include?: boolean, role?: "left" | "right" | "system", speaker?, body? }`.
- `detail`: Composable blocks rendered inside the click-to-inspect `<dialog>`:
  - Header: `kicker?`, `heading?`, `statusLabel?`, `description?` (1-line clamped, expandable).
  - `quote`: `{ label?, text }`.
  - `termination`: `{ title, reason, rawCode? }`.
  - `fields[]`: `{ label, value: string, wide?: boolean }` (**`value` is `string`-only**, unlike `metrics[].value`).
  - `markdown`: Structured headings, bullet/ordered lists, `**bold**`, and `` `inline code` ``.
  - `steps[]`: Decision/workflow cards `{ kind, badge?, label?, text, meta?, items?: [{ label, value: string }] }` (**`items[].value` is `string`-only**).
    - `kind` semantics: `condition` (guard/gate predicate), `branch` (taken path or fallback), `action` (concrete op/RPC/write), `switch` (workflow/state/route transition or failover), `note` (explanatory or audit note), `resource` (referenced config, file, commit, or artifact).
  - `io`: `{ inputLabel?, outputLabel?, input?, output?, highlights?: [{ path: string, value?: string | number | boolean | null, reason?: boolean, message?: string }] }`.
    - `highlights[].path`: **Dot notation recommended** relative to root JSON output (for example `"error.code"` or `"items.0.status"`); bracket array indices (for example `"items[0].status"`) are also accepted and normalized identically at runtime (no leading `$.`; object keys containing literal `.` cannot be addressed).
    - `highlights[].reason?: boolean` marks the failure-reason field (**boolean, not a string**); put custom tooltip text in `message?: string`.
    - Optional `value` must be a JSON primitive (`string | number | boolean | null`).
    - Envelope failure fields (`success: false`, `ok: false`, `status: "failed" | "error" | "timeout"`, `error`, `errorMessage`, including top-level arrays) are also auto-highlighted.
  - `callout`: `{ title, status?, body, tone? }` (`status` is free text, not `event.status` enum).
  - `raw`: `{ label?, content }`.
  - `images[]`: `{ url, alt?, href? }` (`http://` or `https://` URLs without embedded credentials).
  - `links[]`: `{ label, href }` only (neither `icon` nor `title`).

### Strict-Schema Comparison & Type Reminders

The three `links[]` arrays have distinct allowed keys under `additionalProperties: false`:

| Location | Allowed Keys | Notes |
| --- | --- | --- |
| `header.links[]` | `{ label, href, icon? }` | Accepts `icon` enum; **no `title`** |
| `segments[].links[]` | `{ label, href, title? }` | Accepts `title` tooltip string; **no `icon`** |
| `detail.links[]` | `{ label, href }` | **Neither `icon` nor `title`** |

Common type traps to avoid:
- `detail.fields[].value` and `detail.steps[].items[].value` are **`string`-only** (unlike `metrics[].value`, which allows `string | number`).
- `participants[].status`, `header.verdict.status`, and `detail.callout.status` are **free-text strings** (not `event.status` enums).
- `events[].badges[]` requires **`text`** (not `label`); `io.highlights[].reason` is **`boolean`** (not a string — use `message`).

### Worked Layer 2+3 Example

```json
{
  "schemaVersion": "1.0",
  "diagramType": "sequence",
  "meta": { "title": "Payment Retry Trace", "locale": "en" },
  "header": {
    "verdict": {
      "label": "Outcome", "category": "Primary Timeout", "status": "Recovered",
      "tone": "warning", "code": "UPSTREAM_504", "summary": "Primary timed out; fallback succeeded."
    }
  },
  "participants": [
    { "id": "api", "label": "API Gateway", "status": "Healthy" },
    { "id": "pay", "label": "Payment Service" }
  ],
  "segments": [
    {
      "id": "seg-charge", "label": "Charge Attempt", "owner": "pay", "fromEventId": "e1", "toEventId": "e2",
      "links": [{ "label": "Runbook", "href": "https://example.com/runbook", "title": "Retry SOP" }]
    }
  ],
  "events": [
    {
      "id": "e1", "from": "api", "to": "pay", "kind": "call", "style": "tool", "label": "Charge #1 (primary)", "status": "error", "durationMs": 3005,
      "badges": [{ "text": "504", "tone": "error", "icon": "alert" }],
      "timeline": { "include": true, "role": "right", "speaker": "API", "body": "Primary charge timed out." },
      "detail": {
        "steps": [{ "kind": "condition", "text": "Retry budget > 0", "items": [{ "label": "Attempt", "value": "1/2" }] }],
        "io": {
          "output": { "ok": false, "items": [{ "status": "timeout", "msg": "Gateway deadline" }] },
          "highlights": [{ "path": "items.0.status", "value": "timeout", "reason": true, "message": "Upstream timeout" }]
        }
      }
    },
    { "id": "e2", "from": "api", "to": "pay", "kind": "call", "label": "Charge #2 (fallback)", "status": "ok", "durationMs": 142 }
  ],
  "issues": [
    { "id": "iss-1", "kind": "error", "source": "Primary Gateway", "eventId": "e1", "message": "504 timeout on primary" }
  ]
}
```

### Enum Reference

| Field | Allowed Values |
| --- | --- |
| `tone` | `neutral`, `info`, `success`, `warning`, `error` |
| `header.links[].icon` | `external`, `logs`, `trace`, `repo`, `docs`, `alert`, `link` |
| `event.kind` | `message`, `call`, `lifecycle`, `termination` |
| `event.style` | `default`, `emphasis`, `tool`, `dashed` |
| `event.display` | `card`, `inline` (click-to-expand prose in place), `dot` (compact lifecycle marker) |
| `event.status` | `ok`, `error`, `warning`, `pending`, `muted` |
| `badge.icon` | `clock`, `alert`, `retry`, `check`, `info` |
| `timeline.role` | `left`, `right`, `system` |
| `step.kind` | `condition` (guard/gate), `branch` (path/fallback), `action` (op/RPC), `switch` (route/state shift), `note` (annotation), `resource` (file/config ref) |
| `issue.kind` | `error`, `warning`, `termination`, `inefficiency` |

## Authoring Tips

- Use `kind: "call"` + `style: "tool"` for synchronous RPCs, DB queries, and agent tool invocations (renders bidirectional request/return arrows).
- Use `display: "inline"` for user prompts, long HTTP summaries, or final notifications that benefit from in-place click-to-expand prose.
- Use `display: "dot"` for lightweight ingress/checkpoint lifecycle markers so high-signal cards stand out.
- Use `kind: "termination"` for circuit-breaker aborts, guardrail escalations, or automated rollbacks — these automatically populate the Issues popover with one-click **Locate** navigation.
- Keep card `label` concise and put secondary context into `summary` and `detail`.
- Browse built-in examples in [`examples/`](examples/) (`insightify demo --list`) for complete reference patterns, including [`examples/cache-fallback-zh.json`](examples/cache-fallback-zh.json) for minimal auto-metrics + epoch-ms + Chinese output.
