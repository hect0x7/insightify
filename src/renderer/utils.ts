import {
  formatIssuesSummaryText,
  formatParticipantStatusText,
} from '../i18n/messages.js';
import type { I18nMessages } from '../i18n/messages.js';
import { isValidHexColor, sanitizeUrl } from '../schema/validate.js';
import type {
  BadgeIcon,
  HeaderLinkIcon,
  NormalizedDiagram,
  NormalizedIssues,
  NormalizedParticipant,
} from '../types.js';

const SAFE_TOKEN_RE = /^[a-z0-9_-]+$/i;

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates a CSS class token (such as an enum value) to prevent class attribute
 * injection even when renderHtml() is called directly without validate().
 */
export function safeToken(value: unknown, fallback: string): string {
  const s = typeof value === 'string' ? value : '';
  return SAFE_TOKEN_RE.test(s) ? s : fallback;
}

/**
 * Defensively validates hex color codes before interpolating into SVG/CSS.
 */
export function safeHexColor(value: unknown, fallback = '#64748b'): string {
  return isValidHexColor(value) ? value : fallback;
}

/**
 * Validates and extracts a strict http(s) origin for trusted postMessage bridging.
 */
export function safeParentOrigin(value?: string): string {
  if (typeof value !== 'string') return '';
  const safe = sanitizeUrl(value);
  if (!safe) return '';
  try {
    return new URL(safe).origin;
  } catch {
    return '';
  }
}

/**
 * Serializes JSON safely for embedding inside an inline `<script>` tag.
 * Neutralizes `</script>`, HTML comments, and JS line separators.
 */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Defensive URL check ensuring only http/https links are emitted into HTML.
 */
export function safeHref(url?: string): string | undefined {
  return sanitizeUrl(url);
}

/**
 * Estimates display width in Latin-character units (CJK & full-width glyphs = 2).
 */
export function charDisplayWidth(codePoint: number): number {
  if (
    (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7af) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
    (codePoint >= 0xff00 && codePoint <= 0xff60) ||
    (codePoint >= 0xffe0 && codePoint <= 0xffe6) ||
    codePoint >= 0x20000
  ) {
    return 2;
  }
  return 1;
}

export function measureTextUnits(text: string): number {
  let units = 0;
  for (const ch of text) {
    units += charDisplayWidth(ch.codePointAt(0) ?? 0);
  }
  return units;
}

/**
 * Compact display truncation accounting for full-width CJK glyphs (weight 2).
 */
export function compactText(text: string, maxUnits = 42): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const budget = Math.max(4, maxUnits);
  let units = 0;
  let cutIndex = 0;
  for (const ch of clean) {
    const width = charDisplayWidth(ch.codePointAt(0) ?? 0);
    if (units + width > budget) {
      return `${clean.slice(0, cutIndex).trimEnd()}…`;
    }
    units += width;
    cutIndex += ch.length;
  }
  return clean;
}

/**
 * Deterministic short per-diagram ID prefix to prevent SVG <defs> ID collisions
 * when multiple rendered diagrams appear on the same page.
 */
export function computeRenderUid(diagram: NormalizedDiagram): string {
  const seed = [
    diagram.meta.title,
    diagram.participants.map((p) => p.id).join(','),
    diagram.events.map((e) => e.id).join(','),
    String(diagram.events.length),
  ].join('|');
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `u${(hash >>> 0).toString(36)}`;
}

export function slugifyFilename(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${ascii || 'insightify-diagram'}.html`;
}

export function formatParticipantStatus(
  participant: NormalizedParticipant,
  messages: I18nMessages,
): string {
  return formatParticipantStatusText(participant.stats, messages, participant.customStatus);
}

/**
 * Formats participant status into 1 or 2 clean lines so badges like
 * "10 events · 4 errors · 2 warnings" never clip awkwardly on narrow lanes.
 */
export function formatParticipantStatusLines(
  participant: NormalizedParticipant,
  messages: I18nMessages,
  maxLineUnits: number,
): string[] {
  const full = formatParticipantStatus(participant, messages);
  if (participant.customStatus || measureTextUnits(full) <= maxLineUnits) {
    return [compactText(full, maxLineUnits)];
  }
  const { totalEvents, errorCount, warningCount } = participant.stats;
  if (totalEvents === 0) {
    return [compactText(full, maxLineUnits)];
  }
  const line1 = `${totalEvents} ${totalEvents === 1 ? messages.participantEventsOne : messages.participantEventsOther}`;
  const issues: string[] = [];
  if (errorCount > 0) {
    issues.push(
      `${errorCount} ${errorCount === 1 ? messages.participantErrorsOne : messages.participantErrorsOther}`,
    );
  }
  if (warningCount > 0) {
    issues.push(
      `${warningCount} ${warningCount === 1 ? messages.participantWarningsOne : messages.participantWarningsOther}`,
    );
  }
  if (issues.length === 0) {
    return [compactText(line1, maxLineUnits)];
  }
  return [compactText(line1, maxLineUnits), compactText(issues.join(' · '), maxLineUnits)];
}

export function formatIssuesSummary(issues: NormalizedIssues, messages: I18nMessages): string {
  return formatIssuesSummaryText(issues, messages);
}

const SHORTCUT_KEY_RE = /\bCtrl\+Wheel\b|Ctrl\+滚轮|\bEsc\b|\b0\b|(?<=^|\s)\/(?=\s)/g;

/**
 * Renders the keyboard shortcut hint with semantic <kbd> tags while strictly escaping text.
 */
export function formatShortcutsHintHtml(hint: string): string {
  let out = '';
  let lastIndex = 0;
  for (const match of hint.matchAll(SHORTCUT_KEY_RE)) {
    const idx = match.index ?? 0;
    const token = match[0];
    if (idx > lastIndex) {
      out += escapeHtml(hint.slice(lastIndex, idx));
    }
    out += `<kbd>${escapeHtml(token)}</kbd>`;
    lastIndex = idx + token.length;
  }
  if (lastIndex < hint.length) {
    out += escapeHtml(hint.slice(lastIndex));
  }
  return out;
}

export function renderHeaderLinkIcon(icon: HeaderLinkIcon, size = 14): string {
  const common = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (icon) {
    case 'logs':
      return `<svg ${common}><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/></svg>`;
    case 'trace':
      return `<svg ${common}><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.3 7.2 15.7 10.8"/><path d="M15.7 13.2 8.3 16.8"/></svg>`;
    case 'repo':
      return `<svg ${common}><path d="M9 19c-4.5 1.4-4.5-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22"/></svg>`;
    case 'docs':
      return `<svg ${common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5Z"/><path d="M8 7h8"/><path d="M8 11h6"/></svg>`;
    case 'alert':
      return `<svg ${common}><path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/></svg>`;
    case 'link':
      return `<svg ${common}><path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.9 5"/><path d="M14 11a5 5 0 0 0-7.07 0L4.81 13.1a5 5 0 0 0 7.07 7.07L13.1 19"/></svg>`;
    case 'external':
    default:
      return `<svg ${common}><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>`;
  }
}

export function renderBadgeIcon(icon: BadgeIcon): string {
  const common = `class="ins-badge-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (icon) {
    case 'clock':
      return `<svg ${common}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    case 'alert':
      return `<svg ${common}><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/></svg>`;
    case 'retry':
      return `<svg ${common}><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>`;
    case 'check':
      return `<svg ${common}><path d="m5 12 5 5L20 7"/></svg>`;
    case 'info':
      return `<svg ${common}><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.5" r=".9" fill="currentColor" stroke="none"/></svg>`;
    default:
      return '';
  }
}

export const UI_ICONS = {
  brand: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="6" height="5" rx="1.5"/><rect x="15" y="4" width="6" height="5" rx="1.5"/><path d="M6 9v11"/><path d="M18 9v11"/><path d="M6 13h10"/><path d="m13 10 3 3-3 3"/><path d="M18 18H8"/><path d="m11 15-3 3 3 3"/></svg>`,
  timeline: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6l-5 3v-3a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z"/><path d="M8 9h8"/><path d="M8 13h5"/></svg>`,
  download: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/></svg>`,
  copy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>`,
  globe: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>`,
  themeAuto: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" stroke="none" opacity=".32"/></svg>`,
  themeDark: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`,
  themeLight: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/></svg>`,
  search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  alertTriangle: `<svg class="ins-term-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/></svg>`,
  related: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  issuesInfo: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><circle cx="12" cy="16.2" r=".9" fill="currentColor" stroke="none"/></svg>`,
  info: `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.6" r=".95" fill="currentColor" stroke="none"/></svg>`,
  settings: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 .92-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 .92 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51.92H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51.92Z"/></svg>`,
} as const;
