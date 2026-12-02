import { MESSAGES } from '../i18n/messages.js';
import type {
  Locale,
  NormalizedDiagram,
  SkinMode,
  ThemeMode,
} from '../types.js';
import { safeHexColor, safeToken, scriptJson, slugifyFilename } from './utils.js';

export interface ClientPayload {
  messages: typeof MESSAGES;
  initialLocale: Locale;
  initialTheme: ThemeMode;
  initialSkin: SkinMode;
  embedded: boolean;
  parentOrigin: string;
  interactive: boolean;
  filename: string;
  svgSize: { width: number; height: number };
  verdict: NormalizedDiagram['header']['verdict'];
  metrics: NormalizedDiagram['metrics'];
  participants: NormalizedDiagram['participants'];
  issues: NormalizedDiagram['issues'];
  events: NormalizedDiagram['events'];
  timeline: NormalizedDiagram['timeline'];
}

export function createClientScript(
  diagram: NormalizedDiagram,
  options: {
    locale: Locale;
    theme: ThemeMode;
    skin: SkinMode;
    embedded: boolean;
    parentOrigin: string;
    interactive: boolean;
    svgWidth: number;
    svgHeight: number;
  },
): string {
  const sanitizedVerdict = diagram.header.verdict
    ? {
        ...diagram.header.verdict,
        tone: safeToken(diagram.header.verdict.tone, 'neutral') as NormalizedDiagram['metrics'][number]['tone'],
      }
    : undefined;

  const payload: ClientPayload = {
    messages: MESSAGES,
    initialLocale: options.locale,
    initialTheme: options.theme,
    initialSkin: options.skin,
    embedded: options.embedded,
    parentOrigin: options.parentOrigin,
    interactive: options.interactive,
    filename: slugifyFilename(diagram.meta.title),
    svgSize: { width: options.svgWidth, height: options.svgHeight },
    verdict: sanitizedVerdict,
    metrics: diagram.metrics.map((m) => ({
      ...m,
      tone: safeToken(m.tone, 'neutral') as NormalizedDiagram['metrics'][number]['tone'],
    })),
    participants: diagram.participants.map((p) => ({
      ...p,
      color: safeHexColor(p.color),
    })),
    issues: {
      ...diagram.issues,
      groups: diagram.issues.groups.map((g) => ({
        ...g,
        kind: safeToken(g.kind, 'error') as NormalizedDiagram['issues']['groups'][number]['kind'],
      })),
    },
    events: diagram.events.map((ev) => ({
      ...ev,
      kind: safeToken(ev.kind, 'message') as NormalizedDiagram['events'][number]['kind'],
      style: safeToken(ev.style, 'default') as NormalizedDiagram['events'][number]['style'],
      display: safeToken(ev.display, 'card') as NormalizedDiagram['events'][number]['display'],
      status: safeToken(ev.status, 'ok') as NormalizedDiagram['events'][number]['status'],
      color: safeHexColor(ev.color),
      detail: {
        ...ev.detail,
        steps: ev.detail.steps.map((s) => ({
          ...s,
          kind: safeToken(s.kind, 'action') as NormalizedDiagram['events'][number]['detail']['steps'][number]['kind'],
        })),
        callout: ev.detail.callout
          ? {
              ...ev.detail.callout,
              tone: safeToken(ev.detail.callout.tone, 'neutral') as NormalizedDiagram['metrics'][number]['tone'],
            }
          : undefined,
      },
    })),
    timeline: diagram.timeline.map((entry) => ({
      ...entry,
      role: safeToken(entry.role, 'system') as NormalizedDiagram['timeline'][number]['role'],
      kind: safeToken(entry.kind, 'message') as NormalizedDiagram['timeline'][number]['kind'],
      status: safeToken(entry.status, 'ok') as NormalizedDiagram['timeline'][number]['status'],
      color: safeHexColor(entry.color),
    })),
  };

  return `<script>(function(){
"use strict";
const PRISTINE_HTML = "<!doctype html>\\n" + document.documentElement.outerHTML;
const DATA = ${scriptJson(payload)};
const SVG_NS = "http://www.w3.org/2000/svg";
const CAN_BRIDGE = Boolean(DATA.embedded && DATA.parentOrigin && window.parent && window.parent !== window);
const ISSUE_ORDER = ["termination", "error", "warning", "inefficiency"];
const ISSUE_KEY_MAP = {
  error: "issueKindError",
  warning: "issueKindWarning",
  termination: "issueKindTermination",
  inefficiency: "issueKindInefficiency"
};
const ISSUE_COUNT_KEY_MAP = {
  error: ["issueKindErrorOne", "issueKindErrorOther"],
  warning: ["issueKindWarningOne", "issueKindWarningOther"],
  termination: ["issueKindTerminationOne", "issueKindTerminationOther"],
  inefficiency: ["issueKindInefficiencyOne", "issueKindInefficiencyOther"]
};
const EVENT_KIND_KEY_MAP = {
  message: "kindMessage",
  call: "kindCall",
  lifecycle: "kindLifecycle",
  termination: "kindTermination"
};
const EVENT_STATUS_KEY_MAP = {
  ok: "statusOk",
  error: "statusError",
  warning: "statusWarning",
  pending: "statusPending",
  muted: "statusMuted"
};
const STEP_KIND_KEY_MAP = {
  condition: "detailStepCondition",
  branch: "detailStepBranch",
  action: "detailStepAction",
  switch: "detailStepSwitch",
  note: "detailStepNote",
  resource: "detailStepResource"
};

let locale = DATA.initialLocale === "zh" ? "zh" : "en";
let themeMode = DATA.initialTheme === "light" || DATA.initialTheme === "dark" ? DATA.initialTheme : "auto";
let skinMode = DATA.initialSkin === "studio" ? "studio" : "clean";
let activeDetailIndex = -1;
let activeCardEl = null;
let lastTimelineTrigger = null;
let descObserver = null;
let lockedParticipantId = null;
let searchMatches = [];
let searchCursor = -1;
let toastTimer = null;
let parentReqSeq = 0;

function t(key) {
  const dict = DATA.messages[locale] || DATA.messages.en;
  return dict[key] !== undefined ? dict[key] : (DATA.messages.en[key] || key);
}

function safeUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    if (u.username || u.password) return "";
    return u.toString();
  } catch {
    return "";
  }
}

function emitEvent(name, detail) {
  if (!CAN_BRIDGE) return;
  try {
    window.parent.postMessage({ type: "insightify:event", event: name, detail: detail || null }, DATA.parentOrigin);
  } catch {}
}

function requestParent(type, resultType, body) {
  if (!CAN_BRIDGE) return Promise.reject(new Error("bridge disabled"));
  return new Promise(function(resolve, reject) {
    const requestId = ++parentReqSeq;
    const timeout = setTimeout(function() {
      window.removeEventListener("message", onMsg);
      reject(new Error("timeout"));
    }, 1200);
    function onMsg(ev) {
      if (ev.source !== window.parent || ev.origin !== DATA.parentOrigin) return;
      if (!ev.data || ev.data.type !== resultType || ev.data.requestId !== requestId) return;
      clearTimeout(timeout);
      window.removeEventListener("message", onMsg);
      resolve(ev.data);
    }
    window.addEventListener("message", onMsg);
    try {
      window.parent.postMessage(Object.assign({ type: type, requestId: requestId }, body), DATA.parentOrigin);
    } catch (err) {
      clearTimeout(timeout);
      window.removeEventListener("message", onMsg);
      reject(err);
    }
  });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function makeSvgIcon(kind, size) {
  const s = size || 14;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", String(s));
  svg.setAttribute("height", String(s));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  function add(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function(k) { n.setAttribute(k, String(attrs[k])); });
    svg.appendChild(n);
  }
  if (kind === "copy") {
    add("rect", { x: 8, y: 8, width: 12, height: 12, rx: 2 });
    add("path", { d: "M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" });
  } else if (kind === "info") {
    add("circle", { cx: 12, cy: 12, r: 9 });
    add("path", { d: "M12 11v5" });
    add("circle", { cx: 12, cy: 7.5, r: 0.9, fill: "currentColor", stroke: "none" });
  } else if (kind === "alert") {
    add("path", { d: "M12 3 2 20h20L12 3Z" });
    add("path", { d: "M12 9v5" });
    add("circle", { cx: 12, cy: 17, r: 0.9, fill: "currentColor", stroke: "none" });
  } else if (kind === "themeAuto") {
    add("circle", { cx: 12, cy: 12, r: 9 });
    add("path", { d: "M12 3v18a9 9 0 0 0 0-18Z", fill: "currentColor", stroke: "none", opacity: "0.32" });
  } else if (kind === "themeDark") {
    add("path", { d: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" });
  } else if (kind === "themeLight") {
    add("circle", { cx: 12, cy: 12, r: 4 });
    add("path", { d: "M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" });
  }
  return svg;
}

/* ---------- Text Width & Truncation Helpers (CJK weight = 2) ---------- */
function charWidth(cp) {
  if ((cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xac00 && cp <= 0xd7af) || (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xfe30 && cp <= 0xfe6f) || (cp >= 0xff00 && cp <= 0xff60) || (cp >= 0xffe0 && cp <= 0xffe6) || cp >= 0x20000) {
    return 2;
  }
  return 1;
}

function measureUnits(str) {
  let sum = 0;
  for (const ch of String(str || "")) sum += charWidth(ch.codePointAt(0) || 0);
  return sum;
}

function compactUnits(str, maxUnits) {
  const clean = String(str || "").replace(/\\s+/g, " ").trim();
  const budget = Math.max(4, maxUnits || 24);
  let units = 0;
  let cut = 0;
  for (const ch of clean) {
    const w = charWidth(ch.codePointAt(0) || 0);
    if (units + w > budget) return clean.slice(0, cut).trimEnd() + "…";
    units += w;
    cut += ch.length;
  }
  return clean;
}

function renderShortcutsHintDom(container, hintText) {
  container.replaceChildren();
  const re = /\\bCtrl\\+Wheel\\b|Ctrl\\+滚轮|\\bEsc\\b|\\b0\\b|(?<=^|\\s)\\/(?=\\s)/g;
  let last = 0;
  let m;
  while ((m = re.exec(hintText)) !== null) {
    if (m.index > last) container.appendChild(document.createTextNode(hintText.slice(last, m.index)));
    container.appendChild(el("kbd", "", m[0]));
    last = m.index + m[0].length;
  }
  if (last < hintText.length) container.appendChild(document.createTextNode(hintText.slice(last)));
}

/* ---------- Toast & Clipboard (Clipboard-first, then safe fallback) ---------- */
const toastEl = document.getElementById("ins-toast");
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("is-visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { toastEl.classList.remove("is-visible"); }, 1800);
}

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    area.style.pointerEvents = "none";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (ok) return true;
  } catch {}
  if (CAN_BRIDGE) {
    try {
      const res = await requestParent("insightify:copy", "insightify:copy-result", { text: text });
      if (res && res.success) return true;
    } catch {}
  }
  return false;
}

/* ---------- Pluralized Formatting Helpers ---------- */
function formatParticipantStatusFull(p) {
  if (p.customStatus) return p.customStatus;
  const s = p.stats;
  if (!s || s.totalEvents === 0) return t("noEvents");
  const parts = [s.totalEvents + " " + t(s.totalEvents === 1 ? "participantEventsOne" : "participantEventsOther")];
  if (s.errorCount > 0) parts.push(s.errorCount + " " + t(s.errorCount === 1 ? "participantErrorsOne" : "participantErrorsOther"));
  if (s.warningCount > 0) parts.push(s.warningCount + " " + t(s.warningCount === 1 ? "participantWarningsOne" : "participantWarningsOther"));
  return parts.join(" · ");
}

function formatParticipantStatusLines(p, maxUnits) {
  const full = formatParticipantStatusFull(p);
  if (p.customStatus || measureUnits(full) <= maxUnits) {
    return [compactUnits(full, maxUnits)];
  }
  const s = p.stats;
  if (!s || s.totalEvents === 0) return [compactUnits(full, maxUnits)];
  const line1 = s.totalEvents + " " + t(s.totalEvents === 1 ? "participantEventsOne" : "participantEventsOther");
  const issues = [];
  if (s.errorCount > 0) issues.push(s.errorCount + " " + t(s.errorCount === 1 ? "participantErrorsOne" : "participantErrorsOther"));
  if (s.warningCount > 0) issues.push(s.warningCount + " " + t(s.warningCount === 1 ? "participantWarningsOne" : "participantWarningsOther"));
  if (!issues.length) return [compactUnits(line1, maxUnits)];
  return [compactUnits(line1, maxUnits), compactUnits(issues.join(" · "), maxUnits)];
}

function formatIssuesSummary() {
  const parts = [];
  ISSUE_ORDER.forEach(function(kind) {
    const c = DATA.issues.byKind[kind] || 0;
    if (!c) return;
    const keys = ISSUE_COUNT_KEY_MAP[kind];
    parts.push(c + " " + t(c === 1 ? keys[0] : keys[1]));
  });
  return parts.join(" · ");
}

function formatTimelineEntriesCount(count) {
  return count + " " + t(count === 1 ? "timelineEntriesOne" : "timelineEntriesOther");
}

function formatDuration(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "";
  const roundedMs = Math.round(ms);
  if (roundedMs < 1000) return roundedMs + t("unitMs");
  const secondsVal = Number((ms / 1000).toFixed(2));
  if (secondsVal < 60) return secondsVal + t("unitSec");
  const sep = locale === "zh" ? "" : " ";
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 3600) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return secs === 0 ? (mins + t("unitMin")) : (mins + t("unitMin") + sep + secs + t("unitSec"));
  }
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 1440) {
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return mins === 0 ? (hours + t("unitHour")) : (hours + t("unitHour") + sep + mins + t("unitMin"));
  }
  const totalHours = Math.round(ms / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return hours === 0 ? (days + t("unitDay")) : (days + t("unitDay") + sep + hours + t("unitHour"));
}

function resolveDurationText(durationMs, fallbackLabel) {
  const formatted = formatDuration(durationMs);
  return formatted || fallbackLabel || "";
}

/* ---------- Skin, Theme & Language Settings ---------- */
function syncSegmentedGroup(selector, attrName, activeValue) {
  document.querySelectorAll(selector).forEach(function(btn) {
    const active = btn.getAttribute(attrName) === activeValue;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-checked", active ? "true" : "false");
  });
}

function applySkin(mode, persist) {
  skinMode = mode === "studio" ? "studio" : "clean";
  document.documentElement.dataset.skin = skinMode;
  if (persist && !DATA.embedded) {
    try { window.localStorage.setItem("insightify:skin", skinMode); } catch {}
  }
  syncSegmentedGroup("[data-set-skin]", "data-set-skin", skinMode);
}

function applyTheme(mode, persist) {
  themeMode = mode === "dark" || mode === "light" ? mode : "auto";
  document.documentElement.dataset.theme = themeMode;
  const scheme = themeMode === "light" ? "only light" : themeMode === "dark" ? "dark" : "light dark";
  document.documentElement.style.colorScheme = scheme;
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (colorSchemeMeta) colorSchemeMeta.setAttribute("content", scheme);
  if (persist && !DATA.embedded) {
    try { window.localStorage.setItem("insightify:theme", themeMode); } catch {}
  }
  syncSegmentedGroup("[data-set-theme]", "data-set-theme", themeMode);
}

if (!DATA.embedded && DATA.initialSkin === "clean") {
  try {
    const savedSkin = window.localStorage.getItem("insightify:skin");
    if (savedSkin === "clean" || savedSkin === "studio") skinMode = savedSkin;
  } catch {}
}
applySkin(skinMode, false);

if (!DATA.embedded && DATA.initialTheme === "auto") {
  try {
    const saved = window.localStorage.getItem("insightify:theme");
    if (saved === "auto" || saved === "dark" || saved === "light") themeMode = saved;
  } catch {}
}
applyTheme(themeMode, false);

document.querySelectorAll("[data-set-skin]").forEach(function(btn) {
  btn.addEventListener("click", function() {
    const next = btn.getAttribute("data-set-skin");
    if (next !== "clean" && next !== "studio") return;
    applySkin(next, true);
    emitEvent("skin_change", { skin: next });
  });
});

document.querySelectorAll("[data-set-theme]").forEach(function(btn) {
  btn.addEventListener("click", function() {
    const next = btn.getAttribute("data-set-theme");
    if (next !== "auto" && next !== "light" && next !== "dark") return;
    applyTheme(next, true);
    emitEvent("theme_change", { theme: next });
  });
});

/* ---------- Live Bilingual Switcher ---------- */
function updateParticipantHeadersForLocale() {
  participantNodes.forEach(function(node) {
    const pid = node.dataset.participantId;
    const p = DATA.participants.find(function(item) { return item.id === pid; });
    if (!p) return;
    const fullStatus = formatParticipantStatusFull(p);
    node.setAttribute("title", [p.label, p.sublabel, fullStatus, p.description, t("focusParticipantHint")].filter(Boolean).join(" — "));
    if (DATA.interactive) {
      const colon = locale === "zh" ? "：" : ": ";
      const period = locale === "zh" ? "。" : ". ";
      node.setAttribute("aria-label", p.label + colon + fullStatus + period + t("focusParticipantHint"));
    }
    const statusNode = node.querySelector("[data-participant-status]");
    if (!statusNode || p.customStatus) return;
    const maxUnits = Number(statusNode.getAttribute("data-status-max-units")) || 24;
    const lines = formatParticipantStatusLines(p, maxUnits);
    statusNode.replaceChildren();
    lines.forEach(function(line) {
      statusNode.appendChild(el("span", "", line));
    });
  });
}

function applyLocale(nextLocale, persist) {
  locale = nextLocale === "zh" ? "zh" : "en";
  document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  if (persist && !DATA.embedded) {
    try { window.localStorage.setItem("insightify:locale", locale); } catch {}
  }
  syncSegmentedGroup("[data-set-locale]", "data-set-locale", locale);
  document.querySelectorAll("[data-i18n]").forEach(function(node) {
    const key = node.getAttribute("data-i18n");
    if (key) node.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-kbd]").forEach(function(node) {
    const key = node.getAttribute("data-i18n-kbd");
    if (key) renderShortcutsHintDom(node, t(key));
  });
  document.querySelectorAll("[data-i18n-title]").forEach(function(node) {
    const key = node.getAttribute("data-i18n-title");
    if (key) node.setAttribute("title", t(key));
  });
  document.querySelectorAll("[data-i18n-aria]").forEach(function(node) {
    const key = node.getAttribute("data-i18n-aria");
    if (key) node.setAttribute("aria-label", t(key));
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(function(node) {
    const key = node.getAttribute("data-i18n-placeholder");
    if (key) node.setAttribute("placeholder", t(key));
  });
  document.querySelectorAll("[data-metric-label-key]").forEach(function(node) {
    const key = node.getAttribute("data-metric-label-key");
    if (key) node.textContent = t(key);
  });
  document.querySelectorAll("[data-metric-unit-key]").forEach(function(node) {
    const key = node.getAttribute("data-metric-unit-key");
    if (key) node.textContent = t(key);
  });
  document.querySelectorAll("[data-metric-duration-ms]").forEach(function(node) {
    const rawMs = node.getAttribute("data-metric-duration-ms");
    if (rawMs === null || rawMs === "") return;
    const ms = Number(rawMs);
    if (!Number.isFinite(ms)) return;
    if (!node.querySelector("[data-metric-unit-key]")) {
      const valNode = node.querySelector("span") || node;
      const formatted = formatDuration(ms);
      if (formatted) valNode.textContent = formatted;
    }
  });
  document.querySelectorAll("[data-duration-ms]").forEach(function(node) {
    const rawMs = node.getAttribute("data-duration-ms");
    if (rawMs === null || rawMs === "") return;
    const ms = Number(rawMs);
    const formatted = formatDuration(ms);
    if (formatted) node.textContent = formatted;
  });
  document.querySelectorAll("[data-lifecycle-dot]").forEach(function(node) {
    const idx = Number(node.dataset.messageIndex);
    const ev = DATA.events[idx];
    const card = node.querySelector(".flow-card");
    if (!ev || !card) return;
    const timePrefix = ev.timeLabel ? (ev.timeLabel + " ") : "";
    const durEl = card.querySelector("[data-duration-ms]");
    const durSuffix = durEl && durEl.textContent ? (" · " + durEl.textContent) : "";
    card.setAttribute("aria-label", timePrefix + ev.label + durSuffix);
  });
  document.querySelectorAll(".ins-meta-colon").forEach(function(node) {
    node.textContent = locale === "zh" ? "：" : ":";
  });
  inlineNodes.forEach(function(node) {
    const idx = Number(node.dataset.messageIndex);
    const ev = DATA.events[idx];
    const card = node.querySelector(".flow-card");
    if (ev && card) {
      const colon = locale === "zh" ? "：" : ": ";
      const isExpanded = card.getAttribute("aria-expanded") === "true";
      card.setAttribute("aria-label", t(isExpanded ? "collapseText" : "expandText") + colon + ev.label);
    }
  });
  updateParticipantHeadersForLocale();
  const issuesSummaryEl = document.getElementById("ins-issues-summary");
  if (issuesSummaryEl) issuesSummaryEl.textContent = formatIssuesSummary();
  updateFocusChip();
  updateSearchCount();
  if (verdictPopover && !verdictPopover.hidden) renderVerdictPopover();
  if (issuesPopover && !issuesPopover.hidden) renderIssuesPopover();
  if (detailDialog && detailDialog.open && activeDetailIndex >= 0) {
    const prevScroll = detailBody ? detailBody.scrollTop : 0;
    const descOpen = Boolean(detailBody && detailBody.querySelector(".detail-desc-disclosure[open]"));
    const rawOpen = Boolean(detailBody && detailBody.querySelector(".detail-raw[open]"));
    populateDetailDialog(activeDetailIndex, { descOpen: descOpen, rawOpen: rawOpen });
    if (detailBody) detailBody.scrollTop = prevScroll;
  }
  if (timelineDialog && timelineDialog.open) {
    const prevTlScroll = timelineBody ? timelineBody.scrollTop : 0;
    renderTimelineList();
    if (timelineBody) timelineBody.scrollTop = prevTlScroll;
  }
}

document.querySelectorAll("[data-set-locale]").forEach(function(btn) {
  btn.addEventListener("click", function() {
    const next = btn.getAttribute("data-set-locale");
    if (next !== "en" && next !== "zh") return;
    applyLocale(next, true);
    emitEvent("locale_change", { locale: locale });
  });
});

/* ---------- Identity Copy Chips ---------- */
document.querySelectorAll("[data-copy-value]").forEach(function(btn) {
  btn.addEventListener("click", async function() {
    const value = btn.getAttribute("data-copy-value") || "";
    const ok = await copyText(value);
    showToast(ok ? t("toastCopied") : t("copyFailed"));
    emitEvent("identity_copy", { ok: ok });
  });
});

/* ---------- Floating Popover Positioning ---------- */
function positionPopover(popover, anchor, alignRight) {
  const rect = anchor.getBoundingClientRect();
  popover.style.top = "0px";
  popover.style.left = "0px";
  const popRect = popover.getBoundingClientRect();
  let top = rect.bottom + 8;
  if (top + popRect.height > window.innerHeight - 12 && rect.top - popRect.height - 8 > 12) {
    top = rect.top - popRect.height - 8;
  }
  top = Math.max(10, Math.min(window.innerHeight - popRect.height - 10, top));
  let left = alignRight ? rect.right - popRect.width : rect.left;
  left = Math.max(12, Math.min(window.innerWidth - popRect.width - 12, left));
  popover.style.top = Math.round(top) + "px";
  popover.style.left = Math.round(left) + "px";
}

/* ---------- Context, Settings & Shortcuts Popovers ---------- */
const contextBtn = document.getElementById("ins-context-btn");
const contextPopover = document.getElementById("ins-context-popover");
const contextCloseBtn = document.getElementById("ins-context-close");
const settingsBtn = document.getElementById("ins-settings-btn");
const settingsPopover = document.getElementById("ins-settings-popover");
const settingsCloseBtn = document.getElementById("ins-settings-close");
const shortcutsBtn = document.getElementById("ins-shortcuts-btn");
const shortcutsPopover = document.getElementById("ins-shortcuts-popover");
const shortcutsCloseBtn = document.getElementById("ins-shortcuts-close");

function closeContextPopover(restoreFocus) {
  if (!contextPopover || !contextBtn) return;
  const wasOpen = !contextPopover.hidden;
  contextPopover.hidden = true;
  contextBtn.classList.remove("is-active");
  contextBtn.setAttribute("aria-expanded", "false");
  if (wasOpen && restoreFocus) contextBtn.focus();
}

function openContextPopover() {
  if (!contextPopover || !contextBtn) return;
  closeVerdictPopover(false);
  closeIssuesPopover(false);
  closeSettingsPopover(false);
  closeShortcutsPopover(false);
  contextPopover.hidden = false;
  contextBtn.classList.add("is-active");
  contextBtn.setAttribute("aria-expanded", "true");
  positionPopover(contextPopover, contextBtn, true);
  if (contextCloseBtn) contextCloseBtn.focus();
  emitEvent("context_open");
}

function closeSettingsPopover(restoreFocus) {
  if (!settingsPopover || !settingsBtn) return;
  const wasOpen = !settingsPopover.hidden;
  settingsPopover.hidden = true;
  settingsBtn.classList.remove("is-active");
  settingsBtn.setAttribute("aria-expanded", "false");
  if (wasOpen && restoreFocus) settingsBtn.focus();
}

function openSettingsPopover() {
  if (!settingsPopover || !settingsBtn) return;
  closeVerdictPopover(false);
  closeIssuesPopover(false);
  closeContextPopover(false);
  closeShortcutsPopover(false);
  settingsPopover.hidden = false;
  settingsBtn.classList.add("is-active");
  settingsBtn.setAttribute("aria-expanded", "true");
  positionPopover(settingsPopover, settingsBtn, true);
  if (settingsCloseBtn) settingsCloseBtn.focus();
}

function closeShortcutsPopover(restoreFocus) {
  if (!shortcutsPopover || !shortcutsBtn) return;
  const wasOpen = !shortcutsPopover.hidden;
  shortcutsPopover.hidden = true;
  shortcutsBtn.classList.remove("is-active");
  shortcutsBtn.setAttribute("aria-expanded", "false");
  if (wasOpen && restoreFocus) shortcutsBtn.focus();
}

function openShortcutsPopover() {
  if (!shortcutsPopover || !shortcutsBtn) return;
  closeVerdictPopover(false);
  closeIssuesPopover(false);
  closeContextPopover(false);
  closeSettingsPopover(false);
  shortcutsPopover.hidden = false;
  shortcutsBtn.classList.add("is-active");
  shortcutsBtn.setAttribute("aria-expanded", "true");
  positionPopover(shortcutsPopover, shortcutsBtn, true);
  if (shortcutsCloseBtn) shortcutsCloseBtn.focus();
}

if (contextBtn && contextPopover) {
  contextBtn.addEventListener("click", function(ev) {
    ev.stopPropagation();
    if (contextPopover.hidden) openContextPopover();
    else closeContextPopover(true);
  });
  if (contextCloseBtn) {
    contextCloseBtn.addEventListener("click", function() { closeContextPopover(true); });
  }
}

if (settingsBtn && settingsPopover) {
  settingsBtn.addEventListener("click", function(ev) {
    ev.stopPropagation();
    if (settingsPopover.hidden) openSettingsPopover();
    else closeSettingsPopover(true);
  });
  if (settingsCloseBtn) {
    settingsCloseBtn.addEventListener("click", function() { closeSettingsPopover(true); });
  }
}

if (shortcutsBtn && shortcutsPopover) {
  shortcutsBtn.addEventListener("click", function(ev) {
    ev.stopPropagation();
    if (shortcutsPopover.hidden) openShortcutsPopover();
    else closeShortcutsPopover(true);
  });
  if (shortcutsCloseBtn) {
    shortcutsCloseBtn.addEventListener("click", function() { closeShortcutsPopover(true); });
  }
}

/* ---------- Verdict Popover ---------- */
const verdictBtn = document.getElementById("ins-verdict-help");
const verdictPopover = document.getElementById("ins-verdict-popover");
let verdictLocked = false;
let verdictHoverTimer = null;

function renderVerdictPopover() {
  if (!verdictPopover || !DATA.verdict) return;
  const v = DATA.verdict;
  verdictPopover.replaceChildren();
  const head = el("div", "ins-popover-head");
  const titleWrap = el("div", "");
  const titleSpan = el("span", "ins-popover-title", v.label || t("verdictDefaultLabel"));
  titleSpan.id = "ins-verdict-popover-title";
  titleWrap.appendChild(titleSpan);
  head.appendChild(titleWrap);
  if (v.status) {
    head.appendChild(el("span", "ins-verdict-pill tone-" + v.tone, v.status));
  }
  verdictPopover.appendChild(head);
  if (v.category || v.code) {
    const meta = el("div", "ins-verdict-meta");
    if (v.category) {
      meta.appendChild(el("span", "", t("verdictCategoryLabel") + ":"));
      meta.appendChild(el("strong", "", v.category));
    }
    if (v.code) {
      meta.appendChild(el("code", "ins-verdict-code", v.code));
    }
    verdictPopover.appendChild(meta);
  }
  if (v.summary) {
    verdictPopover.appendChild(el("p", "ins-verdict-body", v.summary));
  }
}

function openVerdictPopover() {
  if (!verdictPopover || !verdictBtn || !DATA.verdict) return;
  closeIssuesPopover(false);
  closeContextPopover(false);
  closeSettingsPopover(false);
  closeShortcutsPopover(false);
  renderVerdictPopover();
  verdictPopover.hidden = false;
  verdictBtn.classList.add("is-active");
  verdictBtn.setAttribute("aria-expanded", "true");
  positionPopover(verdictPopover, verdictBtn, true);
}

function closeVerdictPopover(restoreFocus) {
  if (!verdictPopover || !verdictBtn) return;
  const wasOpen = !verdictPopover.hidden;
  verdictLocked = false;
  verdictPopover.hidden = true;
  verdictBtn.classList.remove("is-active");
  verdictBtn.setAttribute("aria-expanded", "false");
  if (wasOpen && restoreFocus) verdictBtn.focus();
}

if (verdictBtn && verdictPopover) {
  verdictBtn.addEventListener("click", function(ev) {
    ev.stopPropagation();
    if (verdictLocked) {
      closeVerdictPopover(true);
    } else {
      verdictLocked = true;
      openVerdictPopover();
      emitEvent("verdict_open");
    }
  });
  verdictBtn.addEventListener("mouseenter", function() {
    if (verdictHoverTimer) clearTimeout(verdictHoverTimer);
    openVerdictPopover();
  });
  verdictBtn.addEventListener("mouseleave", function() {
    if (verdictLocked) return;
    verdictHoverTimer = setTimeout(function() { closeVerdictPopover(false); }, 160);
  });
  verdictPopover.addEventListener("mouseenter", function() {
    if (verdictHoverTimer) clearTimeout(verdictHoverTimer);
  });
  verdictPopover.addEventListener("mouseleave", function() {
    if (verdictLocked) return;
    verdictHoverTimer = setTimeout(function() { closeVerdictPopover(false); }, 160);
  });
}

/* ---------- Issues / Diagnostics Popover ---------- */
const issuesBtn = document.getElementById("ins-issues-btn");
const issuesPopover = document.getElementById("ins-issues-popover");

function syncIssuesScrollFade() {
  if (!issuesPopover) return;
  const wrap = issuesPopover.querySelector(".ins-issues-body");
  const list = issuesPopover.querySelector(".ins-issues-list");
  if (!wrap || !list) return;
  const moreBelow = list.scrollHeight - list.scrollTop - list.clientHeight > 6;
  wrap.classList.toggle("has-more-below", moreBelow);
}

function renderIssuesPopover() {
  if (!issuesPopover) return;
  issuesPopover.replaceChildren();
  const head = el("div", "ins-popover-head");
  const headLeft = el("div", "ins-issues-head-left");
  const titleEl = el("strong", "ins-popover-title", t("issuesDialogTitle"));
  titleEl.id = "ins-issues-popover-title";
  headLeft.appendChild(titleEl);
  const groupCount = DATA.issues.groups.length;
  const countChip = groupCount > 0
    ? (groupCount + (locale === "zh" ? "" : " ") + (groupCount === 1 ? t("issuesGroupsOne") : t("issuesGroupsOther")))
    : "";
  const summary = formatIssuesSummary();
  const subText = [countChip, summary].filter(Boolean).join(" · ");
  if (subText) headLeft.appendChild(el("span", "ins-popover-sub", subText));
  const closeBtn = el("button", "ins-popover-close", "×");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", t("close"));
  closeBtn.addEventListener("click", function() { closeIssuesPopover(true); });
  head.append(headLeft, closeBtn);
  issuesPopover.appendChild(head);

  const bodyWrap = el("div", "ins-issues-body");
  const list = el("div", "ins-issues-list");
  if (!DATA.issues.groups.length) {
    list.appendChild(el("p", "ins-empty", t("issuesEmpty")));
  } else {
    DATA.issues.groups.forEach(function(group) {
      const row = el("article", "ins-issue-row");
      const kindBadge = el("span", "ins-issue-kind kind-" + group.kind, t(ISSUE_KEY_MAP[group.kind]));
      const content = el("div", "ins-issue-content");
      const sourceRow = el("div", "ins-issue-source");
      const srcNorm = String(group.source || "").trim().toLowerCase();
      const actNorm = String(group.actor || "").trim().toLowerCase();
      sourceRow.appendChild(el("strong", "", group.source));
      if (group.actor && actNorm !== srcNorm) {
        sourceRow.appendChild(el("span", "ins-issue-actor", group.actor));
      }
      content.appendChild(sourceRow);
      if (group.message) content.appendChild(el("p", "ins-issue-msg", group.message));
      if (group.detail) content.appendChild(el("p", "ins-issue-detail", group.detail));

      group.occurrences.forEach(function(occ) {
        const occRow = el("div", "ins-issue-occ");
        if (occ.timeLabel) occRow.appendChild(el("time", "", occ.timeLabel));
        const metaParts = [];
        if (occ.actor) metaParts.push(occ.actor);
        const occDur = resolveDurationText(occ.durationMs, occ.durationLabel);
        if (occDur) metaParts.push(t("durationPrefix") + " " + occDur);
        if (metaParts.length) occRow.appendChild(el("span", "", metaParts.join(" · ")));
        if (occ.eventId) {
          const locateBtn = el("button", "ins-locate-btn", t("locateNode"));
          locateBtn.type = "button";
          locateBtn.title = t("locateNodeTitle");
          locateBtn.setAttribute("data-locate-event-id", occ.eventId);
          locateBtn.addEventListener("click", function() {
            closeIssuesPopover(false);
            locateEvent(occ.eventId);
            emitEvent("issue_locate", { eventId: occ.eventId });
          });
          occRow.appendChild(locateBtn);
        }
        content.appendChild(occRow);
      });

      row.append(kindBadge, content);
      if (group.count > 1) {
        row.appendChild(el("span", "ins-issue-repeat", group.count + t("issueCountSuffix")));
      }
      list.appendChild(row);
    });
  }
  list.addEventListener("scroll", syncIssuesScrollFade, { passive: true });
  const fade = el("div", "ins-scroll-fade");
  fade.setAttribute("aria-hidden", "true");
  bodyWrap.append(list, fade);
  issuesPopover.appendChild(bodyWrap);
}

function openIssuesPopover() {
  if (!issuesPopover || !issuesBtn) return;
  closeVerdictPopover(false);
  closeContextPopover(false);
  closeSettingsPopover(false);
  closeShortcutsPopover(false);
  renderIssuesPopover();
  issuesPopover.hidden = false;
  issuesBtn.setAttribute("aria-expanded", "true");
  positionPopover(issuesPopover, issuesBtn, true);
  requestAnimationFrame(syncIssuesScrollFade);
  const firstBtn = issuesPopover.querySelector("button");
  if (firstBtn) firstBtn.focus();
  emitEvent("issues_open");
}

function closeIssuesPopover(restoreFocus) {
  if (!issuesPopover || !issuesBtn) return;
  const wasOpen = !issuesPopover.hidden;
  issuesPopover.hidden = true;
  issuesBtn.setAttribute("aria-expanded", "false");
  if (wasOpen && restoreFocus) issuesBtn.focus();
}

if (issuesBtn && issuesPopover) {
  issuesBtn.addEventListener("click", function(ev) {
    ev.stopPropagation();
    if (issuesPopover.hidden) openIssuesPopover();
    else closeIssuesPopover(true);
  });
}

/* ---------- Canvas Intrinsic-Pixel Zoom, Pan, Focus, Locate & Search ---------- */
const panelEl = document.getElementById("ins-panel");
const canvasEl = document.getElementById("ins-canvas");
const stageEl = document.getElementById("ins-stage");
const svgEl = canvasEl ? canvasEl.querySelector("svg") : null;
const eventNodes = stageEl ? Array.from(stageEl.querySelectorAll("[data-message-index]")) : [];
const eventVectors = svgEl ? Array.from(svgEl.querySelectorAll("[data-event-arrow]")) : [];
const participantNodes = stageEl ? Array.from(stageEl.querySelectorAll("[data-participant-id]")) : [];
const participantLines = svgEl ? Array.from(svgEl.querySelectorAll("[data-participant-line]")) : [];
const zoomLabelEl = document.getElementById("ins-zoom-reset");
const focusChipEl = document.getElementById("ins-focus-chip");
const focusChipNameEl = document.getElementById("ins-focus-name");
const focusClearBtn = document.getElementById("ins-focus-clear");

const baseW = DATA.svgSize.width || 1080;
const baseH = DATA.svgSize.height || 560;
const view = { scale: 1 };
let dragState = null;

function updatePannableState() {
  if (!panelEl || !canvasEl) return;
  const canPan = panelEl.scrollWidth > panelEl.clientWidth + 2 || panelEl.scrollHeight > panelEl.clientHeight + 2;
  canvasEl.classList.toggle("is-pannable", canPan);
}

function applyView() {
  if (!canvasEl) return;
  const targetW = Math.max(240, Math.round(baseW * view.scale));
  const targetH = Math.max(200, Math.round(baseH * view.scale));
  canvasEl.style.width = targetW + "px";
  canvasEl.style.height = targetH + "px";
  if (stageEl) {
    stageEl.style.transform = view.scale === 1 ? "none" : ("scale(" + view.scale + ")");
  }
  if (zoomLabelEl) zoomLabelEl.textContent = Math.round(view.scale * 100) + "%";
  updatePannableState();
}

function zoom(nextScale, anchor) {
  const clamped = Math.max(0.25, Math.min(3.0, Math.round(nextScale * 100) / 100));
  const oldScale = view.scale;
  if (clamped === oldScale) return;
  let scrollAnchorX = 0;
  let scrollAnchorY = 0;
  let relX = 0.5;
  let relY = 0.5;
  if (panelEl) {
    relX = anchor ? anchor.ratioX : 0.5;
    relY = anchor ? anchor.ratioY : 0.5;
    scrollAnchorX = (panelEl.scrollLeft + panelEl.clientWidth * relX) / oldScale;
    scrollAnchorY = (panelEl.scrollTop + panelEl.clientHeight * relY) / oldScale;
  }
  view.scale = clamped;
  applyView();
  if (panelEl) {
    panelEl.scrollLeft = Math.max(0, scrollAnchorX * clamped - panelEl.clientWidth * relX);
    panelEl.scrollTop = Math.max(0, scrollAnchorY * clamped - panelEl.clientHeight * relY);
  }
}

function resetZoom() {
  view.scale = 1;
  applyView();
}

function fitToViewport(instant) {
  if (!panelEl) {
    resetZoom();
    return;
  }
  const availW = Math.max(240, panelEl.clientWidth - 16);
  const fitScale = Math.max(0.25, Math.min(1, Math.floor((availW / baseW) * 100) / 100));
  view.scale = fitScale;
  applyView();
  panelEl.scrollTo({ left: 0, top: 0, behavior: instant ? "auto" : "smooth" });
}

if (DATA.interactive && canvasEl && stageEl && panelEl) {
  const zIn = document.getElementById("ins-zoom-in");
  const zOut = document.getElementById("ins-zoom-out");
  const zReset = document.getElementById("ins-zoom-reset");
  const zFit = document.getElementById("ins-zoom-fit");
  if (zIn) zIn.addEventListener("click", function() { zoom(view.scale + 0.15); emitEvent("zoom_in"); });
  if (zOut) zOut.addEventListener("click", function() { zoom(view.scale - 0.15); emitEvent("zoom_out"); });
  if (zReset) zReset.addEventListener("click", function() { resetZoom(); emitEvent("zoom_reset"); });
  if (zFit) zFit.addEventListener("click", function() { fitToViewport(false); emitEvent("zoom_fit"); });

  canvasEl.addEventListener("wheel", function(ev) {
    if (!ev.ctrlKey && !ev.metaKey) return;
    ev.preventDefault();
    const rect = panelEl.getBoundingClientRect();
    const step = ev.deltaY < 0 ? 0.12 : -0.12;
    zoom(view.scale + step, {
      ratioX: (ev.clientX - rect.left) / Math.max(1, rect.width),
      ratioY: (ev.clientY - rect.top) / Math.max(1, rect.height)
    });
  }, { passive: false });

  canvasEl.addEventListener("pointerdown", function(ev) {
    if (ev.button !== 0 || !canvasEl.classList.contains("is-pannable")) return;
    if (ev.target.closest("[data-message-card],[data-inline-message],[data-participant-id],a,button")) return;
    dragState = { x: ev.clientX, y: ev.clientY, sl: panelEl.scrollLeft, st: panelEl.scrollTop };
    canvasEl.setPointerCapture(ev.pointerId);
    canvasEl.classList.add("is-panning");
  });
  canvasEl.addEventListener("pointermove", function(ev) {
    if (!dragState) return;
    panelEl.scrollLeft = dragState.sl - (ev.clientX - dragState.x);
    panelEl.scrollTop = dragState.st - (ev.clientY - dragState.y);
  });
  function stopDrag(ev) {
    if (!dragState) return;
    dragState = null;
    canvasEl.classList.remove("is-panning");
    try { canvasEl.releasePointerCapture(ev.pointerId); } catch {}
  }
  canvasEl.addEventListener("pointerup", stopDrag);
  canvasEl.addEventListener("pointercancel", stopDrag);
  window.addEventListener("resize", updatePannableState);
  applyView();
  requestAnimationFrame(function() {
    if (panelEl.clientWidth > 0) {
      fitToViewport(true);
    }
  });
}

/* ---------- Participant Focus ---------- */
function updateFocusChip() {
  if (!focusChipEl || !focusChipNameEl) return;
  if (!lockedParticipantId) {
    focusChipEl.hidden = true;
    return;
  }
  const p = DATA.participants.find(function(item) { return item.id === lockedParticipantId; });
  focusChipNameEl.textContent = t("focusingPrefix") + (p ? p.label : lockedParticipantId);
  focusChipEl.hidden = false;
}

function clearParticipantFocus() {
  lockedParticipantId = null;
  participantNodes.forEach(function(n) { n.classList.remove("is-focused", "is-muted"); });
  participantLines.forEach(function(n) { n.classList.remove("is-focused", "is-muted"); });
  eventNodes.forEach(function(n) { n.classList.remove("is-muted"); });
  eventVectors.forEach(function(n) { n.classList.remove("is-muted"); });
  updateFocusChip();
}

function focusParticipant(participantId) {
  if (lockedParticipantId === participantId) {
    clearParticipantFocus();
    emitEvent("participant_unfocus", { participantId: participantId });
    return;
  }
  clearParticipantFocus();
  lockedParticipantId = participantId;
  participantNodes.forEach(function(n) {
    if (n.dataset.participantId === participantId) n.classList.add("is-focused");
    else n.classList.add("is-muted");
  });
  participantLines.forEach(function(n) {
    if (n.dataset.participantLine === participantId) n.classList.add("is-focused");
    else n.classList.add("is-muted");
  });
  eventNodes.forEach(function(n, idx) {
    if (n.dataset.from !== participantId && n.dataset.to !== participantId) {
      n.classList.add("is-muted");
      if (eventVectors[idx]) eventVectors[idx].classList.add("is-muted");
    }
  });
  updateFocusChip();
  emitEvent("participant_focus", { participantId: participantId });
}

if (DATA.interactive) {
  participantNodes.forEach(function(node) {
    node.addEventListener("click", function(ev) {
      ev.stopPropagation();
      focusParticipant(node.dataset.participantId);
    });
    node.addEventListener("keydown", function(ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        focusParticipant(node.dataset.participantId);
      }
    });
  });
  if (focusClearBtn) {
    focusClearBtn.addEventListener("click", function() { clearParticipantFocus(); });
  }
}

/* ---------- Scroll & Locate Node ---------- */
function scrollNodeIntoCenter(node) {
  if (!panelEl || !node) return;
  const target = node.getBoundingClientRect();
  const vp = panelEl.getBoundingClientRect();
  const nextTop = panelEl.scrollTop + target.top - vp.top - panelEl.clientHeight / 2 + target.height / 2;
  const nextLeft = panelEl.scrollLeft + target.left - vp.left - panelEl.clientWidth / 2 + target.width / 2;
  panelEl.scrollTo({ top: Math.max(0, nextTop), left: Math.max(0, nextLeft), behavior: "smooth" });
}

function locateEvent(eventId) {
  const node = eventNodes.find(function(n) {
    return n.dataset.eventId === eventId || n.dataset.nodeId === eventId;
  });
  if (!node) return;
  resetZoom();
  clearParticipantFocus();
  eventNodes.forEach(function(n) { n.classList.remove("is-selected", "is-locating"); });
  node.classList.add("is-selected");
  void node.getBoundingClientRect();
  node.classList.add("is-locating");
  scrollNodeIntoCenter(node);
  const card = node.querySelector(".flow-card");
  if (card) card.focus({ preventScroll: true });
}

/* ---------- In-Diagram Search ---------- */
const searchInput = document.getElementById("ins-search-input");
const searchCountEl = document.getElementById("ins-search-count");
const searchNavEl = document.getElementById("ins-search-nav");
const searchPrevBtn = document.getElementById("ins-search-prev");
const searchNextBtn = document.getElementById("ins-search-next");
const searchClearBtn = document.getElementById("ins-search-clear");

function updateSearchCount() {
  if (!searchCountEl || !searchInput) return;
  const q = searchInput.value.trim();
  if (!q) {
    searchCountEl.textContent = "";
    if (searchNavEl) searchNavEl.hidden = true;
    if (searchPrevBtn) searchPrevBtn.disabled = true;
    if (searchNextBtn) searchNextBtn.disabled = true;
    if (searchClearBtn) searchClearBtn.hidden = true;
    return;
  }
  if (searchClearBtn) searchClearBtn.hidden = false;
  if (searchMatches.length === 0) {
    searchCountEl.textContent = t("searchNoMatches");
    if (searchNavEl) searchNavEl.hidden = true;
    if (searchPrevBtn) searchPrevBtn.disabled = true;
    if (searchNextBtn) searchNextBtn.disabled = true;
  } else {
    searchCountEl.textContent = (searchCursor + 1) + " / " + searchMatches.length;
    if (searchNavEl) searchNavEl.hidden = false;
    if (searchPrevBtn) searchPrevBtn.disabled = false;
    if (searchNextBtn) searchNextBtn.disabled = false;
  }
}

function highlightSearchCursor(shouldScroll) {
  eventNodes.forEach(function(n) { n.classList.remove("is-search-current"); });
  if (searchCursor < 0 || searchCursor >= searchMatches.length) return;
  const activeIdx = searchMatches[searchCursor];
  const node = eventNodes[activeIdx];
  if (!node) return;
  node.classList.add("is-search-current");
  if (shouldScroll) scrollNodeIntoCenter(node);
}

function runSearch(query) {
  const q = query.trim().toLowerCase();
  searchMatches = [];
  searchCursor = -1;
  eventNodes.forEach(function(n) {
    n.classList.remove("is-search-match", "is-search-dimmed", "is-search-current");
  });
  eventVectors.forEach(function(v) {
    v.classList.remove("is-search-dimmed");
  });
  if (!q) {
    updateSearchCount();
    return;
  }
  DATA.events.forEach(function(ev, idx) {
    const node = eventNodes[idx];
    const vec = eventVectors[idx];
    if (!node) return;
    if ((ev.searchText || "").indexOf(q) >= 0) {
      searchMatches.push(idx);
      node.classList.add("is-search-match");
    } else {
      node.classList.add("is-search-dimmed");
      if (vec) vec.classList.add("is-search-dimmed");
    }
  });
  if (searchMatches.length > 0) {
    searchCursor = 0;
    highlightSearchCursor(true);
  }
  updateSearchCount();
}

function stepSearch(delta) {
  if (!searchMatches.length) return;
  searchCursor = (searchCursor + delta + searchMatches.length) % searchMatches.length;
  highlightSearchCursor(true);
  updateSearchCount();
}

if (DATA.interactive && searchInput) {
  searchInput.addEventListener("input", function() { runSearch(searchInput.value); });
  searchInput.addEventListener("keydown", function(ev) {
    if (ev.key === "Enter") {
      ev.preventDefault();
      stepSearch(ev.shiftKey ? -1 : 1);
    } else if (ev.key === "Escape") {
      if (searchInput.value) {
        searchInput.value = "";
        runSearch("");
      }
      searchInput.blur();
    }
  });
  if (searchPrevBtn) searchPrevBtn.addEventListener("click", function() { stepSearch(-1); });
  if (searchNextBtn) searchNextBtn.addEventListener("click", function() { stepSearch(1); });
  if (searchClearBtn) searchClearBtn.addEventListener("click", function() {
    searchInput.value = "";
    runSearch("");
    searchInput.focus();
  });
}

/* ---------- Inline Expandable Cards ---------- */
const inlineNodes = stageEl ? Array.from(stageEl.querySelectorAll("[data-inline-message]")) : [];

function setInlineExpanded(node, expanded) {
  const card = node.querySelector(".flow-card");
  if (!card) return;
  const textEl = card.querySelector(".ins-inline-text");
  const idx = Number(node.dataset.messageIndex);
  const ev = DATA.events[idx];
  card.setAttribute("aria-expanded", String(expanded));
  card.classList.toggle("is-expanded", expanded);
  node.classList.toggle("is-expanded-node", expanded);
  const colon = locale === "zh" ? "：" : ": ";
  const labelText = ev ? ev.label : (node.dataset.compactText || "");
  if (labelText) {
    card.setAttribute("aria-label", t(expanded ? "collapseText" : "expandText") + colon + labelText);
  }
  if (expanded) {
    if (textEl) {
      textEl.textContent = node.dataset.expandedText || node.dataset.compactText || node.dataset.fullLabel || "";
    }
    node.style.left = (node.dataset.expandedX || node.dataset.collapsedX || "24") + "px";
    node.style.width = (node.dataset.expandedWidth || "460") + "px";
    card.scrollTop = 0;
  } else {
    if (textEl) {
      textEl.textContent = node.dataset.compactText || (ev ? ev.label : "");
    }
    node.style.left = (node.dataset.collapsedX || "24") + "px";
    node.style.width = (node.dataset.collapsedWidth || "280") + "px";
  }
}

if (DATA.interactive) {
  inlineNodes.forEach(function(node) {
    const card = node.querySelector(".flow-card");
    if (!card) return;
    const textEl = card.querySelector(".ins-inline-text");
    if (textEl && textEl.scrollWidth > textEl.clientWidth + 1) {
      node.dataset.expandable = "true";
    }
    const detailBtn = node.querySelector("[data-open-detail]");
    if (detailBtn) {
      detailBtn.addEventListener("click", function(ev) {
        ev.stopPropagation();
        openDetailDialog(node, detailBtn);
      });
      detailBtn.addEventListener("keydown", function(ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.stopPropagation();
        }
      });
    }
    function toggle() {
      const next = card.getAttribute("aria-expanded") !== "true";
      inlineNodes.forEach(function(other) {
        if (other !== node) setInlineExpanded(other, false);
      });
      setInlineExpanded(node, next);
      emitEvent(next ? "inline_expand" : "inline_collapse", { eventId: node.dataset.eventId });
    }
    card.addEventListener("click", function(ev) {
      if (ev.target && ev.target.closest("[data-open-detail]")) return;
      ev.stopPropagation();
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && (card.contains(sel.anchorNode) || card.contains(sel.focusNode))) return;
      toggle();
    });
    card.addEventListener("keydown", function(ev) {
      if (ev.target && ev.target.closest("[data-open-detail]")) return;
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggle();
      }
    });
  });
}

/* ---------- Detail Dialog Rendering (Safe DOM Construction Only) ---------- */
const detailDialog = document.getElementById("event-detail");
const detailBody = document.getElementById("detail-body");
const detailCloseBtn = document.getElementById("detail-close");

function normalizeHighlightPath(rawPath) {
  return String(rawPath || "").replace(/\\[(\\d+)\\]/g, ".$1").replace(/^\\./, "");
}

function renderJsonWithHighlights(text, highlights) {
  const pre = el("pre", "detail-pre", text);
  if (!highlights || !highlights.length) return pre;
  let parsed;
  try { parsed = JSON.parse(text); } catch { return pre; }
  const normalizedHighlights = highlights.map(function(h) {
    return Object.assign({}, h, { normPath: normalizeHighlightPath(h.path) });
  });
  pre.replaceChildren();
  function matchHighlight(pathStr, value) {
    return normalizedHighlights.find(function(h) {
      if (h.normPath !== pathStr) return false;
      return h.hasValue ? Object.is(h.value, value) : true;
    });
  }
  function walk(current, pathArr, depth) {
    if (current === null || typeof current !== "object") {
      pre.appendChild(document.createTextNode(JSON.stringify(current)));
      return;
    }
    const isArr = Array.isArray(current);
    const entries = Object.entries(current);
    pre.appendChild(document.createTextNode(isArr ? "[" : "{"));
    entries.forEach(function(entry, idx) {
      const key = entry[0];
      const val = entry[1];
      const nextPath = pathArr.concat(key);
      const pathStr = nextPath.join(".");
      const prefix = isArr ? "" : JSON.stringify(key) + ": ";
      pre.appendChild(document.createTextNode("\\n" + "  ".repeat(depth + 1)));
      const hl = matchHighlight(pathStr, val);
      if (hl) {
        const mark = document.createElement("mark");
        mark.className = "io-error-field";
        mark.dataset.fieldPath = hl.path;
        mark.title = hl.message || ((hl.reason ? t("detailErrorReasonTitle") : t("detailErrorFieldTitle")) + hl.path);
        const valText = typeof val === "object" && val !== null ? JSON.stringify(val, null, 2).replace(/\\n/g, "\\n" + "  ".repeat(depth + 1)) : JSON.stringify(val);
        mark.textContent = prefix + valText;
        pre.appendChild(mark);
      } else {
        if (prefix) pre.appendChild(document.createTextNode(prefix));
        walk(val, nextPath, depth + 1);
      }
      if (idx < entries.length - 1) pre.appendChild(document.createTextNode(","));
    });
    if (entries.length) pre.appendChild(document.createTextNode("\\n" + "  ".repeat(depth)));
    pre.appendChild(document.createTextNode(isArr ? "]" : "}"));
  }
  walk(parsed, [], 0);
  return pre;
}

function appendInlineMarkdown(parent, text) {
  const parts = String(text).split(/(\\*\\*[^*]+\\*\\*|\`[^\`]+\`)/g);
  parts.forEach(function(part) {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      parent.appendChild(el("strong", "", part.slice(2, -2)));
    } else if (part.length > 2 && part.startsWith("\`") && part.endsWith("\`")) {
      parent.appendChild(el("code", "", part.slice(1, -1)));
    } else {
      parent.appendChild(document.createTextNode(part));
    }
  });
}

function renderMarkdownBlock(container, text) {
  container.replaceChildren();
  let section = null;
  let list = null;
  let paragraph = null;
  function ensureSection() {
    if (!section) {
      section = el("section", "md-section");
      container.appendChild(section);
    }
    return section;
  }
  String(text).split(/\\r?\\n/).forEach(function(rawLine) {
    let line = rawLine.trim();
    if (!line) { list = null; paragraph = null; return; }
    const heading = line.match(/^#{1,6}\\s+(.+)$/) || line.match(/^(?:\\*\\*)?【([^】]+)】(?:\\*\\*)?\\s*(.*)$/);
    if (heading) {
      section = el("section", "md-section");
      const h3 = el("h3", "md-heading");
      appendInlineMarkdown(h3, heading[1]);
      section.appendChild(h3);
      container.appendChild(section);
      list = null;
      paragraph = null;
      if (heading[2] && heading[2].trim()) {
        line = heading[2].trim();
      } else {
        return;
      }
    }
    const ordered = line.match(/^(\\d+)[.、)]\\s+(.+)$/);
    const bullet = line.match(/^[-*•]\\s+(.+)$/);
    if (ordered || bullet) {
      const tag = ordered ? "OL" : "UL";
      if (!list || list.tagName !== tag) {
        list = el(tag.toLowerCase(), "md-list");
        ensureSection().appendChild(list);
      }
      const li = document.createElement("li");
      if (ordered) li.value = Number(ordered[1]);
      appendInlineMarkdown(li, ordered ? ordered[2] : bullet[1]);
      list.appendChild(li);
      paragraph = null;
      return;
    }
    if (list && list.lastElementChild) {
      list.lastElementChild.appendChild(document.createTextNode("\\n"));
      appendInlineMarkdown(list.lastElementChild, rawLine.trim());
      return;
    }
    if (!paragraph) {
      paragraph = el("p", "md-paragraph");
      ensureSection().appendChild(paragraph);
    } else {
      paragraph.appendChild(document.createTextNode("\\n"));
    }
    appendInlineMarkdown(paragraph, rawLine);
  });
}

function buildDescriptionSection(descriptionText, initialOpen) {
  const wrap = el("div", "detail-desc-box");
  const head = el("div", "detail-desc-head");
  const label = el("span", "detail-desc-label");
  label.append(makeSvgIcon("info", 13), document.createTextNode(t("detailDescriptionLabel")));
  const action = el("span", "detail-desc-action");
  action.append(
    el("span", "detail-desc-expand", t("detailExpandDescription")),
    el("span", "detail-desc-collapse", t("detailCollapseDescription"))
  );
  head.appendChild(label);

  const clamped = el("div", "detail-desc-clamped", descriptionText);
  const full = el("div", "detail-desc-full", descriptionText);
  const measure = el("span", "detail-desc-measure", descriptionText);
  measure.setAttribute("aria-hidden", "true");

  const compact = el("div", "");
  compact.append(head, clamped);
  const disclosure = el("details", "detail-desc-disclosure");
  const summary = el("summary", "detail-desc-summary");
  wrap.append(compact, measure);

  let canExpand = false;
  function checkOverflow() {
    if (!detailDialog || !detailDialog.open) return;
    const cs = window.getComputedStyle(wrap);
    const innerW = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (innerW <= 0) return;
    measure.style.width = innerW + "px";
    const overflowing = measure.scrollHeight > measure.clientHeight + 2;
    if (overflowing === canExpand) return;
    canExpand = overflowing;
    if (canExpand) {
      head.appendChild(action);
      summary.replaceChildren(head, clamped);
      disclosure.replaceChildren(summary, full);
      if (initialOpen) disclosure.open = true;
      compact.replaceWith(disclosure);
    } else {
      disclosure.open = false;
      action.remove();
      compact.replaceChildren(head, clamped);
      disclosure.replaceWith(compact);
    }
  }
  if (typeof ResizeObserver !== "undefined") {
    descObserver = new ResizeObserver(checkOverflow);
    descObserver.observe(wrap);
  }
  requestAnimationFrame(checkOverflow);
  return wrap;
}

function buildCopyButton(value, ariaLabel) {
  const btn = el("button", "detail-copy-btn");
  btn.type = "button";
  btn.setAttribute("aria-label", ariaLabel);
  function resetLabel() {
    btn.replaceChildren(makeSvgIcon("copy", 12), document.createTextNode(t("detailCopy")));
  }
  resetLabel();
  btn.addEventListener("click", async function() {
    const ok = await copyText(value);
    btn.textContent = ok ? t("copied") : t("copyFailed");
    setTimeout(resetLabel, 1400);
  });
  return btn;
}

function populateDetailDialog(eventIndex, preserve) {
  const ev = DATA.events[eventIndex];
  if (!ev || !detailDialog || !detailBody) return;
  if (descObserver) { descObserver.disconnect(); descObserver = null; }

  const d = ev.detail;
  const hasIo = Boolean(d.io && (d.io.hasInput || d.io.hasOutput));
  detailDialog.classList.toggle("is-error", ev.status === "error" || ev.kind === "termination");
  detailDialog.classList.toggle("has-io", hasIo);

  const routeStr = ev.isSelf ? (ev.fromLabel + " (" + t("detailSelfCall") + ")") : (ev.fromLabel + " → " + ev.toLabel);
  const kindText = t(EVENT_KIND_KEY_MAP[ev.kind]);
  const kickerRaw = d.kicker ? String(d.kicker).trim() : "";
  const isAllCapsKicker = kickerRaw && kickerRaw === kickerRaw.toUpperCase() && /[A-Z]/.test(kickerRaw);
  const kickerKind = isAllCapsKicker ? kindText.toUpperCase() : kindText;
  const kickerParts = [
    kickerRaw || routeStr,
    kickerKind,
    ev.timeLabel || "",
    resolveDurationText(ev.durationMs, ev.durationLabel)
  ].filter(Boolean);
  const kickerEl = document.getElementById("detail-kicker");
  const titleEl = document.getElementById("detail-title");
  const statusEl = document.getElementById("detail-status");
  if (kickerEl) kickerEl.textContent = kickerParts.join(" · ");
  if (titleEl) titleEl.textContent = d.heading || ev.label;
  if (statusEl) {
    const statusText = d.statusLabel || t(EVENT_STATUS_KEY_MAP[ev.status]);
    statusEl.textContent = statusText;
    statusEl.className = "detail-status status-" + ev.status;
    statusEl.hidden = !statusText;
  }

  detailBody.replaceChildren();

  /* 1. Description (expandable 1-line clamp) */
  if (d.description) {
    detailBody.appendChild(buildDescriptionSection(d.description, Boolean(preserve && preserve.descOpen)));
  }

  /* 2. Termination block */
  if (d.termination) {
    const term = el("section", "detail-termination");
    const r1 = el("div", "detail-term-row");
    r1.append(makeSvgIcon("alert", 18), el("strong", "", d.termination.title));
    const r2 = el("div", "detail-term-row");
    r2.append(makeSvgIcon("info", 18), el("p", "", d.termination.reason));
    term.append(r1, r2);
    if (d.termination.rawCode) {
      const r3 = el("div", "detail-term-raw");
      r3.append(el("span", "", t("detailStatusCode")), el("code", "", d.termination.rawCode));
      term.appendChild(r3);
    }
    detailBody.appendChild(term);
  }

  /* 3. Quote block */
  if (d.quote && d.quote.text) {
    const q = el("div", "detail-quote");
    q.appendChild(el("div", "detail-quote-label", d.quote.label || t("detailQuoteDefaultLabel")));
    q.appendChild(el("p", "detail-quote-text", d.quote.text));
    detailBody.appendChild(q);
  }

  /* 4. Fields grid */
  if (d.fields && d.fields.length) {
    const allShort = d.fields.length >= 3 && d.fields.every(function(field) {
      return !field.wide && String(field.value || "").length <= 28 && String(field.label || "").length <= 24;
    });
    const dl = el("dl", "detail-fields" + (allShort ? " is-compact" : ""));
    d.fields.forEach(function(field) {
      const isWide = Boolean(field.wide) || String(field.value || "").length > 40;
      const card = el("div", "detail-field-card" + (isWide ? " is-wide" : ""));
      card.append(el("dt", "", field.label), el("dd", "", field.value));
      dl.appendChild(card);
    });
    detailBody.appendChild(dl);
  }

  /* 5. Markdown section */
  if (d.markdown) {
    const mdBox = el("div", "detail-markdown");
    renderMarkdownBlock(mdBox, d.markdown);
    detailBody.appendChild(mdBox);
  }

  /* 6. Structured Steps */
  if (d.steps && d.steps.length) {
    const stepsBox = el("section", "detail-steps");
    stepsBox.appendChild(el("div", "detail-steps-title", t("detailStepsHeading")));
    d.steps.forEach(function(step) {
      const card = el("article", "step-card kind-" + step.kind);
      const head = el("div", "step-head");
      const badgeText = step.badge || t(STEP_KIND_KEY_MAP[step.kind] || "detailStepAction");
      head.appendChild(el("span", "step-badge", badgeText));
      if (step.label) head.appendChild(el("span", "step-label", step.label));
      if (step.meta) head.appendChild(el("span", "step-meta", step.meta));
      card.appendChild(head);
      if (step.text) card.appendChild(el("p", "step-text", step.text));
      if (step.items && step.items.length) {
        const itemsWrap = el("div", "step-items");
        step.items.forEach(function(it) {
          const r = el("div", "step-item-row");
          r.append(el("span", "", it.label), el("p", "", it.value));
          itemsWrap.appendChild(r);
        });
        card.appendChild(itemsWrap);
      }
      stepsBox.appendChild(card);
    });
    detailBody.appendChild(stepsBox);
  }

  /* 7. Side-by-side Input / Output with JSON Error Highlighting */
  if (hasIo) {
    const ioRow = el("div", "detail-io");
    const inPane = el("section", "detail-io-pane");
    const inHead = el("div", "detail-io-head");
    const inLabel = d.io.inputLabel || t("detailInputLabel");
    const inVal = d.io.hasInput ? (d.io.inputText || "") : t("detailNoInput");
    inHead.append(el("h3", "", inLabel), buildCopyButton(inVal, t("detailCopyInput")));
    inPane.append(inHead, el("pre", "detail-pre", inVal));

    const outPane = el("section", "detail-io-pane");
    const outHead = el("div", "detail-io-head");
    const outLabel = d.io.outputLabel || t("detailOutputLabel");
    const outVal = d.io.hasOutput ? (d.io.outputText || "") : t("detailNoOutput");
    outHead.append(el("h3", "", outLabel), buildCopyButton(outVal, t("detailCopyOutput")));
    outPane.append(outHead, d.io.hasOutput ? renderJsonWithHighlights(outVal, d.io.highlights) : el("pre", "detail-pre", outVal));

    ioRow.append(inPane, outPane);
    detailBody.appendChild(ioRow);
  }

  /* 8. Images gallery */
  if (d.images && d.images.length) {
    const gal = el("div", "detail-images");
    d.images.forEach(function(imgItem, idx) {
      const src = safeUrl(imgItem.url);
      const href = safeUrl(imgItem.href || imgItem.url);
      if (!src || !href) return;
      const a = document.createElement("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const img = document.createElement("img");
      img.src = src;
      img.alt = imgItem.alt || (t("imageAltPrefix") + " " + (idx + 1));
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", function() {
        img.hidden = true;
        a.prepend(el("span", "image-error", t("detailImageLoadError")));
      }, { once: true });
      a.append(img, el("span", "", t("detailImagesOpenOriginal")));
      gal.appendChild(a);
    });
    if (gal.childNodes.length) detailBody.appendChild(gal);
  }

  /* 9. Callout */
  if (d.callout) {
    const box = el("section", "detail-callout tone-" + (d.callout.tone || "neutral"));
    const cHead = el("div", "detail-callout-head");
    cHead.appendChild(el("h3", "", d.callout.title));
    if (d.callout.status) cHead.appendChild(el("span", "detail-callout-status", d.callout.status));
    box.append(cHead, el("p", "", d.callout.body));
    detailBody.appendChild(box);
  }

  /* 10. Raw Payload disclosure */
  if (d.raw && d.raw.text) {
    const det = el("details", "detail-raw");
    if (preserve && preserve.rawOpen) det.open = true;
    det.appendChild(el("summary", "", d.raw.label || t("detailRawDefaultLabel")));
    const rawBody = el("div", "detail-raw-body");
    const rawHead = el("div", "detail-io-head");
    rawHead.append(el("h3", "", d.raw.label || t("detailRawDefaultLabel")), buildCopyButton(d.raw.text, t("detailCopy")));
    rawBody.append(rawHead, el("pre", "detail-pre", d.raw.text));
    det.appendChild(rawBody);
    detailBody.appendChild(det);
  }

  /* Footer (consistent HH:MM:SS display matching cards, full ISO in tooltip) */
  const metaEl = document.getElementById("detail-meta");
  if (metaEl) {
    const detailDur = resolveDurationText(ev.durationMs, ev.durationLabel);
    const metaItems = [
      ev.timeLabel || ev.timestampIso || "",
      detailDur ? (t("detailDurationLabel") + ": " + detailDur) : "",
      t("detailIdPrefix") + ev.id
    ].filter(Boolean);
    metaEl.textContent = metaItems.join(" · ");
    metaEl.title = ev.timestampIso ? (t("detailTimestampLabel") + ": " + ev.timestampIso) : "";
  }
  const linksEl = document.getElementById("detail-links");
  if (linksEl) {
    linksEl.replaceChildren();
    (d.links || []).forEach(function(link) {
      const href = safeUrl(link.href);
      if (!href) return;
      const a = document.createElement("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = link.label + " ↗";
      linksEl.appendChild(a);
    });
  }
}

function openDetailDialog(node, triggerEl) {
  if (!detailDialog) return;
  const idx = Number(node.dataset.messageIndex);
  if (!Number.isInteger(idx) || !DATA.events[idx]) return;
  closeIssuesPopover(false);
  closeVerdictPopover(false);
  closeContextPopover(false);
  closeSettingsPopover(false);
  closeShortcutsPopover(false);
  activeDetailIndex = idx;
  activeCardEl = triggerEl || node.querySelector(".flow-card");
  populateDetailDialog(idx);
  if (!detailDialog.open) detailDialog.showModal();
  if (detailBody) detailBody.scrollTop = 0;
  if (detailCloseBtn) detailCloseBtn.focus();
  emitEvent("detail_open", { eventId: DATA.events[idx].id });
}

if (DATA.interactive && detailDialog) {
  document.querySelectorAll("[data-message-card]").forEach(function(node) {
    const card = node.querySelector(".flow-card");
    node.addEventListener("click", function(ev) {
      if (ev.target.closest("a")) return;
      ev.stopPropagation();
      openDetailDialog(node);
    });
    if (card) {
      card.addEventListener("keydown", function(ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          openDetailDialog(node);
        }
      });
    }
  });
  if (detailCloseBtn) detailCloseBtn.addEventListener("click", function() { detailDialog.close(); });
  detailDialog.addEventListener("click", function(ev) {
    if (ev.target !== detailDialog) return;
    const r = detailDialog.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) {
      detailDialog.close();
    }
  });
  detailDialog.addEventListener("close", function() {
    if (descObserver) { descObserver.disconnect(); descObserver = null; }
    activeDetailIndex = -1;
    emitEvent("detail_close");
    if (activeCardEl) activeCardEl.focus({ preventScroll: true });
  });
}

/* ---------- Chronological Timeline Modal ---------- */
const timelineDialog = document.getElementById("timeline-dialog");
const timelineBody = document.getElementById("timeline-body");
const timelineCloseBtn = document.getElementById("timeline-close");
const timelineSubtitleEl = document.getElementById("timeline-subtitle");

function renderTimelineList() {
  if (!timelineBody) return;
  timelineBody.replaceChildren();
  if (timelineSubtitleEl) {
    timelineSubtitleEl.textContent = t("timelineSubtitle") + " · " + formatTimelineEntriesCount(DATA.timeline.length);
  }
  if (!DATA.timeline.length) {
    timelineBody.appendChild(el("div", "ins-empty", t("timelineEmpty")));
    return;
  }
  DATA.timeline.forEach(function(entry) {
    const item = el("article", "ins-tl-entry role-" + entry.role + " status-" + entry.status);
    item.style.setProperty("--tl-color", entry.color);
    const meta = el("div", "ins-tl-meta");
    meta.appendChild(el("span", "ins-tl-speaker", entry.speaker));
    const speakerStr = String(entry.speaker || "");
    if (entry.target && entry.target !== entry.speaker && entry.role !== "system" && speakerStr.indexOf("→") < 0 && speakerStr.indexOf("->") < 0) {
      meta.appendChild(el("span", "", "→ " + entry.target));
    }
    if (entry.timeLabel) meta.appendChild(el("time", "", entry.timeLabel));
    const entryDur = resolveDurationText(entry.durationMs, entry.durationLabel);
    if (entryDur) meta.appendChild(el("span", "", entryDur));
    const locateBtn = el("button", "ins-locate-btn", t("timelineLocate"));
    locateBtn.type = "button";
    locateBtn.addEventListener("click", function() {
      lastTimelineTrigger = null;
      if (timelineDialog && timelineDialog.open) timelineDialog.close();
      locateEvent(entry.eventId);
      emitEvent("timeline_locate", { eventId: entry.eventId });
    });
    meta.appendChild(locateBtn);

    const bubble = el("div", "ins-tl-bubble", entry.body);
    if (entry.images && entry.images.length) {
      const imgWrap = el("div", "ins-tl-images");
      entry.images.forEach(function(im, idx) {
        const src = safeUrl(im.url);
        const href = safeUrl(im.href || im.url);
        if (!src || !href) return;
        const a = document.createElement("a");
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const img = document.createElement("img");
        img.src = src;
        img.alt = im.alt || (t("imageAltPrefix") + " " + (idx + 1));
        img.loading = "lazy";
        img.referrerPolicy = "no-referrer";
        a.appendChild(img);
        imgWrap.appendChild(a);
      });
      if (imgWrap.childNodes.length) bubble.appendChild(imgWrap);
    }

    item.append(meta, bubble);
    timelineBody.appendChild(item);
  });
}

function openTimelineDialog(triggerEl) {
  if (!timelineDialog) return;
  closeIssuesPopover(false);
  closeVerdictPopover(false);
  closeContextPopover(false);
  closeSettingsPopover(false);
  closeShortcutsPopover(false);
  lastTimelineTrigger = triggerEl || document.activeElement;
  renderTimelineList();
  if (!timelineDialog.open) timelineDialog.showModal();
  if (timelineBody) timelineBody.scrollTop = 0;
  if (timelineCloseBtn) timelineCloseBtn.focus();
  emitEvent("timeline_open");
}

document.querySelectorAll("[data-open-timeline]").forEach(function(btn) {
  btn.addEventListener("click", function() { openTimelineDialog(btn); });
});
if (timelineCloseBtn && timelineDialog) {
  timelineCloseBtn.addEventListener("click", function() { timelineDialog.close(); });
  timelineDialog.addEventListener("click", function(ev) {
    if (ev.target !== timelineDialog) return;
    const r = timelineDialog.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) {
      timelineDialog.close();
    }
  });
  timelineDialog.addEventListener("close", function() {
    emitEvent("timeline_close");
    if (lastTimelineTrigger && typeof lastTimelineTrigger.focus === "function") {
      lastTimelineTrigger.focus({ preventScroll: true });
    }
    lastTimelineTrigger = null;
  });
}

/* ---------- Download Pristine Standalone HTML ---------- */
const downloadBtn = document.getElementById("ins-download-btn");
if (downloadBtn) {
  downloadBtn.addEventListener("click", function() {
    const blob = new Blob([PRISTINE_HTML], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = DATA.filename || "insightify-diagram.html";
    a.click();
    setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
    showToast(t("toastDownloaded"));
    emitEvent("export_html");
  });
}

/* ---------- Global Click Outside & Keyboard Shortcuts ---------- */
document.addEventListener("click", function(ev) {
  if (issuesPopover && !issuesPopover.hidden && !ev.target.closest("#ins-issues-popover,#ins-issues-btn")) {
    closeIssuesPopover(false);
  }
  if (verdictPopover && !verdictPopover.hidden && !ev.target.closest("#ins-verdict-popover,#ins-verdict-help")) {
    closeVerdictPopover(false);
  }
  if (contextPopover && !contextPopover.hidden && !ev.target.closest("#ins-context-popover,#ins-context-btn")) {
    closeContextPopover(false);
  }
  if (settingsPopover && !settingsPopover.hidden && !ev.target.closest("#ins-settings-popover,#ins-settings-btn")) {
    closeSettingsPopover(false);
  }
  if (shortcutsPopover && !shortcutsPopover.hidden && !ev.target.closest("#ins-shortcuts-popover,#ins-shortcuts-btn")) {
    closeShortcutsPopover(false);
  }
  if (!ev.target.closest("[data-inline-message],dialog")) {
    inlineNodes.forEach(function(n) { setInlineExpanded(n, false); });
  }
  if (lockedParticipantId && !ev.target.closest("[data-participant-id],[data-message-card],[data-inline-message],dialog,.ins-popover,#ins-focus-chip")) {
    clearParticipantFocus();
  }
});

window.addEventListener("resize", function() {
  if (issuesPopover && !issuesPopover.hidden && issuesBtn) {
    positionPopover(issuesPopover, issuesBtn, true);
    syncIssuesScrollFade();
  }
  if (verdictPopover && !verdictPopover.hidden && verdictBtn) positionPopover(verdictPopover, verdictBtn, true);
  if (contextPopover && !contextPopover.hidden && contextBtn) positionPopover(contextPopover, contextBtn, true);
  if (settingsPopover && !settingsPopover.hidden && settingsBtn) positionPopover(settingsPopover, settingsBtn, true);
  if (shortcutsPopover && !shortcutsPopover.hidden && shortcutsBtn) positionPopover(shortcutsPopover, shortcutsBtn, true);
});

if (DATA.interactive) {
  document.addEventListener("keydown", function(ev) {
    if (detailDialog && detailDialog.open) return;
    if (timelineDialog && timelineDialog.open) return;
    const inField = Boolean(ev.target && ev.target.closest && ev.target.closest("input,textarea,select"));
    if (ev.key === "/" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !inField && searchInput) {
      ev.preventDefault();
      searchInput.focus();
      searchInput.select();
      return;
    }
    if (inField) return;
    if (ev.key === "Escape") {
      if (issuesPopover && !issuesPopover.hidden) { closeIssuesPopover(true); return; }
      if (verdictPopover && !verdictPopover.hidden) { closeVerdictPopover(true); return; }
      if (contextPopover && !contextPopover.hidden) { closeContextPopover(true); return; }
      if (settingsPopover && !settingsPopover.hidden) { closeSettingsPopover(true); return; }
      if (shortcutsPopover && !shortcutsPopover.hidden) { closeShortcutsPopover(true); return; }
      const anyExpanded = inlineNodes.some(function(n) {
        const c = n.querySelector(".flow-card");
        return c && c.getAttribute("aria-expanded") === "true";
      });
      if (anyExpanded) { inlineNodes.forEach(function(n) { setInlineExpanded(n, false); }); return; }
      if (searchInput && searchInput.value) { searchInput.value = ""; runSearch(""); return; }
      if (lockedParticipantId) { clearParticipantFocus(); return; }
      resetZoom();
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === "0") { fitToViewport(false); return; }
    if (ev.key === "+" || ev.key === "=") { zoom(view.scale + 0.15); return; }
    if (ev.key === "-") { zoom(view.scale - 0.15); return; }
  });
}

/* ---------- Trusted Embedded postMessage Bridge ---------- */
window.addEventListener("message", function(ev) {
  if (!CAN_BRIDGE || ev.source !== window.parent || ev.origin !== DATA.parentOrigin) return;
  if (!ev.data || typeof ev.data !== "object") return;
  const type = ev.data.type;
  if (type === "insightify:focus-node") {
    const id = typeof ev.data.eventId === "string" ? ev.data.eventId : typeof ev.data.nodeId === "string" ? ev.data.nodeId : "";
    if (id) locateEvent(id);
  } else if (type === "insightify:fit") {
    fitToViewport(true);
  } else if (type === "insightify:theme" && (ev.data.theme === "light" || ev.data.theme === "dark" || ev.data.theme === "auto")) {
    applyTheme(ev.data.theme, false);
  } else if (type === "insightify:skin" && (ev.data.skin === "clean" || ev.data.skin === "studio")) {
    applySkin(ev.data.skin, false);
  } else if (type === "insightify:locale" && (ev.data.locale === "en" || ev.data.locale === "zh")) {
    applyLocale(ev.data.locale, false);
  }
});
})();</script>`;
}
