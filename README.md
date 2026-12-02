<div align="center">

# Insightify

**Turn system traces, API workflows, and AI agent runs into interactive, single-file HTML sequence diagrams.**

English · [简体中文](README.zh-CN.md)

[![CI](https://github.com/hect0x7/insightify/actions/workflows/ci.yml/badge.svg)](https://github.com/hect0x7/insightify/actions/workflows/ci.yml) [![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

</div>

<p align="center">
  <img src="assets/demo-preview.gif" alt="Insightify interactive sequence diagram walkthrough" width="840" />
  <br />
  <sub><a href="assets/demo.mp4">Watch full HD walkthrough (MP4)</a></sub>
</p>

Try a built-in incident trace in your browser:

```bash
npx github:hect0x7/insightify demo
```

## Highlights

- **One-click error jump** — grouped diagnostics surface failures, timeouts, and retries, then jump straight to the step.
- **Highlighted JSON payloads** — side-by-side input and output panels automatically mark failing fields in red.
- **Focus, search, and timeline** — isolate a single participant lane, filter across labels and payloads, or scan chronologically.
- **Live themes and language** — switch Light/Dark and English/Chinese inside the page with no rebuild.
- **Single portable `.html` file** — zero server or runtime dependencies; attach directly to PRs, issues, or postmortems.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.png" />
  <img alt="Insightify interactive sequence diagram" src="assets/hero-light.png" />
</picture>

<p align="center">
  <sub>
    Adapts automatically to GitHub Light &amp; Dark themes · Close-ups:
    <a href="assets/issue-locate-focus.png">Diagnostics jump</a> ·
    <a href="assets/detail-io-highlight.png">Payload highlights</a> ·
    <a href="assets/hero-zh.png">中文 UI</a> ·
    <a href="assets/playground.png">Playground</a>
  </sub>
</p>

## Quick Start

### Use with an AI Agent

Install the Agent Skill once for Claude Code, Codex, Cursor, or Antigravity, or point your assistant at [`SKILL.md`](SKILL.md):

```bash
npx skills add hect0x7/insightify
```

Then ask in plain language against a repository, log export, or trace:

> *"Trace the checkout flow from `OrderController` to `PaymentClient` in this repo and generate an interactive Insightify HTML diagram."*

### Render from JSON or TypeScript

Scaffold a starter spec and render it to a standalone HTML file:

```bash
npx github:hect0x7/insightify init trace.json
npx github:hect0x7/insightify render trace.json --open
```

Only five fields are required — see [`schemas/sequence.schema.json`](schemas/sequence.schema.json) and [`SKILL.md`](SKILL.md) for optional phases, payloads, and diagnostics.

Or install with `npm install github:hect0x7/insightify` and compile in Node.js or TypeScript:

```ts
import { readFileSync } from 'node:fs';
import { compile } from '@hect0x7/insightify';

const spec = JSON.parse(readFileSync('trace.json', 'utf8'));
const { valid, html } = compile(spec, { theme: 'auto', locale: 'en' });
```

## Examples & Showcase

Open any bundled scenario with `npx github:hect0x7/insightify demo <name>`:

| Example | Scenario |
| --- | --- |
| [`microservices-incident`](examples/microservices-incident.json) | Checkout timeout, pool exhaustion, retry storm, and circuit breaker |
| [`multi-agent-workflow`](examples/multi-agent-workflow.json) | Agent planning, tool calls, quota guardrail, and approval escalation |
| [`oauth-webhook-flow`](examples/oauth-webhook-flow.json) | OAuth2 PKCE sign-in, billing checkout, and webhook key-rotation recovery |
| [`cicd-pipeline-failure`](examples/cicd-pipeline-failure.json) | Canary rollout error-budget burn and automated Helm rollback |
| [`cache-fallback-zh`](examples/cache-fallback-zh.json) | Minimal Chinese cache-miss and slow-query trace with derived metrics |

![JMComic-Crawler-Python interactive sequence diagram](assets/showcase/jmcomic-crawler-python.png)

<p align="center">
  <sub>
    Featured real-world trace from <a href="https://github.com/hect0x7/JMComic-Crawler-Python">JMComic-Crawler-Python</a> —
    browse all 4 source-analyzed open-source repositories in <a href="showcase/README.md"><code>showcase/README.md</code></a>.
  </sub>
</p>

## CLI & Docs

Run via `npx github:hect0x7/insightify <command>` or install globally with `npm install -g github:hect0x7/insightify`.

| Command | Purpose |
| --- | --- |
| `insightify demo [--list \| name]` | Open the flagship demo (or a named example) |
| `insightify render <file.json>` | Compile a sequence spec into standalone HTML |
| `insightify validate <file.json>` | Validate schema and participant references |
| `insightify init [out.json]` | Generate a minimal starter spec |

Run `insightify <command> --help` for all options.

- [`SKILL.md`](SKILL.md) — progressive authoring guide and AI agent workflow
- [`showcase/README.md`](showcase/README.md) — 4 real open-source repositories analyzed from source
- [`schemas/sequence.schema.json`](schemas/sequence.schema.json) — Draft 2020-12 JSON Schema for editor autocomplete
- [`playground/`](playground/) — browser JSON editor with live preview; see [`CONTRIBUTING.md`](CONTRIBUTING.md#development-setup) for local setup
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — development setup, testing, and PR checklist
- [`LICENSE`](LICENSE) — MIT
