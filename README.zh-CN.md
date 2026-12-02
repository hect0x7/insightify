<div align="center">

# Insightify

**把系统调用链、API 流程和 AI Agent 运行记录生成单文件交互式 HTML 时序图，双击即可排查。**

[English](README.md) · 简体中文

[![CI](https://github.com/hect0x7/insightify/actions/workflows/ci.yml/badge.svg)](https://github.com/hect0x7/insightify/actions/workflows/ci.yml) [![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

</div>

<p align="center">
  <img src="assets/demo-preview.gif" alt="Insightify 交互式时序图演示" width="840" />
  <br />
  <sub><a href="assets/demo.mp4">观看完整高清视频 (MP4)</a></sub>
</p>

一条命令在浏览器里打开内置的微服务故障示例：

```bash
npx github:hect0x7/insightify demo
```

## 核心特性

- **异常一键定位**：自动汇总失败、超时与重试步骤，点击即可直接跳到对应节点。
- **失败字段自动标红**：请求与响应报文并排展示，错误码与失败字段默认高亮。
- **聚焦、搜索与时间线**：按泳道隔离无关链路、全局检索步骤与报文，或按时间轴顺序通读。
- **实时切换主题与语言**：页面内直接切换明暗主题与中英文，无需重新生成。
- **单文件离线分享**：零服务端与运行时依赖，可直接附进 PR、Issue 或复盘文档双击打开。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-zh.png" />
  <img alt="Insightify 交互式时序图界面" src="assets/hero-zh.png" />
</picture>

<p align="center">
  <sub>
    自动适配 GitHub 明暗主题 · 细节预览：
    <a href="assets/issue-locate-focus.png">异常定位</a> ·
    <a href="assets/detail-io-highlight.png">报文标红</a> ·
    <a href="assets/hero-light.png">浅色英文</a> ·
    <a href="assets/playground.png">Playground</a>
  </sub>
</p>

## 快速上手

### 配合 AI 编程助手

支持 Claude Code、Codex、Cursor 与 Antigravity，安装一次 Skill 或直接读取 [`SKILL.md`](SKILL.md)：

```bash
npx skills add hect0x7/insightify
```

随后直接针对代码库、日志或链路记录提需求：

> *“梳理仓库里从 `OrderController` 到 `PaymentClient` 的下单链路，用 Insightify 生成交互式 HTML 时序图。”*

### 从 JSON 或 TypeScript 生成

初始化起步模板并渲染为独立 HTML 文件：

```bash
npx github:hect0x7/insightify init trace.json
npx github:hect0x7/insightify render trace.json --open
```

一份配置仅需 5 个必填字段；阶段分组、报文与诊断扩展见 [`schemas/sequence.schema.json`](schemas/sequence.schema.json) 和 [`SKILL.md`](SKILL.md)。

也可以通过 `npm install github:hect0x7/insightify` 安装后在 Node.js 或 TypeScript 中调用 SDK：

```ts
import { readFileSync } from 'node:fs';
import { compile } from '@hect0x7/insightify';

const spec = JSON.parse(readFileSync('trace.json', 'utf8'));
const { valid, html } = compile(spec, { theme: 'auto', locale: 'zh' });
```

## 示例与实战

运行 `npx github:hect0x7/insightify demo <名称>` 体验任意内置示例：

| 示例 | 场景说明 |
| --- | --- |
| [`microservices-incident`](examples/microservices-incident.json) | 结账超时、连接池打满、重试风暴与熔断排查 |
| [`multi-agent-workflow`](examples/multi-agent-workflow.json) | 多 Agent 规划、工具调用、配额护栏与人工审批 |
| [`oauth-webhook-flow`](examples/oauth-webhook-flow.json) | OAuth2 PKCE 登录、计费下单与 Webhook 密钥轮转恢复 |
| [`cicd-pipeline-failure`](examples/cicd-pipeline-failure.json) | 金丝雀发布错误预算耗尽与 Helm 自动回滚 |
| [`cache-fallback-zh`](examples/cache-fallback-zh.json) | 中文缓存未命中回源与慢查询排查 |

![JMComic-Crawler-Python 交互式时序图](assets/showcase/jmcomic-crawler-python.png)

<p align="center">
  <sub>
    真实开源仓库示例：<a href="https://github.com/hect0x7/JMComic-Crawler-Python">JMComic-Crawler-Python</a> ——
    全部 4 个源码实测案例见 <a href="showcase/README.md"><code>showcase/README.md</code></a>。
  </sub>
</p>

## 命令与文档

用 `npx github:hect0x7/insightify <命令>` 直接运行，或 `npm install -g github:hect0x7/insightify` 全局安装。

| 命令 | 说明 |
| --- | --- |
| `insightify demo [--list \| name]` | 打开旗舰示例（或指定示例） |
| `insightify render <file.json>` | 将时序规范编译为独立 HTML |
| `insightify validate <file.json>` | 校验规范结构与参与者引用 |
| `insightify init [out.json]` | 生成可直接编辑的最小模板 |

运行 `insightify <命令> --help` 查看完整选项。

- [`SKILL.md`](SKILL.md) — 渐进式字段速查与 AI Agent 工作流
- [`showcase/README.md`](showcase/README.md) — 4 个真实开源仓库的源码实测案例
- [`schemas/sequence.schema.json`](schemas/sequence.schema.json) — Draft 2020-12 JSON Schema，支持编辑器自动补全
- [`playground/`](playground/) — 浏览器实时编辑与预览，本地启动方式见 [`CONTRIBUTING.md`](CONTRIBUTING.md#development-setup)
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — 本地开发、测试与 PR 检查清单
- [`LICENSE`](LICENSE) — MIT 协议
