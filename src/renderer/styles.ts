export function createStylesheet(): string {
  return `
:root {
  color-scheme: light dark;
  --bg: #f5f7fb;
  --bg-accent: rgba(67, 83, 201, 0.06);
  --panel: #ffffff;
  --panel-elevated: #ffffff;
  --segment: #f8fafc;
  --segment-bg: #f8fafd;
  --participant-bg: #ffffff;
  --card-bg: #ffffff;
  --card-border: #d8e1ee;
  --card-error-bg: #fef2f2;
  --card-error-border: #f3b8b8;
  --card-warning-bg: #fffbeb;
  --card-warning-border: #f1cf87;
  --toolbar-bg: #fafbfd;
  --toolbar-border: #e6ecf5;
  --surface-hover: #eef2f7;
  --text: #0f172a;
  --text-soft: #334155;
  --muted: #64748b;
  --border: #dce4ef;
  --border-strong: #c4d0e2;
  --line: #94a3b8;
  --grid: #eef2f8;
  --accent: #4353c9;
  --accent-soft: rgba(67, 83, 201, 0.10);
  --accent-ink: #ffffff;
  --ok: #059669;
  --info: #0284c7;
  --warning: #d97706;
  --error: #c43636;
  --step-condition: #d97706;
  --step-branch: #2563eb;
  --step-action: #059669;
  --step-switch: #7c3aed;
  --step-resource: #0284c7;
  --mark-fg: #b91c1c;
  --mark-bg: rgba(220, 38, 38, 0.13);
  --mark-ring: rgba(220, 38, 38, 0.25);
  --search-ring: #4353c9;
  --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.05), 0 4px 12px rgba(15, 23, 42, 0.04);
  --shadow-md: 0 10px 28px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 24px 64px rgba(15, 23, 42, 0.20);
  --backdrop: rgba(15, 23, 42, 0.42);
  --bubble-left-bg: #f3f7ff;
  --bubble-left-border: #d4e2f8;
  --bubble-right-bg: #ffffff;
  --bubble-right-border: #dce4ef;
  --clean-card-tint: 5%;
  --clean-seg-tint: 2.5%;
}

:root[data-theme="light"] {
  color-scheme: only light;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --bg: #070d19;
    --bg-accent: rgba(108, 124, 245, 0.12);
    --panel: #0c1526;
    --panel-elevated: #111d33;
    --segment: #0e192d;
    --segment-bg: #0d182b;
    --participant-bg: #101d35;
    --card-bg: #111f38;
    --card-border: #253856;
    --card-error-bg: #261421;
    --card-error-border: #7c2d37;
    --card-warning-bg: #241c11;
    --card-warning-border: #735119;
    --toolbar-bg: #0e182b;
    --toolbar-border: #1d2d47;
    --surface-hover: #172640;
    --text: #e8eef8;
    --text-soft: #c4d0e3;
    --muted: #8fa1bd;
    --border: #22324c;
    --border-strong: #354b6e;
    --line: #5b6d88;
    --grid: #132037;
    --accent: #8fa0ff;
    --accent-soft: rgba(143, 160, 255, 0.16);
    --accent-ink: #081020;
    --ok: #34d399;
    --info: #38bdf8;
    --warning: #fbbf24;
    --error: #ff8e8e;
    --step-condition: #fbbf24;
    --step-branch: #60a5fa;
    --step-action: #34d399;
    --step-switch: #c4b5fd;
    --step-resource: #7dd3fc;
    --mark-fg: #fca5a5;
    --mark-bg: rgba(248, 113, 113, 0.22);
    --mark-ring: rgba(248, 113, 113, 0.34);
    --search-ring: #8fa0ff;
    --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.30);
    --shadow-md: 0 12px 32px rgba(0, 0, 0, 0.42);
    --shadow-lg: 0 28px 80px rgba(0, 0, 0, 0.65);
    --backdrop: rgba(2, 6, 16, 0.70);
    --bubble-left-bg: #11223a;
    --bubble-left-border: #233b5c;
    --bubble-right-bg: #101c32;
    --bubble-right-border: #23334c;
    --clean-card-tint: 11%;
    --clean-seg-tint: 5%;
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #070d19;
  --bg-accent: rgba(108, 124, 245, 0.12);
  --panel: #0c1526;
  --panel-elevated: #111d33;
  --segment: #0e192d;
  --segment-bg: #0d182b;
  --participant-bg: #101d35;
  --card-bg: #111f38;
  --card-border: #253856;
  --card-error-bg: #261421;
  --card-error-border: #7c2d37;
  --card-warning-bg: #241c11;
  --card-warning-border: #735119;
  --toolbar-bg: #0e182b;
  --toolbar-border: #1d2d47;
  --surface-hover: #172640;
  --text: #e8eef8;
  --text-soft: #c4d0e3;
  --muted: #8fa1bd;
  --border: #22324c;
  --border-strong: #354b6e;
  --line: #5b6d88;
  --grid: #132037;
  --accent: #8fa0ff;
  --accent-soft: rgba(143, 160, 255, 0.16);
  --accent-ink: #081020;
  --ok: #34d399;
  --info: #38bdf8;
  --warning: #fbbf24;
  --error: #ff8e8e;
  --step-condition: #fbbf24;
  --step-branch: #60a5fa;
  --step-action: #34d399;
  --step-switch: #c4b5fd;
  --step-resource: #7dd3fc;
  --mark-fg: #fca5a5;
  --mark-bg: rgba(248, 113, 113, 0.22);
  --mark-ring: rgba(248, 113, 113, 0.34);
  --search-ring: #8fa0ff;
  --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.30);
  --shadow-md: 0 12px 32px rgba(0, 0, 0, 0.42);
  --shadow-lg: 0 28px 80px rgba(0, 0, 0, 0.65);
  --backdrop: rgba(2, 6, 16, 0.70);
  --bubble-left-bg: #11223a;
  --bubble-left-border: #233b5c;
  --bubble-right-bg: #101c32;
  --bubble-right-border: #23334c;
  --clean-card-tint: 11%;
  --clean-seg-tint: 5%;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

html, body {
  margin: 0;
  padding: 0;
  background: radial-gradient(circle at 90% 0%, var(--bg-accent), transparent 36%), var(--bg);
  color: var(--text);
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

button, input, select {
  font: inherit;
  color: inherit;
}

a {
  color: var(--accent);
}

/* Layout Shell */
.ins-page {
  max-width: min(96vw, 1680px);
  margin: 0 auto;
  padding: 12px 20px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 100dvh;
}

body.is-embedded {
  background: var(--panel);
}

body.is-embedded .ins-page {
  max-width: none;
  padding: 0;
  gap: 0;
  height: 100dvh;
  min-height: 100dvh;
}

/* Row A: Single-Line Slim Masthead */
.ins-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 14px;
  min-height: 40px;
}

.ins-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;
}

.ins-brand-mark {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  flex: 0 0 26px;
  border-radius: 7px;
  background: var(--accent-soft);
  border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--border));
  color: var(--accent);
}

.ins-brand-mark svg {
  width: 14px;
  height: 14px;
}

.ins-title-wrap {
  min-width: 0;
  flex: 1 1 auto;
}

.ins-title-wrap h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.22;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ins-subtitle {
  margin: 1px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ins-meta-key {
  display: inline-flex;
  align-items: baseline;
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
}

.ins-meta-val {
  color: var(--text-soft);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11.5px;
  overflow-wrap: anywhere;
}

.ins-meta-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.ins-tag-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 5px;
  background: var(--segment);
  border: 1px solid var(--border);
  color: var(--text-soft);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.35;
}

.ins-meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 6px;
  background: var(--segment);
  border: 1px solid var(--border);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10.5px;
  color: var(--muted);
}

/* Header Action & Utility Chrome */
.ins-header-tools {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  flex-shrink: 0;
}

.ins-ghost-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 30px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.ins-ghost-btn svg {
  width: 13.5px;
  height: 13.5px;
  color: var(--muted);
  flex-shrink: 0;
  transition: color 120ms ease;
}

.ins-ghost-btn.is-timeline svg {
  color: var(--accent);
}

.ins-ghost-btn:hover,
.ins-ghost-btn.is-active {
  background: var(--surface-hover);
  color: var(--text);
}

.ins-ghost-btn:hover svg,
.ins-ghost-btn.is-active svg {
  color: var(--text);
}

.ins-ghost-btn.is-timeline:hover svg {
  color: var(--accent);
}

.ins-ghost-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.ins-count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--segment);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.ins-util-group {
  display: inline-flex;
  align-items: center;
  height: 30px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  overflow: hidden;
}

.ins-util-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border: 0;
  background: transparent;
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease;
}

.ins-util-btn svg {
  width: 13px;
  height: 13px;
  color: var(--muted);
  flex-shrink: 0;
  transition: color 120ms ease;
}

.ins-util-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.ins-util-btn:hover svg {
  color: var(--text-soft);
}

.ins-util-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
  border-radius: 6px;
}

.ins-util-sep {
  width: 1px;
  height: 14px;
  background: var(--border);
  flex-shrink: 0;
}

.ins-btn-export {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 550;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: none;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.ins-btn-export svg {
  width: 13.5px;
  height: 13.5px;
  color: var(--muted);
  flex-shrink: 0;
  transition: color 120ms ease;
}

.ins-btn-export:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
  color: var(--text);
}

.ins-btn-export:hover svg {
  color: var(--text);
}

.ins-btn-export:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Context & Details Popover Content */
.ins-context-popover {
  width: min(420px, calc(100vw - 24px));
  overflow: hidden;
}

.ins-context-popover .ins-popover-head,
.ins-settings-popover .ins-popover-head,
.ins-shortcuts-popover .ins-popover-head {
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
}

/* Header Settings Button & Unified Popover */
.ins-settings-trigger {
  width: 30px;
  padding: 0;
}

.ins-settings-popover {
  width: min(304px, calc(100vw - 24px));
  overflow: hidden;
}

.ins-settings-body {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 12px 14px 14px;
}

.ins-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ins-settings-label {
  font-size: 12px;
  font-weight: 550;
  color: var(--text-soft);
  white-space: nowrap;
}

.ins-seg-control {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--segment);
  gap: 2px;
}

.ins-seg-opt {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 52px;
  height: 24px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 550;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.ins-seg-opt:hover {
  color: var(--text);
}

.ins-seg-opt.is-active {
  background: var(--panel);
  border-color: var(--border);
  color: var(--text);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.ins-seg-opt:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.ins-context-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 14px 14px;
  max-height: min(460px, calc(100dvh - 150px));
  overflow-y: auto;
  scrollbar-width: thin;
}

.ins-context-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ins-context-section + .ins-context-section {
  padding-top: 10px;
  border-top: 1px solid var(--border);
}

.ins-context-heading {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.ins-context-meta-list,
.ins-context-id-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ins-context-meta-row,
.ins-context-id-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.ins-identity-label {
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
}

.ins-identity-main {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 72%;
}

.ins-identity-value {
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

a.ins-identity-value {
  color: var(--accent);
}

a.ins-identity-value:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

a.ins-identity-value:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 3px;
}

.ins-identity-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.ins-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  text-decoration: none;
  transition: background 120ms ease, color 120ms ease;
}

.ins-icon-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.ins-icon-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.ins-context-links-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ins-context-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--segment);
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.ins-context-link svg {
  width: 13px;
  height: 13px;
  color: var(--muted);
  flex-shrink: 0;
}

.ins-context-link:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
  color: var(--text);
}

.ins-context-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.ins-ext-arrow {
  font-size: 10.5px;
  line-height: 1;
  color: var(--muted);
  opacity: 0.7;
  margin-left: -1px;
  transition: transform 120ms ease, opacity 120ms ease;
}

.ins-context-link:hover .ins-ext-arrow {
  opacity: 1;
  transform: translate(1px, -1px);
}

/* Shortcuts Popover */
.ins-shortcuts-popover {
  width: min(280px, calc(100vw - 24px));
  overflow: hidden;
}

.ins-shortcuts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 14px 13px;
}

.ins-shortcut-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: var(--text-soft);
}

.ins-shortcut-keys {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.ins-shortcut-keys kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  border: 1px solid var(--border-strong);
  border-radius: 5px;
  background: var(--segment);
  color: var(--text);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
}

/* Row B: Unified Top Overview Strip inside .ins-surface */
.ins-overview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 16px;
  min-height: 46px;
  padding: 7px 16px;
  background: var(--panel);
  border-bottom: 1px solid var(--border);
  overflow-x: auto;
  scrollbar-width: none;
  flex-shrink: 0;
}

.ins-overview::-webkit-scrollbar {
  display: none;
}

body.is-embedded .ins-overview {
  min-height: 42px;
  padding: 6px 12px;
  gap: 10px;
}

.ins-overview-kpis,
.ins-overview-right {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  flex-shrink: 0;
  gap: 0;
}

.ins-metric {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1px;
  padding: 0 14px 0 0;
  margin-right: 14px;
  border-right: 1px solid var(--border);
}

.ins-metric:last-child {
  padding-right: 0;
  margin-right: 0;
  border-right: 0;
}

body.is-embedded .ins-metric {
  padding-right: 10px;
  margin-right: 10px;
}

body.is-embedded .ins-metric:last-child {
  padding-right: 0;
  margin-right: 0;
}

.ins-metric-label {
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1.25;
  white-space: nowrap;
}

body.is-embedded .ins-metric-label {
  font-size: 10px;
}

.ins-metric-value {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  color: var(--text);
  font-size: 16px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  white-space: nowrap;
}

body.is-embedded .ins-metric-value {
  font-size: 14.5px;
}

.ins-metric-value small {
  color: var(--muted);
  font-size: 11px;
  font-weight: 500;
}

/* Calm KPI discipline: tint only error and success softly; avoid 4-color rainbow clutter */
.ins-metric.tone-success .ins-metric-value { color: var(--ok); }
.ins-metric.tone-error .ins-metric-value { color: var(--error); }

/* Verdict Status (Calm dot + text, NO heavy bordered pill) */
.ins-verdict-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 22px;
}

body.is-embedded .ins-verdict-row {
  gap: 4px;
}

.ins-verdict-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
}

body.is-embedded .ins-verdict-status {
  gap: 5px;
  font-size: 11.5px;
}

.ins-verdict-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted);
  flex-shrink: 0;
}

.ins-verdict-status.tone-info .ins-verdict-dot { background: var(--info); }
.ins-verdict-status.tone-success .ins-verdict-dot { background: var(--ok); }
.ins-verdict-status.tone-warning .ins-verdict-dot { background: var(--warning); }
.ins-verdict-status.tone-error .ins-verdict-dot { background: var(--error); }

/* Pill inside Verdict Popover header */
.ins-verdict-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
  background: var(--segment);
  border: 1px solid var(--border);
  color: var(--text);
  white-space: nowrap;
}

.ins-verdict-pill.tone-info {
  color: var(--info);
  background: color-mix(in srgb, var(--info) 10%, var(--panel));
  border-color: color-mix(in srgb, var(--info) 28%, var(--border));
}

.ins-verdict-pill.tone-success {
  color: var(--ok);
  background: color-mix(in srgb, var(--ok) 10%, var(--panel));
  border-color: color-mix(in srgb, var(--ok) 28%, var(--border));
}

.ins-verdict-pill.tone-warning {
  color: var(--warning);
  background: color-mix(in srgb, var(--warning) 11%, var(--panel));
  border-color: color-mix(in srgb, var(--warning) 30%, var(--border));
}

.ins-verdict-pill.tone-error {
  color: var(--error);
  background: color-mix(in srgb, var(--error) 10%, var(--panel));
  border-color: color-mix(in srgb, var(--error) 30%, var(--border));
}

.ins-help-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  padding: 0;
  border: 1px solid var(--border-strong);
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}

.ins-help-btn:hover,
.ins-help-btn.is-active,
.ins-help-btn:focus-visible {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-ink);
  outline: none;
}

/* Diagnostics / Issues Trigger — SOLE bordered accent pill in top chrome */
.ins-issues-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 9px;
  border: 1px solid color-mix(in srgb, var(--error) 32%, var(--border));
  border-radius: 7px;
  background: color-mix(in srgb, var(--error) 8%, var(--panel));
  color: var(--error);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 140ms ease, border-color 140ms ease;
}

body.is-embedded .ins-issues-btn {
  gap: 4px;
  padding: 0 7px;
  font-size: 11.5px;
}

.ins-issues-btn.is-warn-only {
  border-color: color-mix(in srgb, var(--warning) 34%, var(--border));
  background: color-mix(in srgb, var(--warning) 9%, var(--panel));
  color: var(--warning);
}

.ins-issues-btn:disabled {
  cursor: default;
}

.ins-issues-btn:not(:disabled):hover {
  background: color-mix(in srgb, var(--error) 14%, var(--panel));
}

.ins-issues-btn.is-warn-only:not(:disabled):hover {
  background: color-mix(in srgb, var(--warning) 15%, var(--panel));
}

.ins-issues-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Floating Popovers (Context + Shortcuts + Verdict + Issues) */
.ins-popover {
  position: fixed;
  z-index: 1000;
  background: var(--panel-elevated);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow-lg);
  color: var(--text);
  animation: insightify-popover-in 140ms ease both;
}

@keyframes insightify-popover-in {
  from { opacity: 0; transform: translateY(-5px); }
  to { opacity: 1; transform: translateY(0); }
}

.ins-verdict-popover {
  width: min(370px, calc(100vw - 24px));
  padding: 13px 15px;
}

.ins-popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border);
}

.ins-popover-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.ins-popover-sub {
  color: var(--muted);
  font-size: 11px;
}

.ins-popover-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.ins-popover-close:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.ins-verdict-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 9px;
  font-size: 11.5px;
  color: var(--muted);
}

.ins-verdict-meta strong {
  color: var(--text);
}

.ins-verdict-code {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--segment);
  border: 1px solid var(--border);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11px;
  color: var(--text-soft);
}

.ins-verdict-body {
  margin: 8px 0 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--text-soft);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 240px;
  overflow-y: auto;
}

.ins-issues-popover {
  width: min(430px, calc(100vw - 24px));
  overflow: hidden;
}

.ins-issues-popover .ins-popover-head {
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
}

.ins-issues-head-left {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.ins-issues-body {
  position: relative;
}

.ins-issues-list {
  max-height: min(460px, calc(100dvh - 200px));
  overflow-y: auto;
  padding: 0 14px 8px;
  scrollbar-width: thin;
}

.ins-scroll-fade {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 30px;
  pointer-events: none;
  background: linear-gradient(to bottom, transparent, var(--panel-elevated));
  opacity: 0;
  transition: opacity 150ms ease;
}

.ins-issues-body.has-more-below .ins-scroll-fade {
  opacity: 1;
}

.ins-issue-row {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 13px 0;
}

.ins-issue-row + .ins-issue-row {
  border-top: 1px solid var(--border);
}

.ins-issue-kind {
  flex-shrink: 0;
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 10.5px;
  font-weight: 700;
  margin-top: 1px;
  background: var(--segment);
  color: var(--text-soft);
  border: 1px solid var(--border);
}

.ins-issue-kind.kind-error,
.ins-issue-kind.kind-termination {
  color: var(--error);
  background: color-mix(in srgb, var(--error) 10%, var(--panel));
  border-color: color-mix(in srgb, var(--error) 30%, var(--border));
}

.ins-issue-kind.kind-warning,
.ins-issue-kind.kind-inefficiency {
  color: var(--warning);
  background: color-mix(in srgb, var(--warning) 11%, var(--panel));
  border-color: color-mix(in srgb, var(--warning) 32%, var(--border));
}

.ins-issue-content {
  min-width: 0;
  flex: 1;
}

.ins-issue-source {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.ins-issue-source strong {
  font-size: 12.5px;
  color: var(--text);
  overflow-wrap: anywhere;
}

.ins-issue-actor {
  font-size: 11px;
  color: var(--muted);
}

.ins-issue-msg {
  margin: 4px 0 6px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--text-soft);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ins-issue-detail {
  margin: 0 0 6px;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11px;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.ins-issue-occ {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  margin-top: 4px;
}

.ins-issue-repeat {
  flex-shrink: 0;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--segment);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
}

.ins-locate-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}

.ins-locate-btn:hover {
  background: var(--accent);
  color: var(--accent-ink);
}

/* Unified Diagram Frame (Overview Strip + Slim Toolbar + Canvas) */
.ins-surface {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 520px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

body.is-embedded .ins-surface {
  border: 0;
  border-radius: 0;
  box-shadow: none;
  min-height: 0;
}

.ins-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: nowrap;
  height: 36px;
  padding: 0 12px;
  border-bottom: 1px solid var(--toolbar-border);
  background: var(--toolbar-bg);
  flex-shrink: 0;
}

.ins-toolbar-left,
.ins-toolbar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  min-width: 0;
}

.ins-toolbar-right {
  flex-shrink: 0;
}

.ins-toolbar-sep {
  width: 1px;
  height: 14px;
  background: var(--border);
  margin: 0 2px;
  flex-shrink: 0;
}

.ins-search-box {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  width: 220px;
  min-width: 150px;
  padding: 0 6px 0 8px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.ins-search-box:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-soft);
}

.ins-search-box svg {
  width: 13px;
  height: 13px;
  color: var(--muted);
  flex-shrink: 0;
}

.ins-search-input {
  width: 100%;
  min-width: 70px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font-size: 12px;
}

.ins-search-input::placeholder {
  color: var(--muted);
}

.ins-search-count {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
  white-space: nowrap;
}

.ins-search-nav {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.ins-tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 24px;
  height: 24px;
  padding: 0 7px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel);
  color: var(--text-soft);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.ins-tool-btn.ins-tool-ghost {
  border-color: transparent;
  background: transparent;
  font-weight: 500;
}

.ins-tool-btn.ins-tool-ghost.is-timeline svg {
  color: var(--accent);
}

.ins-tool-btn svg {
  width: 13px;
  height: 13px;
  color: var(--muted);
  flex-shrink: 0;
}

.ins-tool-btn:hover:not(:disabled),
.ins-tool-btn.is-active {
  background: var(--surface-hover);
  color: var(--text);
  border-color: var(--border-strong);
}

.ins-tool-btn.ins-tool-ghost:hover:not(:disabled),
.ins-tool-btn.ins-tool-ghost.is-active {
  border-color: transparent;
}

.ins-tool-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.ins-tool-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.ins-shortcuts-trigger {
  width: 24px;
  padding: 0;
  color: var(--muted);
}

/* Segmented Compact Zoom Pill */
.ins-zoom-group {
  display: inline-flex;
  align-items: center;
  height: 24px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  overflow: hidden;
}

.ins-zoom-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 22px;
  padding: 0 6px;
  border: 0;
  background: transparent;
  color: var(--text-soft);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease;
}

.ins-zoom-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.ins-zoom-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
  border-radius: 5px;
}

.ins-zoom-label {
  min-width: 44px;
  font-variant-numeric: tabular-nums;
  font-weight: 550;
}

.ins-zoom-sep {
  width: 1px;
  height: 13px;
  background: var(--border);
  flex-shrink: 0;
}

.ins-zoom-fit {
  padding: 0 8px;
}

.ins-focus-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 5px 0 9px;
  border-radius: 999px;
  background: var(--accent-soft);
  border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
  color: var(--accent);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.ins-focus-chip button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}

.ins-focus-chip button:hover {
  background: color-mix(in srgb, var(--accent) 18%, transparent);
}

/* Scrollable Sequence Canvas */
.ins-panel {
  position: relative;
  flex: 1 1 auto;
  overflow: auto;
  max-height: calc(100dvh - 156px);
  min-height: 440px;
  background: var(--panel);
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--line) 42%, transparent) transparent;
}

body.is-embedded .ins-panel {
  max-height: none;
  min-height: 0;
}

.ins-panel::-webkit-scrollbar,
.detail-body::-webkit-scrollbar,
.detail-pre::-webkit-scrollbar,
.flow-card.is-expanded::-webkit-scrollbar,
.ins-issues-list::-webkit-scrollbar,
.ins-timeline-body::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.ins-panel::-webkit-scrollbar-track,
.detail-body::-webkit-scrollbar-track,
.detail-pre::-webkit-scrollbar-track,
.flow-card.is-expanded::-webkit-scrollbar-track,
.ins-issues-list::-webkit-scrollbar-track,
.ins-timeline-body::-webkit-scrollbar-track {
  background: transparent;
}

.ins-panel::-webkit-scrollbar-thumb,
.detail-body::-webkit-scrollbar-thumb,
.detail-pre::-webkit-scrollbar-thumb,
.flow-card.is-expanded::-webkit-scrollbar-thumb,
.ins-issues-list::-webkit-scrollbar-thumb,
.ins-timeline-body::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--line) 42%, transparent);
  border-radius: 999px;
}

.ins-panel::-webkit-scrollbar-thumb:hover,
.detail-body::-webkit-scrollbar-thumb:hover,
.detail-pre::-webkit-scrollbar-thumb:hover {
  background: var(--line);
}

.ins-canvas {
  position: relative;
  margin: 0 auto;
  touch-action: pan-x pan-y;
}

.ins-canvas.is-pannable { cursor: grab; touch-action: none; }
.ins-canvas.is-panning { cursor: grabbing; user-select: none; }
.ins-canvas.is-panning .ins-stage { pointer-events: none; }

/* 3-Layer HTML + SVG Stage (100% WebContentsForceDark safe) */
.ins-stage {
  position: relative;
  transform-origin: 0 0;
  background-color: var(--panel);
  background-image:
    linear-gradient(to right, var(--grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--grid) 1px, transparent 1px);
  background-size: 36px 36px;
}

.ins-layer-segments,
.ins-layer-nodes {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.ins-layer-segments { z-index: 1; }

.ins-svg {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: block;
  width: 100%;
  height: 100%;
  background: transparent;
  pointer-events: none;
}

.ins-layer-nodes { z-index: 3; }

.ins-marker-path {
  fill: var(--marker-color, var(--line));
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .ins-marker-path {
    fill: color-mix(in srgb, var(--marker-color, var(--line)) 78%, var(--text));
  }
}

:root[data-theme="dark"] .ins-marker-path {
  fill: color-mix(in srgb, var(--marker-color, var(--line)) 78%, var(--text));
}

/* HTML Segment Frames (Layer 0) */
.ins-segment-box {
  position: absolute;
  border-radius: 12px;
  background: var(--segment-bg);
  border: 1.2px dashed var(--border-strong);
  padding: 6px 12px 0;
  pointer-events: none;
}

.ins-seg-header {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 24px;
  font-size: 11px;
  line-height: 1.2;
  overflow: hidden;
}

.ins-seg-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--segment-color, var(--accent));
  flex-shrink: 0;
}

.ins-seg-label {
  font-weight: 650;
  color: var(--text-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ins-seg-label-link {
  color: var(--accent);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--accent) 40%, transparent);
  text-underline-offset: 2px;
  pointer-events: auto;
  transition: filter 120ms ease;
}

.ins-seg-label-link:hover {
  filter: brightness(1.12);
}

.ins-seg-label-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 3px;
}

.ins-seg-label-arrow {
  font-size: 10px;
  opacity: 0.85;
}

.ins-seg-owner {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
}

.ins-seg-links {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  flex-shrink: 0;
  pointer-events: auto;
}

.ins-seg-link {
  color: var(--accent);
  font-size: 10.5px;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--accent) 42%, transparent);
  text-underline-offset: 2px;
  white-space: nowrap;
}

.ins-seg-link:hover {
  filter: brightness(1.12);
}

/* HTML Participant Cards (Layer 2) & SVG Lifelines (Layer 1) */
.ins-participant-card {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 5px 8px;
  border-radius: 10px;
  background: var(--participant-bg);
  border: 1.5px solid var(--border-strong);
  border-top: 3px solid var(--participant, var(--accent));
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  pointer-events: auto;
  text-align: center;
  transition: opacity 180ms ease, border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
}

.ins-participant-card:focus { outline: none; }

.ins-participant-card:hover {
  border-color: var(--participant, var(--accent));
  box-shadow: var(--shadow-md);
}

.ins-participant-card:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.ins-participant-card.is-focused {
  border-color: var(--participant, var(--accent));
  box-shadow: 0 0 0 3px var(--accent-soft), var(--shadow-md);
}

.ins-participant-title {
  width: 100%;
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ins-participant-sub {
  width: 100%;
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 450;
  line-height: 1.22;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ins-participant-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  margin-top: 1px;
  color: var(--text-soft);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.22;
}

.ins-participant-status span {
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ins-lifeline-group {
  transition: opacity 180ms ease;
}

.ins-lifeline {
  stroke: var(--line);
  stroke-opacity: 0.55;
  stroke-width: 1;
  stroke-dasharray: 3 7;
  vector-effect: non-scaling-stroke;
}

.ins-lifeline-group.is-focused .ins-lifeline {
  stroke: var(--participant, var(--accent));
  stroke-opacity: 1;
  stroke-width: 1.9;
  stroke-dasharray: 3 9;
  animation: insightify-lifeline-flow 820ms linear infinite;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .ins-msg-line {
    stroke: color-mix(in srgb, var(--message-color, var(--line)) 82%, var(--text));
  }
}

:root[data-theme="dark"] .ins-msg-line {
  stroke: color-mix(in srgb, var(--message-color, var(--line)) 82%, var(--text));
}

@keyframes insightify-lifeline-flow {
  to { stroke-dashoffset: -12; }
}

/* Muted / Search Dimming States */
.ins-participant-group.is-muted,
.ins-lifeline-group.is-muted,
.ins-event-group.is-muted,
.ins-event-vector.is-muted {
  opacity: 0.16;
}

.ins-event-group.is-search-dimmed,
.ins-event-vector.is-search-dimmed {
  opacity: 0.2;
}

/* SVG Arrows & HTML Flow Cards */
.ins-event-vector {
  transition: opacity 180ms ease;
}

.ins-event-node {
  position: absolute;
  pointer-events: auto;
  transition: opacity 180ms ease;
}

.ins-event-node.is-expanded-node {
  z-index: 30;
}

.ins-event-group[data-message-card] {
  cursor: pointer;
}

.ins-msg-line {
  stroke: var(--message-color, var(--line));
  stroke-width: 1.5;
}

.ins-msg-line.style-emphasis {
  stroke-width: 1.75;
}

.ins-msg-line.style-tool {
  stroke-width: 1.5;
}

.ins-msg-line.is-dashed {
  stroke-dasharray: 5 4;
}

.flow-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  height: 32px;
  padding: 0 26px 0 11px;
  border: 1px solid var(--card-border);
  border-left: 3px solid var(--message-color, var(--accent));
  border-radius: 8px;
  background: var(--card-bg);
  color: var(--text);
  box-shadow: var(--shadow-sm);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.3;
  text-align: left;
  overflow: hidden;
  transition: border-color 160ms ease, box-shadow 160ms ease, background 160ms ease, outline-color 160ms ease;
}

.flow-card[aria-haspopup="dialog"]::after {
  content: '↗';
  position: absolute;
  right: 9px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
}

.flow-card.is-two-line {
  height: 52px;
  padding: 5px 26px 5px 11px;
  gap: 3px;
}

.flow-card.is-two-line[aria-haspopup="dialog"]::after {
  top: 13px;
  transform: none;
}

.flow-card.style-tool .ins-card-title,
.flow-card.style-tool .ins-card-label {
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11px;
}

.flow-card.style-emphasis {
  border-left-width: 3.5px;
}

.flow-card.is-dashed {
  border-style: dashed;
  border-left-style: solid;
}

.ins-event-node.is-error .flow-card,
.flow-card.is-termination {
  border-color: var(--card-error-border);
  border-left-color: var(--error);
  background: var(--card-error-bg);
}

.ins-event-node.is-error .ins-card-title,
.ins-event-node.is-error .ins-card-label,
.flow-card.is-termination .ins-card-title,
.flow-card.is-termination .ins-card-label,
.flow-card.is-termination .ins-dot-text {
  color: var(--error);
}

.ins-event-node.is-warning .flow-card {
  border-color: var(--card-warning-border);
  border-left-color: var(--warning);
  background: var(--card-warning-bg);
}

.flow-card.is-inline {
  padding-right: 11px;
  cursor: pointer;
}

.flow-card:hover,
.flow-card:focus-visible {
  outline: 2px solid var(--message-color, var(--accent));
  outline-offset: 2px;
  box-shadow: var(--shadow-md);
}

.ins-event-group.is-selected .flow-card {
  outline: 2.5px solid var(--message-color, var(--accent));
  outline-offset: 2px;
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--message-color, var(--accent)) 18%, transparent);
}

.ins-event-group.is-locating .flow-card {
  animation: insightify-locate-pulse 900ms ease 2;
}

@keyframes insightify-locate-pulse {
  0%, 100% { box-shadow: 0 0 0 2px color-mix(in srgb, var(--message-color, var(--accent)) 28%, transparent); }
  50% { box-shadow: 0 0 0 8px color-mix(in srgb, var(--message-color, var(--accent)) 32%, transparent); }
}

.ins-event-group.is-search-match .flow-card {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--search-ring) 42%, transparent);
}

.ins-event-group.is-search-current .flow-card {
  outline: 2.5px solid var(--search-ring);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--search-ring) 25%, transparent);
}

.ins-card-row-single,
.ins-card-row-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
}

.ins-card-row-sub {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 10.5px;
  font-weight: 400;
  color: var(--text-soft);
  white-space: nowrap;
  overflow: hidden;
}

.ins-card-sub-text,
.ins-card-label,
.ins-card-title,
.ins-dot-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  flex: 0 1 auto;
}

.ins-card-title,
.ins-card-label {
  flex: 1 1 auto;
}

.ins-card-sub-text {
  flex: 1 1 auto;
}

.ins-card-time {
  flex-shrink: 0;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
  font-weight: 500;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.ins-card-time.is-self-time {
  font-size: 11px;
  font-weight: 700;
  color: var(--text);
}

.ins-card-dur {
  margin-left: auto;
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--segment);
  border: 1px solid var(--border);
  color: var(--muted);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 9.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ins-term-icon {
  flex-shrink: 0;
  color: var(--error);
}

/* Inline Expanded Card */
.ins-inline-content {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
}

.ins-inline-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  flex: 1 1 auto;
}

.ins-inline-badges {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.ins-inline-detail-btn {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  height: 19px;
  padding: 0 6px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--segment);
  color: var(--text-soft);
  font-family: inherit;
  font-size: 9.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.ins-inline-detail-btn:hover,
.ins-inline-detail-btn:focus-visible {
  background: var(--panel-elevated);
  border-color: var(--message-color, var(--accent));
  color: var(--text);
  outline: none;
}

.ins-inline-detail-btn:focus-visible {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--message-color, var(--accent)) 32%, transparent);
}

.ins-inline-detail-arrow {
  font-size: 10px;
  line-height: 1;
  opacity: 0.8;
}

.flow-card.is-expanded {
  display: block;
  height: auto;
  min-height: 36px;
  max-height: 220px;
  padding: 9px 12px;
  overflow: auto;
  white-space: normal;
  word-break: break-word;
  line-height: 1.58;
  background: var(--panel-elevated);
  color: var(--text);
  box-shadow: var(--shadow-lg);
  user-select: text;
  cursor: text;
}

.flow-card.is-expanded .ins-inline-content {
  flex-wrap: wrap;
  align-items: center;
  row-gap: 6px;
  column-gap: 6px;
  white-space: normal;
  overflow: visible;
}

.flow-card.is-expanded .ins-card-time {
  order: 1;
}

.flow-card.is-expanded .ins-inline-badges {
  order: 2;
  flex-wrap: wrap;
}

.flow-card.is-expanded .ins-inline-detail-btn {
  order: 3;
  margin-left: auto;
}

.flow-card.is-expanded .ins-inline-text {
  order: 4;
  flex: 1 0 100%;
  overflow: visible;
  text-overflow: clip;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.58;
}

.flow-card.is-expanded::after {
  display: none;
}

/* Lifecycle Dot Event */
.ins-dot-halo {
  fill: var(--message-color, var(--warning));
  opacity: 0.18;
}

.ins-dot-core {
  fill: var(--message-color, var(--warning));
}

.ins-dot-wrap {
  display: flex;
  align-items: center;
  height: 28px;
}

.ins-dot-wrap.is-right {
  justify-content: flex-end;
}

.ins-dot-pill {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
  width: auto;
  max-width: 100%;
  height: 28px;
  padding: 0 24px 0 10px;
  border-radius: 999px;
  border-left-width: 1px;
  font-size: 11px;
}

/* Event Badges */
.ins-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 0 5px;
  height: 17px;
  border-radius: 4px;
  font-size: 9.5px;
  font-weight: 650;
  line-height: 1;
  flex-shrink: 0;
  border: 1px solid var(--border);
  background: var(--segment);
  color: var(--text-soft);
}

.ins-badge.tone-info {
  color: var(--info);
  background: var(--segment);
  border-color: color-mix(in srgb, var(--info) 36%, var(--border));
}

.ins-badge.tone-success {
  color: var(--ok);
  background: var(--segment);
  border-color: color-mix(in srgb, var(--ok) 36%, var(--border));
}

.ins-badge.tone-warning {
  color: var(--warning);
  background: var(--card-warning-bg);
  border-color: var(--card-warning-border);
}

.ins-badge.tone-error {
  color: var(--error);
  background: var(--card-error-bg);
  border-color: var(--card-error-border);
}

.ins-badge-icon {
  flex-shrink: 0;
}

.ins-thumb-anchor {
  pointer-events: auto;
}

/* Event Thumbnail Strip */
.ins-thumbnails {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 76px;
}

.ins-thumb {
  display: block;
  width: 72px;
  height: 68px;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  background: var(--segment);
  flex-shrink: 0;
}

.ins-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ins-thumb-more {
  padding: 3px 7px;
  border-radius: 999px;
  background: var(--segment);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
}

/* Event Detail Dialog */
.detail-dialog,
.ins-timeline-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(820px, calc(100vw - 32px));
  max-height: calc(100dvh - 40px);
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: var(--panel);
  color: var(--text);
  box-shadow: var(--shadow-lg);
}

.detail-dialog.has-io {
  width: min(1060px, calc(100vw - 32px));
}

.detail-dialog::backdrop,
.ins-timeline-dialog::backdrop {
  background: var(--backdrop);
  backdrop-filter: blur(4px);
}

.detail-layout {
  display: flex;
  flex-direction: column;
  max-height: min(calc(100dvh - 42px), var(--detail-available-height, 100dvh));
}

.detail-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 20px 22px 14px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.detail-head-main {
  flex: 1;
  min-width: 0;
}

.detail-kicker {
  display: block;
  color: var(--muted);
  font-size: 11.5px;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  margin-bottom: 5px;
}

.detail-titleline {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.detail-header h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.detail-dialog.is-error .detail-header h2 {
  color: var(--error);
}

.detail-status {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  background: color-mix(in srgb, var(--ok) 11%, var(--panel));
  color: var(--ok);
}

.detail-status.status-error {
  color: var(--error);
  background: color-mix(in srgb, var(--error) 12%, var(--panel));
}

.detail-status.status-warning,
.detail-status.status-pending {
  color: var(--warning);
  background: color-mix(in srgb, var(--warning) 13%, var(--panel));
}

.detail-status.status-muted {
  color: var(--muted);
  background: var(--segment);
}

.detail-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.detail-close:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 18px 22px 22px;
  scrollbar-gutter: stable;
}

/* Clamped Expandable Description */
.detail-desc-box {
  position: relative;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: color-mix(in srgb, var(--segment) 70%, var(--panel));
  color: var(--text-soft);
  font-size: 12.5px;
  line-height: 1.7;
}

.detail-desc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.detail-desc-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.detail-desc-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--accent);
}

.detail-desc-summary {
  display: block;
  list-style: none;
  cursor: pointer;
}

.detail-desc-summary::-webkit-details-marker { display: none; }

.detail-desc-clamped {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 5px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.detail-desc-full {
  margin-top: 6px;
  max-height: min(220px, 34dvh);
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.detail-desc-measure {
  position: absolute;
  top: 0;
  left: 0;
  height: 3.45em;
  overflow: hidden;
  visibility: hidden;
  pointer-events: none;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.detail-desc-collapse { display: none; }
.detail-desc-disclosure[open] .detail-desc-clamped,
.detail-desc-disclosure[open] .detail-desc-expand { display: none; }
.detail-desc-disclosure[open] .detail-desc-collapse { display: inline; }

/* Termination Block */
.detail-termination {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid color-mix(in srgb, var(--error) 34%, var(--border));
  border-left: 4px solid var(--error);
  border-radius: 12px;
  background: color-mix(in srgb, var(--error) 6%, var(--panel));
}

.detail-term-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.detail-term-row strong {
  font-size: 15px;
  color: var(--error);
}

.detail-term-row p {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--text);
  overflow-wrap: anywhere;
}

.detail-term-raw {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
  font-size: 11px;
  color: var(--muted);
}

.detail-term-raw code {
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  color: var(--text-soft);
  overflow-wrap: anywhere;
}

/* Quote Box */
.detail-quote {
  padding: 13px 16px;
  border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
  border-left: 4px solid var(--accent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--accent) 5%, var(--panel));
}

.detail-quote-label {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 5px;
}

.detail-quote-text {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.65;
  color: var(--text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

/* Fields Grid */
.detail-fields {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.detail-fields.is-compact {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.detail-field-card {
  min-width: 0;
  padding: 10px 13px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--segment);
}

.detail-field-card.is-wide {
  grid-column: 1 / -1;
}

.detail-field-card dt {
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.03em;
}

.detail-field-card dd {
  margin: 4px 0 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

/* Markdown Document Block */
.detail-markdown {
  padding: 15px 17px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--segment);
  font-size: 13px;
  line-height: 1.75;
  color: var(--text);
  user-select: text;
}

.md-section + .md-section {
  margin-top: 18px;
}

.md-heading {
  margin: 0 0 8px;
  padding-left: 10px;
  border-left: 3px solid var(--accent);
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.md-paragraph {
  margin: 0 0 8px;
  white-space: pre-wrap;
}

.md-paragraph:last-child {
  margin-bottom: 0;
}

.md-list {
  margin: 6px 0 0;
  padding-left: 22px;
}

.md-list li {
  margin: 4px 0;
  white-space: pre-wrap;
}

.detail-markdown code {
  padding: 1px 5px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--panel);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11.5px;
}

/* Structured Workflow Steps */
.detail-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--segment) 60%, var(--panel));
}

.detail-steps-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 2px;
}

.step-card {
  padding: 9px 12px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--panel);
  font-size: 12.5px;
  line-height: 1.6;
}

.step-card.kind-condition {
  border-left: 3px solid var(--step-condition);
  background: color-mix(in srgb, var(--step-condition) 8%, var(--panel));
}

.step-card.kind-branch {
  margin-left: 14px;
  border-color: color-mix(in srgb, var(--step-branch) 36%, var(--border));
  background: color-mix(in srgb, var(--step-branch) 7%, var(--panel));
}

.step-card.kind-action {
  margin-left: 26px;
  border-left: 3px solid var(--step-action);
  background: color-mix(in srgb, var(--step-action) 7%, var(--panel));
}

.step-card.kind-switch {
  border-color: color-mix(in srgb, var(--step-switch) 38%, var(--border));
  background: color-mix(in srgb, var(--step-switch) 8%, var(--panel));
}

.step-card.kind-resource {
  border-left: 3px solid var(--step-resource);
  background: color-mix(in srgb, var(--step-resource) 7%, var(--panel));
}

.step-card.kind-note {
  background: var(--segment);
  color: var(--text-soft);
}

.step-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.step-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 5px;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
  font-weight: 700;
  background: var(--segment);
  color: var(--text-soft);
}

.step-card.kind-condition .step-badge { color: var(--step-condition); background: color-mix(in srgb, var(--step-condition) 16%, var(--panel)); }
.step-card.kind-branch .step-badge { color: var(--step-branch); background: color-mix(in srgb, var(--step-branch) 16%, var(--panel)); }
.step-card.kind-action .step-badge { color: var(--step-action); background: color-mix(in srgb, var(--step-action) 16%, var(--panel)); }
.step-card.kind-switch .step-badge { color: var(--step-switch); background: color-mix(in srgb, var(--step-switch) 16%, var(--panel)); }
.step-card.kind-resource .step-badge { color: var(--step-resource); background: color-mix(in srgb, var(--step-resource) 16%, var(--panel)); }

.step-label {
  font-weight: 700;
  color: var(--text);
}

.step-meta {
  margin-left: auto;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10.5px;
  color: var(--muted);
}

.step-text {
  margin: 5px 0 0;
  color: var(--text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.step-items {
  display: grid;
  gap: 4px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.step-item-row {
  display: grid;
  grid-template-columns: minmax(70px, auto) minmax(0, 1fr);
  gap: 8px;
  font-size: 12px;
}

.step-item-row span {
  color: var(--muted);
  font-weight: 600;
}

.step-item-row p {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* IO Side-by-Side & JSON Error Highlighting */
.detail-io {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: stretch;
}

.detail-io-pane {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.detail-io-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.detail-io-head h3 {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.detail-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.detail-copy-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.detail-pre {
  margin: 0;
  padding: 13px 15px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--segment);
  color: var(--text);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.85;
  white-space: pre;
  max-height: 44vh;
  overflow: auto;
  user-select: text;
}

.detail-io .detail-pre {
  flex: 1 1 auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--line) 68%, transparent) color-mix(in srgb, var(--border) 42%, transparent);
}

.detail-io .detail-pre::-webkit-scrollbar {
  width: 7px;
  height: 7px;
}

.detail-io .detail-pre::-webkit-scrollbar-track {
  background: color-mix(in srgb, var(--border) 38%, transparent);
  border-radius: 0 0 9px 9px;
}

.detail-io .detail-pre::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--line) 68%, transparent);
  border-radius: 999px;
}

.detail-pre mark.io-error-field {
  color: var(--mark-fg);
  background: var(--mark-bg);
  border-radius: 4px;
  box-shadow: 0 0 0 1px var(--mark-ring);
  font-weight: 700;
  padding: 1px 4px;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}

/* Callout */
.detail-callout {
  padding: 13px 15px;
  border: 1px solid var(--border);
  border-left: 4px solid var(--muted);
  border-radius: 10px;
  background: var(--segment);
}

.detail-callout.tone-info { border-left-color: var(--info); background: color-mix(in srgb, var(--info) 7%, var(--panel)); }
.detail-callout.tone-success { border-left-color: var(--ok); background: color-mix(in srgb, var(--ok) 7%, var(--panel)); }
.detail-callout.tone-warning { border-left-color: var(--warning); background: color-mix(in srgb, var(--warning) 8%, var(--panel)); }
.detail-callout.tone-error { border-left-color: var(--error); background: color-mix(in srgb, var(--error) 7%, var(--panel)); }

.detail-callout-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.detail-callout-head h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
}

.detail-callout-status {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid var(--border);
  color: var(--text-soft);
}

.detail-callout p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--text-soft);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Images Gallery */
.detail-images {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.detail-images a {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--segment);
  color: var(--accent);
  font-size: 11.5px;
  font-weight: 600;
  text-decoration: none;
}

.detail-images img {
  display: block;
  width: 100%;
  height: 170px;
  object-fit: contain;
  border-radius: 7px;
  background: var(--panel);
}

.detail-images .image-error {
  padding: 20px 10px;
  text-align: center;
  color: var(--muted);
  font-weight: 500;
}

/* Raw Disclosure */
.detail-raw summary {
  cursor: pointer;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  padding: 4px 0;
  width: fit-content;
}

.detail-raw-body {
  margin-top: 8px;
}

/* Detail Footer */
.detail-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding: 12px 22px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--segment) 60%, var(--panel));
  flex-shrink: 0;
}

.detail-meta {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11px;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.detail-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.detail-links a {
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.detail-links a:hover {
  text-decoration: underline;
}

/* Right-Docked Slide-Over Chronological Timeline Drawer */
.ins-timeline-dialog {
  width: min(500px, 100vw);
  max-width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  margin: 0 0 0 auto;
  border-radius: 14px 0 0 14px;
  border-top: 0;
  border-right: 0;
  border-bottom: 0;
  animation: insightify-drawer-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes insightify-drawer-in {
  from { opacity: 0.4; transform: translateX(28px); }
  to { opacity: 1; transform: translateX(0); }
}

.ins-timeline-dialog .detail-layout {
  height: 100%;
  max-height: 100dvh;
}

.ins-timeline-body {
  position: relative;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 20px 36px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--segment);
}

.ins-tl-entry {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  width: 100%;
  max-width: 100%;
  padding-left: 20px;
}

.ins-tl-entry::before {
  content: "";
  position: absolute;
  left: 5px;
  top: 14px;
  bottom: -14px;
  width: 1.5px;
  background: var(--border-strong);
}

.ins-tl-entry:last-child::before {
  display: none;
}

.ins-tl-entry::after {
  content: "";
  position: absolute;
  left: 1px;
  top: 4px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--tl-color, var(--accent));
  box-shadow: 0 0 0 3px var(--segment);
}

.ins-tl-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}

.ins-tl-meta .ins-locate-btn {
  margin-left: auto;
}

.ins-tl-speaker {
  font-weight: 700;
  color: var(--tl-color, var(--text));
}

.ins-tl-bubble {
  padding: 7px 11px;
  border-radius: 9px;
  border: 1px solid var(--border);
  border-left: 3px solid var(--tl-color, var(--border-strong));
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  box-shadow: var(--shadow-sm);
}

.ins-tl-entry.role-left .ins-tl-bubble {
  background: var(--bubble-left-bg);
  border-color: var(--bubble-left-border);
  border-left-color: var(--tl-color, var(--accent));
}

.ins-tl-entry.role-system .ins-tl-bubble {
  padding: 7px 11px;
  border-radius: 8px;
  background: var(--panel);
  border-color: var(--border);
  border-left-color: var(--muted);
  font-size: 11.5px;
  color: var(--text-soft);
}

.ins-tl-entry.status-error .ins-tl-bubble {
  border-color: var(--card-error-border);
  border-left-color: var(--error);
  background: var(--card-error-bg);
  color: var(--error);
}

.ins-tl-images {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.ins-tl-images img {
  max-width: 140px;
  max-height: 100px;
  border-radius: 7px;
  border: 1px solid var(--border);
  object-fit: cover;
}

/* Toast Notification */
.ins-toast {
  position: fixed;
  left: 50%;
  bottom: 22px;
  z-index: 2000;
  transform: translateX(-50%) translateY(10px);
  opacity: 0;
  pointer-events: none;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--panel-elevated);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  box-shadow: var(--shadow-lg);
  transition: opacity 160ms ease, transform 160ms ease;
}

.ins-toast.is-visible {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

/* Standalone Footer */
.ins-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 2px 4px;
  color: var(--muted);
  font-size: 11px;
}

.ins-empty {
  padding: 56px 24px;
  text-align: center;
  color: var(--muted);
  font-size: 13px;
}

/* ========================================================================== */
/* Clean Skin (data-skin="clean", default calm aesthetic)                     */
/* 100% CSS-variable driven for Light, Dark, and Chrome WebContentsForceDark  */
/* ========================================================================== */
:root[data-skin="clean"] .ins-stage {
  background-image: none;
  background-color: var(--panel);
}

:root[data-skin="clean"] .ins-surface {
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

/* Participant Headers: soft 4-sided semantic border, clean surface, actor-tinted status */
:root[data-skin="clean"] .ins-participant-card {
  border: 1.5px solid color-mix(in srgb, var(--participant, var(--accent)) 56%, var(--border));
  border-top-width: 1.5px;
  background: var(--participant-bg);
  box-shadow: none;
  padding: 5px 8px;
}

:root[data-skin="clean"] .ins-participant-card:hover {
  border-color: var(--participant, var(--accent));
  box-shadow: 0 2px 10px color-mix(in srgb, var(--participant, var(--accent)) 14%, transparent);
}

:root[data-skin="clean"] .ins-participant-card.is-focused {
  border-color: var(--participant, var(--accent));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--participant, var(--accent)) 18%, transparent);
}

:root[data-skin="clean"] .ins-participant-status {
  color: color-mix(in srgb, var(--participant, var(--accent)) 84%, var(--text));
  font-weight: 600;
}

/* Segment / Phase Frames: soft actor-tinted dashed border, clean left link, no dot/owner noise */
:root[data-skin="clean"] .ins-segment-box {
  border-radius: 10px;
  background: color-mix(in srgb, var(--segment-color, var(--accent)) var(--clean-seg-tint), var(--panel));
  border: 1.25px dashed color-mix(in srgb, var(--segment-color, var(--accent)) 44%, var(--border));
  padding: 5px 12px 0;
}

:root[data-skin="clean"] .ins-seg-header {
  height: 22px;
  gap: 8px;
}

:root[data-skin="clean"] .ins-seg-dot,
:root[data-skin="clean"] .ins-seg-owner {
  display: none;
}

:root[data-skin="clean"] .ins-seg-label {
  color: color-mix(in srgb, var(--segment-color, var(--accent)) 84%, var(--text));
  font-weight: 600;
}

:root[data-skin="clean"] .ins-seg-label-link {
  color: color-mix(in srgb, var(--segment-color, var(--accent)) 86%, var(--text));
  text-decoration-color: color-mix(in srgb, var(--segment-color, var(--accent)) 42%, transparent);
}

:root[data-skin="clean"] .ins-seg-links {
  margin-left: 2px;
  gap: 10px;
}

:root[data-skin="clean"] .ins-seg-link {
  color: color-mix(in srgb, var(--segment-color, var(--accent)) 82%, var(--text));
  text-decoration-color: color-mix(in srgb, var(--segment-color, var(--accent)) 38%, transparent);
  font-weight: 550;
}

/* Event / Call Cards: soft semantic-tinted surface + delicate 1px semantic border, zero shadow */
:root[data-skin="clean"] .flow-card {
  border: 1px solid color-mix(in srgb, var(--message-color, var(--accent)) 32%, var(--border));
  border-left-width: 1px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--message-color, var(--accent)) var(--clean-card-tint), var(--card-bg));
  box-shadow: none;
  font-weight: 550;
}

:root[data-skin="clean"] .flow-card.style-emphasis {
  border-width: 1.25px;
  border-left-width: 1.25px;
}

:root[data-skin="clean"] .flow-card.is-dashed {
  border-style: dashed;
  border-left-style: dashed;
}

:root[data-skin="clean"] .flow-card.ins-dot-pill {
  border-radius: 999px;
}

:root[data-skin="clean"] .flow-card.is-expanded {
  background: var(--panel-elevated);
  box-shadow: var(--shadow-lg);
}

:root[data-skin="clean"] .ins-event-node.is-error .flow-card,
:root[data-skin="clean"] .flow-card.is-termination {
  border-color: var(--card-error-border);
  border-left-color: var(--card-error-border);
  background: var(--card-error-bg);
}

:root[data-skin="clean"] .ins-event-node.is-warning .flow-card {
  border-color: var(--card-warning-border);
  border-left-color: var(--card-warning-border);
  background: var(--card-warning-bg);
}

:root[data-skin="clean"] .flow-card:hover,
:root[data-skin="clean"] .flow-card:focus-visible {
  outline: 1.5px solid color-mix(in srgb, var(--message-color, var(--accent)) 80%, var(--border));
  outline-offset: 1px;
  box-shadow: 0 2px 10px color-mix(in srgb, var(--message-color, var(--accent)) 14%, transparent);
}

:root[data-skin="clean"] .flow-card[aria-haspopup="dialog"]::after {
  opacity: 0.58;
  transition: opacity 140ms ease, color 140ms ease;
}

:root[data-skin="clean"] .flow-card[aria-haspopup="dialog"]:hover::after,
:root[data-skin="clean"] .flow-card[aria-haspopup="dialog"]:focus-visible::after {
  opacity: 1;
  color: var(--text-soft);
}

/* Duration: quiet borderless muted text */
:root[data-skin="clean"] .ins-card-dur {
  padding: 0 2px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--muted);
  font-weight: 500;
}

/* Inline message detail trigger: quiet minimal ↗ icon, 100% accessible */
:root[data-skin="clean"] .ins-inline-detail-btn {
  width: 20px;
  height: 20px;
  padding: 0;
  justify-content: center;
  border-color: transparent;
  background: transparent;
  color: var(--muted);
  border-radius: 5px;
}

:root[data-skin="clean"] .ins-inline-detail-btn .ins-inline-detail-label {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

:root[data-skin="clean"] .ins-inline-detail-btn:hover,
:root[data-skin="clean"] .ins-inline-detail-btn:focus-visible {
  border-color: color-mix(in srgb, var(--message-color, var(--accent)) 45%, var(--border));
  background: color-mix(in srgb, var(--message-color, var(--accent)) 10%, var(--panel));
  color: var(--text);
}

/* Detail Modal: IO panes FIRST, Description neatly BELOW, quiet status badge */
:root[data-skin="clean"] .detail-status.status-ok {
  display: none;
}

:root[data-skin="clean"] .detail-status {
  padding: 1px 7px;
  font-size: 10.5px;
  font-weight: 600;
}

:root[data-skin="clean"] .detail-body .detail-termination {
  order: -3;
}

:root[data-skin="clean"] .detail-body .detail-io {
  order: -2;
}

:root[data-skin="clean"] .detail-body .detail-desc-box {
  order: -1;
  padding: 10px 13px;
  background: color-mix(in srgb, var(--segment) 60%, var(--panel));
}

@media (max-width: 900px) {
  .detail-fields.is-compact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 760px) {
  .ins-page { padding: 10px 16px 16px; gap: 8px; }
  .ins-header { gap: 10px; }
  .ins-title-wrap h1 { font-size: 16.5px; }
  .ins-subtitle { font-size: 11.5px; }
  .ins-overview { padding: 7px 12px; gap: 12px; }
  .ins-metric { padding-right: 12px; margin-right: 12px; }
  .ins-metric-value { font-size: 15px; }
  .ins-search-box { width: 170px; }
}

@media (max-width: 680px) {
  .ins-page { padding: 10px 12px 14px; }
  .ins-header { flex-wrap: wrap; }
  .detail-io { grid-template-columns: 1fr; }
  .detail-fields, .detail-fields.is-compact { grid-template-columns: 1fr; }
  .detail-dialog, .detail-dialog.has-io { width: calc(100vw - 16px); max-height: calc(100dvh - 16px); }
  .ins-timeline-dialog { width: 100vw; border-radius: 0; }
  .detail-header, .detail-body, .detail-footer { padding-left: 15px; padding-right: 15px; }
  .ins-search-box { width: 140px; min-width: 110px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
`;
}
