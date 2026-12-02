import {
  formatDurationText,
  formatParticipantStatusText,
  getMessages,
} from '../i18n/messages.js';
import {
  isJsonPrimitive,
  isPlainObject,
  isValidHexColor,
  orderByAnchoredTimestamp,
  own,
  parseTimestamp,
  sanitizeUrl,
  SCHEMA_ENUMS,
} from '../schema/primitives.js';
import type {
  BadgeIcon,
  EventDisplay,
  EventKind,
  EventStatus,
  EventStyle,
  HeaderLinkIcon,
  InsightDetailIo,
  InsightEvent,
  InsightEventDetail,
  InsightImage,
  InsightIoHighlight,
  InsightSpec,
  InsightTimelineConfig,
  IssueKind,
  JsonPrimitive,
  Locale,
  NormalizedBadge,
  NormalizedDetailIo,
  NormalizedDiagram,
  NormalizedEvent,
  NormalizedEventDetail,
  NormalizedHeader,
  NormalizedImage,
  NormalizedIoHighlight,
  NormalizedIssueGroup,
  NormalizedIssueOccurrence,
  NormalizedIssues,
  NormalizedMeta,
  NormalizedMetric,
  NormalizeOptions,
  NormalizedParticipant,
  NormalizedSegment,
  NormalizedStats,
  NormalizedTimelineEntry,
  StepKind,
  ThemeMode,
  TimelineRole,
  Tone,
} from '../types.js';

export { parseTimestamp };

const DEFAULT_PALETTE = [
  '#0ea5e9',
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#64748b',
];

const TONE_COLORS: Record<Tone, string> = {
  neutral: '#64748b',
  info: '#0ea5e9',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
};

const ISSUE_KIND_ORDER: Record<IssueKind, number> = {
  termination: 0,
  error: 1,
  warning: 2,
  inefficiency: 3,
};

const FAILURE_STATUS_RE = /^(?:failed|error|errored|timeout|timed_out|rejected|denied|blocked)$/i;
const REASON_KEYS = [
  'errorMessage',
  'error_message',
  'errorMsg',
  'errMsg',
  'errmsg',
  'message',
  'msg',
  'reason',
  'detail',
];
const STRICT_ERROR_KEYS = ['errorMessage', 'error_message', 'errorMsg', 'errMsg', 'errmsg'];
const CODE_KEYS = ['errorCode', 'error_code', 'code', 'reasonCode'];
const MAX_ARRAY_IO_SCAN = 100;

function whitelistEnum<T extends string>(
  value: unknown,
  allowed: ReadonlySet<string>,
  fallback: T,
): T {
  return typeof value === 'string' && allowed.has(value) ? (value as T) : fallback;
}

function whitelistOptionalEnum<T extends string>(
  value: unknown,
  allowed: ReadonlySet<string>,
): T | undefined {
  return typeof value === 'string' && allowed.has(value) ? (value as T) : undefined;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asFiniteNonNeg(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/**
 * Formats a duration in milliseconds into a concise localized label across
 * ms / s / m / h / d tiers.
 */
export function formatDuration(
  durationMs: number | undefined,
  locale: Locale = 'en',
): string | undefined {
  return formatDurationText(durationMs, locale);
}

function formatPayload(value: unknown): { text?: string; parsed: unknown; present: boolean } {
  if (value === undefined) {
    return { parsed: undefined, present: false };
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return { text: '', parsed: undefined, present: false };
    }
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (isPlainObject(parsed) || Array.isArray(parsed)) {
        return { text: JSON.stringify(parsed, null, 2), parsed, present: true };
      }
      return { text: value, parsed, present: true };
    } catch {
      return { text: value, parsed: undefined, present: true };
    }
  }
  try {
    return { text: JSON.stringify(value, null, 2), parsed: value, present: true };
  } catch {
    return { text: String(value), parsed: undefined, present: true };
  }
}

function collectObjectEnvelopes(
  root: Record<string, unknown>,
  basePrefix = '',
): Array<{ prefix: string; obj: Record<string, unknown> }> {
  const envelopes: Array<{ prefix: string; obj: Record<string, unknown> }> = [
    { prefix: basePrefix, obj: root },
  ];
  const resultVal = own(root, 'result');
  if (isPlainObject(resultVal)) {
    envelopes.push({ prefix: `${basePrefix}result.`, obj: resultVal });
    const nestedData = own(resultVal, 'data');
    if (isPlainObject(nestedData)) {
      envelopes.push({ prefix: `${basePrefix}result.data.`, obj: nestedData });
    }
  }
  const dataVal = own(root, 'data');
  if (isPlainObject(dataVal)) {
    envelopes.push({ prefix: `${basePrefix}data.`, obj: dataVal });
  }
  return envelopes;
}

function detectIoFailures(parsedOutput: unknown): {
  highlights: NormalizedIoHighlight[];
  failed: boolean;
  errorMessage?: string;
} {
  const envelopes: Array<{ prefix: string; obj: Record<string, unknown> }> = [];
  if (isPlainObject(parsedOutput)) {
    envelopes.push(...collectObjectEnvelopes(parsedOutput, ''));
  } else if (Array.isArray(parsedOutput)) {
    const limit = Math.min(parsedOutput.length, MAX_ARRAY_IO_SCAN);
    for (let i = 0; i < limit; i += 1) {
      const item = parsedOutput[i];
      if (isPlainObject(item)) {
        envelopes.push(...collectObjectEnvelopes(item, `${i}.`));
      }
    }
  } else {
    return { highlights: [], failed: false };
  }

  const detected: NormalizedIoHighlight[] = [];
  const seenPaths = new Set<string>();
  let failed = false;

  const add = (path: string, value: JsonPrimitive, reason: boolean) => {
    if (seenPaths.has(path)) return;
    seenPaths.add(path);
    detected.push({ path, hasValue: true, value, reason, autoDetected: true });
  };

  for (const { prefix, obj } of envelopes) {
    let envelopeFailed = false;

    for (const flagKey of ['success', 'ok', 'ret', 'accepted']) {
      if (own(obj, flagKey) === false) {
        envelopeFailed = true;
        failed = true;
        add(`${prefix}${flagKey}`, false, false);
      }
    }

    const statusVal = own(obj, 'status');
    if (typeof statusVal === 'string' && FAILURE_STATUS_RE.test(statusVal.trim())) {
      envelopeFailed = true;
      failed = true;
      add(`${prefix}status`, statusVal, false);
    }

    const errorVal = own(obj, 'error');
    if (typeof errorVal === 'string' && errorVal.trim().length > 0) {
      envelopeFailed = true;
      failed = true;
      add(`${prefix}error`, errorVal, true);
    } else if (isPlainObject(errorVal)) {
      envelopeFailed = true;
      failed = true;
      for (const key of CODE_KEYS) {
        const v = own(errorVal, key);
        if ((typeof v === 'string' && v.trim()) || (typeof v === 'number' && Number.isFinite(v))) {
          add(`${prefix}error.${key}`, v, false);
        }
      }
      for (const key of REASON_KEYS) {
        const v = own(errorVal, key);
        if (typeof v === 'string' && v.trim()) {
          add(`${prefix}error.${key}`, v, true);
        }
      }
    }

    for (const key of STRICT_ERROR_KEYS) {
      const v = own(obj, key);
      if (typeof v === 'string' && v.trim()) {
        envelopeFailed = true;
        failed = true;
        add(`${prefix}${key}`, v, true);
      }
    }

    if (envelopeFailed) {
      for (const key of CODE_KEYS) {
        const v = own(obj, key);
        if ((typeof v === 'string' && v.trim()) || (typeof v === 'number' && Number.isFinite(v))) {
          add(`${prefix}${key}`, v, false);
        }
      }
      for (const key of REASON_KEYS) {
        const v = own(obj, key);
        if (typeof v === 'string' && v.trim()) {
          add(`${prefix}${key}`, v, true);
        }
      }
    }
  }

  const reasonEntry = detected.find((h) => h.reason && typeof h.value === 'string' && h.value.trim());
  const errorMessage = reasonEntry ? String(reasonEntry.value).trim() : undefined;

  return { highlights: detected, failed, errorMessage };
}

function normalizeIo(rawIo: InsightDetailIo | undefined): NormalizedDetailIo | undefined {
  if (!rawIo || !isPlainObject(rawIo)) return undefined;
  const inputFmt = formatPayload(own(rawIo as unknown as Record<string, unknown>, 'input'));
  const outputFmt = formatPayload(own(rawIo as unknown as Record<string, unknown>, 'output'));
  const auto = detectIoFailures(outputFmt.parsed);

  const rawHighlights = Array.isArray(rawIo.highlights) ? rawIo.highlights : [];
  const explicitHighlights: NormalizedIoHighlight[] = rawHighlights
    .filter((h): h is InsightIoHighlight => isPlainObject(h) && typeof h.path === 'string' && h.path.trim().length > 0)
    .map((h) => {
      const rawVal = own(h as unknown as Record<string, unknown>, 'value');
      const hasValue = rawVal !== undefined && isJsonPrimitive(rawVal);
      return {
        path: h.path.trim(),
        hasValue,
        value: hasValue ? (rawVal as JsonPrimitive) : undefined,
        reason: Boolean(h.reason),
        message: typeof h.message === 'string' ? h.message.trim() || undefined : undefined,
        autoDetected: false,
      };
    });

  const normalizeHighlightPath = (rawPath: string): string =>
    rawPath.replace(/\[(\d+)\]/g, '.$1').replace(/^\./, '');

  const merged = [...explicitHighlights];
  const existingPaths = new Set(explicitHighlights.map((h) => normalizeHighlightPath(h.path)));
  for (const h of auto.highlights) {
    const normPath = normalizeHighlightPath(h.path);
    if (!existingPaths.has(normPath)) {
      merged.push(h);
      existingPaths.add(normPath);
    }
  }

  const explicitReason = explicitHighlights.find(
    (h) => h.reason && (typeof h.value === 'string' || typeof h.message === 'string'),
  );
  const autoErrorMessage =
    auto.errorMessage ||
    (explicitReason
      ? typeof explicitReason.value === 'string'
        ? explicitReason.value
        : explicitReason.message
      : undefined);

  return {
    inputLabel: asString(rawIo.inputLabel).trim() || undefined,
    outputLabel: asString(rawIo.outputLabel).trim() || undefined,
    inputText: inputFmt.text,
    outputText: outputFmt.text,
    hasInput: inputFmt.present,
    hasOutput: outputFmt.present,
    highlights: merged,
    autoDetectedFailure: auto.failed,
    autoErrorMessage,
  };
}

function normalizeImages(
  images: InsightImage[] | undefined,
  defaultAltPrefix: string,
): NormalizedImage[] {
  if (!Array.isArray(images) || images.length === 0) return [];
  const result: NormalizedImage[] = [];
  const seen = new Set<string>();
  images.forEach((img, idx) => {
    if (!isPlainObject(img)) return;
    const url = sanitizeUrl(own(img as unknown as Record<string, unknown>, 'url'));
    if (!url || seen.has(url)) return;
    seen.add(url);
    const href = sanitizeUrl(own(img as unknown as Record<string, unknown>, 'href')) ?? url;
    const altRaw = asString(own(img as unknown as Record<string, unknown>, 'alt')).trim();
    result.push({
      url,
      href,
      alt: altRaw || `${defaultAltPrefix} ${idx + 1}`,
    });
  });
  return result;
}

function buildSearchText(
  event: InsightEvent,
  kind: EventKind,
  fromLabel: string,
  toLabel: string,
  detail: NormalizedEventDetail,
): string {
  const badges = Array.isArray(event.badges) ? event.badges : [];
  const parts: string[] = [
    asString(event.id),
    asString(event.label),
    asString(event.summary),
    kind,
    fromLabel,
    toLabel,
    ...badges.map((b) => `${asString(b?.text)} ${asString(b?.tooltip)}`),
    detail.kicker ?? '',
    detail.heading,
    detail.statusLabel ?? '',
    detail.description ?? '',
    detail.quote?.text ?? '',
    detail.termination?.title ?? '',
    detail.termination?.reason ?? '',
    detail.termination?.rawCode ?? '',
    ...detail.fields.map((f) => `${f.label} ${f.value}`),
    detail.markdown ?? '',
    ...detail.steps.map((s) => `${s.label ?? ''} ${s.text} ${s.meta ?? ''}`),
    detail.callout?.title ?? '',
    detail.callout?.body ?? '',
    detail.io?.inputText ?? '',
    detail.io?.outputText ?? '',
  ];
  return parts
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function resolveEventColor(
  fromId: string,
  toId: string,
  firstParticipantId: string,
  participantColorMap: Map<string, string>,
): string {
  const fallback = '#64748b';
  if (fromId === firstParticipantId || toId === firstParticipantId) {
    return participantColorMap.get(fromId) ?? fallback;
  }
  return participantColorMap.get(toId) ?? participantColorMap.get(fromId) ?? fallback;
}

function buildDurationMetric(
  ms: number,
  labelKey: 'metricTotalDuration' | 'metricAvgCallDuration',
  locale: Locale,
): NormalizedMetric {
  const messages = getMessages(locale);
  const roundedMs = Math.round(ms);
  if (roundedMs < 1000) {
    return {
      label: messages[labelKey],
      labelKey,
      value: roundedMs,
      unit: messages.unitMs,
      unitKey: 'unitMs',
      durationMs: ms,
      tone: 'neutral',
      autoDerived: true,
    };
  }
  const secondsVal = Number((ms / 1000).toFixed(2));
  if (secondsVal < 60) {
    return {
      label: messages[labelKey],
      labelKey,
      value: secondsVal,
      unit: messages.unitSec,
      unitKey: 'unitSec',
      durationMs: ms,
      tone: 'neutral',
      autoDerived: true,
    };
  }
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 3600 && totalSec % 60 === 0) {
    return {
      label: messages[labelKey],
      labelKey,
      value: Math.floor(totalSec / 60),
      unit: messages.unitMin,
      unitKey: 'unitMin',
      durationMs: ms,
      tone: 'neutral',
      autoDerived: true,
    };
  }
  const totalMin = Math.round(ms / 60_000);
  if (totalSec >= 3600 && totalMin < 1440 && totalMin % 60 === 0) {
    return {
      label: messages[labelKey],
      labelKey,
      value: Math.floor(totalMin / 60),
      unit: messages.unitHour,
      unitKey: 'unitHour',
      durationMs: ms,
      tone: 'neutral',
      autoDerived: true,
    };
  }
  return {
    label: messages[labelKey],
    labelKey,
    value: formatDurationText(ms, messages) ?? `${roundedMs}${messages.unitMs}`,
    durationMs: ms,
    tone: 'neutral',
    autoDerived: true,
  };
}

/**
 * Deterministically normalizes an InsightSpec into a safe, renderer-ready NormalizedDiagram.
 *
 * Security & robustness guarantees even when called directly without validate():
 * - All enum fields (kind, style, status, display, tone, icon, role) are whitelisted.
 * - All participant/event/segment colors are validated as strict hex codes.
 * - All external URLs are filtered to lowercase http:// or https:// without credentials.
 * - Contiguous runs of timestamped events are stably sorted chronologically while
 *   untimestamped events remain anchored in authored order.
 * - No spread arguments are passed to Math.min/Math.max, supporting large event lists safely.
 */
export function normalize(spec: InsightSpec, options: NormalizeOptions = {}): NormalizedDiagram {
  const locale = whitelistEnum<Locale>(
    options.locale ?? spec.meta?.locale,
    SCHEMA_ENUMS.locale,
    'en',
  );
  const theme = whitelistEnum<ThemeMode>(
    options.theme ?? spec.meta?.theme,
    SCHEMA_ENUMS.theme,
    'auto',
  );
  const messages = getMessages(locale);

  /* 1. Meta */
  const genTs = parseTimestamp(spec.meta?.generatedAt);
  const meta: NormalizedMeta = {
    title: asString(spec.meta?.title).trim(),
    subtitle: asString(spec.meta?.subtitle).trim() || undefined,
    locale,
    theme,
    generatedAtMs: genTs.ms,
    generatedAtIso: genTs.iso,
    generatedAtLabel: genTs.dateTimeLabel,
    source: asString(spec.meta?.source).trim() || undefined,
    tags: (Array.isArray(spec.meta?.tags) ? spec.meta.tags : [])
      .map((t) => asString(t).trim())
      .filter(Boolean),
  };

  /* 2. Header */
  const header: NormalizedHeader = {
    identities: (Array.isArray(spec.header?.identities) ? spec.header.identities : [])
      .filter((item) => isPlainObject(item))
      .map((item) => ({
        label: asString(item.label).trim(),
        value: asString(item.value).trim(),
        href: sanitizeUrl(item.href),
        copyable: item.copyable ?? true,
        relatedHref: sanitizeUrl(item.relatedHref),
        relatedLabel: asString(item.relatedLabel).trim() || undefined,
      })),
    links: (Array.isArray(spec.header?.links) ? spec.header.links : [])
      .filter((link) => isPlainObject(link))
      .map((link) => {
        const href = sanitizeUrl(link.href);
        if (!href) return null;
        return {
          label: asString(link.label).trim(),
          href,
          icon: whitelistEnum<HeaderLinkIcon>(link.icon, SCHEMA_ENUMS.headerLinkIcon, 'external'),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
    verdict:
      spec.header?.verdict && isPlainObject(spec.header.verdict)
        ? {
            label: asString(spec.header.verdict.label).trim(),
            category: asString(spec.header.verdict.category).trim() || undefined,
            status: asString(spec.header.verdict.status).trim() || undefined,
            tone: whitelistEnum<Tone>(spec.header.verdict.tone, SCHEMA_ENUMS.tone, 'neutral'),
            summary: asString(spec.header.verdict.summary).trim() || undefined,
            code: asString(spec.header.verdict.code).trim() || undefined,
          }
        : undefined,
  };

  /* 3. Participants (pass 1: lookup & strict hex colors) */
  const rawParticipants = Array.isArray(spec.participants) ? spec.participants : [];
  const participantIndexMap = new Map<string, number>();
  const participantLabelMap = new Map<string, string>();
  const participantColorMap = new Map<string, string>();

  rawParticipants.forEach((p, index) => {
    const color = isValidHexColor(p.color)
      ? p.color
      : DEFAULT_PALETTE[index % DEFAULT_PALETTE.length];
    participantIndexMap.set(p.id, index);
    participantLabelMap.set(p.id, asString(p.label).trim());
    participantColorMap.set(p.id, color);
  });

  const firstParticipantId = rawParticipants[0]?.id ?? '';

  /* 4. Deterministic Anchored Event Ordering */
  const rawEvents = Array.isArray(spec.events) ? spec.events : [];
  const parsedEvents = rawEvents.map((event) => ({
    event,
    ts: parseTimestamp(event.timestamp),
  }));
  const orderedEvents = orderByAnchoredTimestamp(parsedEvents, (item) => item.ts.ms);

  /* 5. Normalize Events */
  const eventById = new Map<string, NormalizedEvent>();
  const normalizedEvents: NormalizedEvent[] = orderedEvents.map(({ event, ts }, index) => {
    const fromIndex = participantIndexMap.get(event.from) ?? 0;
    const toIndex = participantIndexMap.get(event.to) ?? 0;
    const fromLabel = participantLabelMap.get(event.from) ?? event.from;
    const toLabel = participantLabelMap.get(event.to) ?? event.to;
    const isSelf = event.from === event.to;

    const kind = whitelistEnum<EventKind>(event.kind, SCHEMA_ENUMS.eventKind, 'message');
    const io = normalizeIo(event.detail?.io);

    const defaultStatus: EventStatus =
      kind === 'termination' ? 'error' : io?.autoDetectedFailure ? 'error' : 'ok';
    const status = whitelistEnum<EventStatus>(event.status, SCHEMA_ENUMS.eventStatus, defaultStatus);

    const defaultStyle: EventStyle = kind === 'call' ? 'tool' : 'default';
    const style = whitelistEnum<EventStyle>(event.style, SCHEMA_ENUMS.eventStyle, defaultStyle);

    const defaultDisplay: EventDisplay = kind === 'lifecycle' ? 'dot' : 'card';
    const display = whitelistEnum<EventDisplay>(
      event.display,
      SCHEMA_ENUMS.eventDisplay,
      defaultDisplay,
    );

    const durationMs = asFiniteNonNeg(event.durationMs);
    const rawDetail = isPlainObject(event.detail)
      ? (event.detail as InsightEventDetail)
      : undefined;
    const rawDetailRaw =
      rawDetail?.raw && isPlainObject(rawDetail.raw) ? rawDetail.raw : undefined;
    const rawDetailText =
      rawDetailRaw && own(rawDetailRaw as unknown as Record<string, unknown>, 'content') !== undefined
        ? formatPayload(rawDetailRaw.content).text ?? ''
        : undefined;

    const detailLinks = (Array.isArray(rawDetail?.links) ? rawDetail.links : [])
      .filter((link) => isPlainObject(link))
      .map((link) => {
        const href = sanitizeUrl(link.href);
        if (!href) return null;
        return { label: asString(link.label).trim(), href };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const thumbnails = normalizeImages(event.thumbnails, messages.attachmentAltPrefix);
    const detailImages = normalizeImages(rawDetail?.images, messages.attachmentAltPrefix);

    const labelText = asString(event.label).trim();
    const summaryText = asString(event.summary).trim() || undefined;

    const hasRichBody = Boolean(
      rawDetail?.quote ||
        rawDetail?.termination ||
        rawDetail?.markdown ||
        rawDetail?.steps?.length ||
        io ||
        rawDetail?.callout ||
        rawDetail?.raw ||
        rawDetail?.fields?.length,
    );

    const detail: NormalizedEventDetail = {
      kicker: asString(rawDetail?.kicker).trim() || undefined,
      heading: asString(rawDetail?.heading).trim() || labelText,
      statusLabel: asString(rawDetail?.statusLabel).trim() || undefined,
      description: asString(rawDetail?.description).trim() || undefined,
      quote:
        rawDetail?.quote && isPlainObject(rawDetail.quote)
          ? {
              label: asString(rawDetail.quote.label).trim() || undefined,
              text: asString(rawDetail.quote.text),
            }
          : kind === 'message' && !hasRichBody
            ? { text: summaryText || labelText }
            : undefined,
      termination:
        rawDetail?.termination && isPlainObject(rawDetail.termination)
          ? {
              title: asString(rawDetail.termination.title).trim(),
              reason: asString(rawDetail.termination.reason).trim(),
              rawCode: asString(rawDetail.termination.rawCode).trim() || undefined,
            }
          : kind === 'termination' && !hasRichBody
            ? {
                title: labelText,
                reason: summaryText || labelText,
              }
            : undefined,
      fields: (Array.isArray(rawDetail?.fields) ? rawDetail.fields : [])
        .filter((f) => isPlainObject(f))
        .map((f) => {
          const valStr = asString(f.value);
          return {
            label: asString(f.label).trim(),
            value: valStr,
            wide: typeof f.wide === 'boolean' ? f.wide : valStr.length > 36,
          };
        }),
      markdown: asString(rawDetail?.markdown).trim() || undefined,
      steps: (Array.isArray(rawDetail?.steps) ? rawDetail.steps : [])
        .filter((s) => isPlainObject(s))
        .map((s) => ({
          kind: whitelistEnum<StepKind>(s.kind, SCHEMA_ENUMS.stepKind, 'note'),
          badge: asString(s.badge).trim() || undefined,
          label: asString(s.label).trim() || undefined,
          text: asString(s.text),
          meta: asString(s.meta).trim() || undefined,
          items: Array.isArray(s.items)
            ? s.items
                .filter((item) => isPlainObject(item))
                .map((item) => ({ label: asString(item.label).trim(), value: asString(item.value) }))
            : undefined,
        })),
      io,
      images: detailImages.length > 0 ? detailImages : thumbnails,
      callout:
        rawDetail?.callout && isPlainObject(rawDetail.callout)
          ? {
              title: asString(rawDetail.callout.title).trim(),
              status: asString(rawDetail.callout.status).trim() || undefined,
              body: asString(rawDetail.callout.body),
              tone: whitelistEnum<Tone>(rawDetail.callout.tone, SCHEMA_ENUMS.tone, 'neutral'),
            }
          : undefined,
      raw:
        rawDetailText !== undefined && rawDetailRaw
          ? {
              label: asString(rawDetailRaw.label).trim() || undefined,
              text: rawDetailText,
            }
          : undefined,
      links: detailLinks,
    };

    const badges: NormalizedBadge[] = (Array.isArray(event.badges) ? event.badges : [])
      .filter((b) => isPlainObject(b))
      .map((b) => ({
        text: asString(b.text).trim(),
        tone: whitelistEnum<Tone>(b.tone, SCHEMA_ENUMS.tone, 'neutral'),
        icon: whitelistOptionalEnum<BadgeIcon>(b.icon, SCHEMA_ENUMS.badgeIcon),
        tooltip: asString(b.tooltip).trim() || undefined,
      }));

    const normalized: NormalizedEvent = {
      index,
      id: event.id,
      from: event.from,
      to: event.to,
      fromIndex,
      toIndex,
      fromLabel,
      toLabel,
      isSelf,
      kind,
      style,
      display,
      status,
      color: resolveEventColor(event.from, event.to, firstParticipantId, participantColorMap),
      label: labelText,
      summary: summaryText,
      timestampMs: ts.ms,
      timestampIso: ts.iso,
      timeLabel: ts.timeLabel,
      durationMs,
      durationLabel: formatDurationText(durationMs, messages),
      segmentId: event.segmentId,
      badges,
      thumbnails,
      detail,
      searchText: buildSearchText(event, kind, fromLabel, toLabel, detail),
    };

    eventById.set(normalized.id, normalized);
    return normalized;
  });

  /* 6. Participants (pass 2: single-pass stats & shared pluralized status) */
  const participantAccum = rawParticipants.map(() => ({
    totalEvents: 0,
    sentCount: 0,
    receivedCount: 0,
    selfCount: 0,
    errorCount: 0,
    warningCount: 0,
    durationSum: 0,
    durationSamples: 0,
  }));

  for (const ev of normalizedEvents) {
    const fromAcc = participantAccum[ev.fromIndex];
    if (fromAcc && rawParticipants[ev.fromIndex]?.id === ev.from) {
      fromAcc.totalEvents += 1;
      if (ev.isSelf) {
        fromAcc.selfCount += 1;
      } else {
        fromAcc.sentCount += 1;
      }
      if (ev.status === 'error') fromAcc.errorCount += 1;
      if (ev.status === 'warning') fromAcc.warningCount += 1;
      if (ev.durationMs !== undefined) {
        fromAcc.durationSum += ev.durationMs;
        fromAcc.durationSamples += 1;
      }
    }
    if (!ev.isSelf) {
      const toAcc = participantAccum[ev.toIndex];
      if (toAcc && rawParticipants[ev.toIndex]?.id === ev.to) {
        toAcc.totalEvents += 1;
        toAcc.receivedCount += 1;
        if (ev.status === 'error') toAcc.errorCount += 1;
        if (ev.status === 'warning') toAcc.warningCount += 1;
      }
    }
  }

  const participants: NormalizedParticipant[] = rawParticipants.map((p, index) => {
    const acc = participantAccum[index];
    const stats = {
      totalEvents: acc.totalEvents,
      sentCount: acc.sentCount,
      receivedCount: acc.receivedCount,
      selfCount: acc.selfCount,
      errorCount: acc.errorCount,
      warningCount: acc.warningCount,
      avgDurationMs:
        acc.durationSamples > 0 ? Math.round(acc.durationSum / acc.durationSamples) : null,
    };

    const customStatus = asString(p.status).trim() || undefined;
    return {
      index,
      id: p.id,
      label: asString(p.label).trim(),
      sublabel: asString(p.sublabel).trim() || undefined,
      color: participantColorMap.get(p.id) ?? DEFAULT_PALETTE[index % DEFAULT_PALETTE.length],
      customStatus,
      status: formatParticipantStatusText(stats, messages, customStatus),
      description: asString(p.description).trim() || undefined,
      stats,
    };
  });

  /* 7. Segments */
  const eventsBySegmentId = new Map<string, number[]>();
  for (const ev of normalizedEvents) {
    if (!ev.segmentId) continue;
    const list = eventsBySegmentId.get(ev.segmentId);
    if (list) list.push(ev.index);
    else eventsBySegmentId.set(ev.segmentId, [ev.index]);
  }

  const segments: NormalizedSegment[] = [];
  for (const seg of Array.isArray(spec.segments) ? spec.segments : []) {
    if (!isPlainObject(seg)) continue;
    const memberIndices = new Set<number>();

    if (Array.isArray(seg.eventIds)) {
      for (const eid of seg.eventIds) {
        const ev = eventById.get(eid);
        if (ev) memberIndices.add(ev.index);
      }
    }
    if (seg.fromEventId || seg.toEventId) {
      const fromEv = seg.fromEventId ? eventById.get(seg.fromEventId) : undefined;
      const toEv = seg.toEventId ? eventById.get(seg.toEventId) : undefined;
      if (fromEv && toEv) {
        const lo = Math.min(fromEv.index, toEv.index);
        const hi = Math.max(fromEv.index, toEv.index);
        for (let i = lo; i <= hi; i += 1) memberIndices.add(i);
      } else if (fromEv) {
        memberIndices.add(fromEv.index);
      } else if (toEv) {
        memberIndices.add(toEv.index);
      }
    }
    const taggedIndices = eventsBySegmentId.get(seg.id);
    if (taggedIndices) {
      for (const idx of taggedIndices) memberIndices.add(idx);
    }

    if (memberIndices.size === 0) continue;

    const sortedIdx = Array.from(memberIndices).sort((a, b) => a - b);
    const startIndex = sortedIdx[0];
    const endIndex = sortedIdx[sortedIdx.length - 1];
    const coveredEventIds = sortedIdx.map((idx) => normalizedEvents[idx].id);

    const tone = whitelistOptionalEnum<Tone>(seg.tone, SCHEMA_ENUMS.tone);
    const ownerColor = seg.owner ? participantColorMap.get(seg.owner) : undefined;
    const toneColor = tone ? TONE_COLORS[tone] : undefined;
    const links = (Array.isArray(seg.links) ? seg.links : [])
      .filter((link) => isPlainObject(link))
      .map((link) => {
        const href = sanitizeUrl(link.href);
        if (!href) return null;
        return {
          label: asString(link.label).trim(),
          href,
          title: asString(link.title).trim() || undefined,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    segments.push({
      id: seg.id,
      label: asString(seg.label).trim(),
      owner: seg.owner,
      ownerLabel: seg.owner ? participantLabelMap.get(seg.owner) : undefined,
      color: ownerColor ?? toneColor ?? '#64748b',
      tone,
      startIndex,
      endIndex,
      eventIds: coveredEventIds,
      links,
    });
  }
  segments.sort((a, b) => a.startIndex - b.startIndex || a.endIndex - b.endIndex);

  /* 8. Issues: Explicit + Auto-extracted & Deduplicated Grouping */
  interface RawDiagnostic {
    id: string;
    kind: IssueKind;
    source: string;
    actor: string;
    message: string;
    detail?: string;
    eventId?: string;
    eventIndex?: number;
    timestampMs?: number;
    timeLabel: string;
    durationMs?: number;
    durationLabel?: string;
    order: number;
  }

  const rawIssues: RawDiagnostic[] = [];
  const explicitEventKinds = new Set<string>();
  let orderCounter = 0;

  for (const issue of Array.isArray(spec.issues) ? spec.issues : []) {
    if (!isPlainObject(issue)) continue;
    const kind = whitelistEnum<IssueKind>(issue.kind, SCHEMA_ENUMS.issueKind, 'error');
    const linkedEvent = issue.eventId ? eventById.get(issue.eventId) : undefined;
    const ts = issue.timestamp !== undefined ? parseTimestamp(issue.timestamp) : undefined;
    const actorRaw = asString(issue.actor).trim() || linkedEvent?.from || '';
    const actor = participantLabelMap.get(actorRaw) ?? actorRaw;
    const durationMs = asFiniteNonNeg(issue.durationMs) ?? linkedEvent?.durationMs;

    if (linkedEvent) {
      explicitEventKinds.add(`${linkedEvent.id}:${kind}`);
    }

    rawIssues.push({
      id: issue.id,
      kind,
      source: asString(issue.source).trim(),
      actor,
      message: asString(issue.message).trim(),
      detail: asString(issue.detail).trim() || undefined,
      eventId: linkedEvent?.id,
      eventIndex: linkedEvent?.index,
      timestampMs: ts?.ms ?? linkedEvent?.timestampMs,
      timeLabel: ts?.timeLabel || linkedEvent?.timeLabel || '',
      durationMs,
      durationLabel: formatDurationText(durationMs, messages),
      order: orderCounter++,
    });
  }

  for (const ev of normalizedEvents) {
    if (ev.kind === 'termination') {
      if (explicitEventKinds.has(`${ev.id}:termination`)) {
        continue;
      }
      rawIssues.push({
        id: `auto:termination:${ev.id}`,
        kind: 'termination',
        source: ev.detail.termination?.title || ev.label,
        actor: ev.fromLabel,
        message: ev.detail.termination?.reason || ev.summary || ev.label,
        detail: ev.detail.termination?.rawCode,
        eventId: ev.id,
        eventIndex: ev.index,
        timestampMs: ev.timestampMs,
        timeLabel: ev.timeLabel,
        durationMs: ev.durationMs,
        durationLabel: ev.durationLabel,
        order: orderCounter++,
      });
    } else if (ev.status === 'error') {
      if (explicitEventKinds.has(`${ev.id}:error`)) {
        continue;
      }
      rawIssues.push({
        id: `auto:error:${ev.id}`,
        kind: 'error',
        source: ev.label,
        actor: ev.fromLabel,
        message:
          ev.detail.io?.autoErrorMessage ||
          ev.detail.callout?.body ||
          ev.summary ||
          ev.label,
        eventId: ev.id,
        eventIndex: ev.index,
        timestampMs: ev.timestampMs,
        timeLabel: ev.timeLabel,
        durationMs: ev.durationMs,
        durationLabel: ev.durationLabel,
        order: orderCounter++,
      });
    }
  }

  interface GroupedAcc extends NormalizedIssueGroup {
    firstEventIndex: number;
    firstRawOrder: number;
  }

  const groupMap = new Map<string, GroupedAcc>();
  const sortedRawIssues = [...rawIssues].sort((a, b) => {
    const timeA = a.timestampMs ?? Number.POSITIVE_INFINITY;
    const timeB = b.timestampMs ?? Number.POSITIVE_INFINITY;
    if (timeA !== timeB) return timeA - timeB;
    const idxA = a.eventIndex ?? Number.POSITIVE_INFINITY;
    const idxB = b.eventIndex ?? Number.POSITIVE_INFINITY;
    if (idxA !== idxB) return idxA - idxB;
    return a.order - b.order;
  });

  const byKind: Record<IssueKind, number> = {
    error: 0,
    warning: 0,
    termination: 0,
    inefficiency: 0,
  };

  for (const item of sortedRawIssues) {
    byKind[item.kind] += 1;
    const key = JSON.stringify([item.kind, item.actor, item.source, item.message]);
    const occurrence: NormalizedIssueOccurrence = {
      id: item.id,
      eventId: item.eventId,
      eventIndex: item.eventIndex,
      actor: item.actor,
      timestampMs: item.timestampMs,
      timeLabel: item.timeLabel,
      durationMs: item.durationMs,
      durationLabel: item.durationLabel,
    };
    const existing = groupMap.get(key);
    if (existing) {
      existing.occurrences.push(occurrence);
      existing.count = existing.occurrences.length;
      if (!existing.detail && item.detail) {
        existing.detail = item.detail;
      }
      if (item.eventIndex !== undefined && item.eventIndex < existing.firstEventIndex) {
        existing.firstEventIndex = item.eventIndex;
      }
      if (item.order < existing.firstRawOrder) {
        existing.firstRawOrder = item.order;
      }
    } else {
      groupMap.set(key, {
        key,
        kind: item.kind,
        source: item.source,
        actor: item.actor,
        message: item.message,
        detail: item.detail,
        count: 1,
        occurrences: [occurrence],
        firstEventIndex: item.eventIndex ?? Number.POSITIVE_INFINITY,
        firstRawOrder: item.order,
      });
    }
  }

  const groups: NormalizedIssueGroup[] = [...groupMap.values()]
    .sort((a, b) => {
      const kindDiff = ISSUE_KIND_ORDER[a.kind] - ISSUE_KIND_ORDER[b.kind];
      if (kindDiff !== 0) return kindDiff;
      if (a.firstEventIndex !== b.firstEventIndex) return a.firstEventIndex - b.firstEventIndex;
      return a.firstRawOrder - b.firstRawOrder;
    })
    .map(({ firstEventIndex: _evIdx, firstRawOrder: _rawOrd, ...group }) => group);

  const issues: NormalizedIssues = {
    total: rawIssues.length,
    groupCount: groups.length,
    byKind,
    groups,
  };

  /* 9. Aggregate Stats (loop-based: stack-safe for very large event lists) */
  let callCount = 0;
  let messageCount = 0;
  let lifecycleCount = 0;
  let terminationCount = 0;
  let errorCount = 0;
  let warningCount = 0;
  let callDurationSum = 0;
  let callDurationCount = 0;
  let allDurationSum = 0;
  let allDurationCount = 0;
  let maxDurationMs: number | null = null;
  let timestampedCount = 0;
  let minStartMs = Number.POSITIVE_INFINITY;
  let maxEndMs = Number.NEGATIVE_INFINITY;

  for (const ev of normalizedEvents) {
    if (ev.kind === 'call') {
      callCount += 1;
      if (ev.durationMs !== undefined) {
        callDurationSum += ev.durationMs;
        callDurationCount += 1;
      }
    } else if (ev.kind === 'message') {
      messageCount += 1;
    } else if (ev.kind === 'lifecycle') {
      lifecycleCount += 1;
    } else if (ev.kind === 'termination') {
      terminationCount += 1;
    }

    if (ev.status === 'error') errorCount += 1;
    if (ev.status === 'warning') warningCount += 1;

    if (ev.durationMs !== undefined) {
      allDurationSum += ev.durationMs;
      allDurationCount += 1;
      if (maxDurationMs === null || ev.durationMs > maxDurationMs) {
        maxDurationMs = ev.durationMs;
      }
    }

    if (ev.timestampMs !== undefined) {
      timestampedCount += 1;
      if (ev.timestampMs < minStartMs) minStartMs = ev.timestampMs;
      const endMs = ev.timestampMs + (ev.durationMs ?? 0);
      if (endMs > maxEndMs) maxEndMs = endMs;
    }
  }

  let totalDurationMs: number | null = null;
  if (timestampedCount >= 2) {
    totalDurationMs = Math.max(0, maxEndMs - minStartMs);
  } else if (allDurationCount > 0) {
    totalDurationMs = allDurationSum;
  }

  const stats: NormalizedStats = {
    participantCount: participants.length,
    eventCount: normalizedEvents.length,
    callCount,
    messageCount,
    lifecycleCount,
    terminationCount,
    errorCount,
    warningCount,
    issueCount: issues.total,
    totalDurationMs,
    avgCallDurationMs:
      callDurationCount > 0 ? Math.round(callDurationSum / callDurationCount) : null,
    maxDurationMs,
  };

  /* 10. Metrics (explicit or auto-derived with i18n keys) */
  const metrics: NormalizedMetric[] = [];
  if (Array.isArray(spec.metrics) && spec.metrics.length > 0) {
    for (const m of spec.metrics) {
      if (!isPlainObject(m)) continue;
      metrics.push({
        label: asString(m.label).trim(),
        value: typeof m.value === 'number' || typeof m.value === 'string' ? m.value : '',
        unit: asString(m.unit).trim() || undefined,
        tooltip: asString(m.tooltip).trim() || undefined,
        tone: whitelistEnum<Tone>(m.tone, SCHEMA_ENUMS.tone, 'neutral'),
        autoDerived: false,
      });
    }
  } else {
    metrics.push({
      label: messages.metricParticipants,
      labelKey: 'metricParticipants',
      value: stats.participantCount,
      tone: 'neutral',
      autoDerived: true,
    });
    metrics.push({
      label: messages.metricEvents,
      labelKey: 'metricEvents',
      value: stats.eventCount,
      unit: messages.unitCount || undefined,
      unitKey: 'unitCount',
      tone: 'neutral',
      autoDerived: true,
    });
    if (stats.callCount > 0) {
      metrics.push({
        label: messages.metricCalls,
        labelKey: 'metricCalls',
        value: stats.callCount,
        unit: messages.unitCount || undefined,
        unitKey: 'unitCount',
        tone: 'info',
        autoDerived: true,
      });
    }
    if (stats.totalDurationMs !== null) {
      metrics.push(buildDurationMetric(stats.totalDurationMs, 'metricTotalDuration', locale));
    }
    if (stats.avgCallDurationMs !== null) {
      metrics.push(buildDurationMetric(stats.avgCallDurationMs, 'metricAvgCallDuration', locale));
    }
  }

  /* 11. Timeline / Chronological Transcript Extraction */
  const rawEventById = new Map(rawEvents.map((ev) => [ev.id, ev]));
  const buildTimelineEntry = (ev: NormalizedEvent): NormalizedTimelineEntry => {
    const raw = rawEventById.get(ev.id);
    const tl = isPlainObject(raw?.timeline) ? (raw.timeline as InsightTimelineConfig) : undefined;
    const defaultRole: TimelineRole =
      ev.kind === 'lifecycle' || ev.kind === 'termination' || ev.isSelf
        ? 'system'
        : ev.from === firstParticipantId
          ? 'left'
          : 'right';
    const role = whitelistEnum<TimelineRole>(tl?.role, SCHEMA_ENUMS.timelineRole, defaultRole);
    const speaker = asString(tl?.speaker).trim() || ev.fromLabel;
    const body =
      asString(tl?.body).trim() ||
      ev.detail.quote?.text ||
      ev.detail.termination?.reason ||
      ev.detail.markdown ||
      ev.summary ||
      ev.label;

    const imageMap = new Map<string, NormalizedImage>();
    for (const img of [...ev.thumbnails, ...ev.detail.images]) {
      if (!imageMap.has(img.url)) imageMap.set(img.url, img);
    }

    return {
      eventId: ev.id,
      eventIndex: ev.index,
      role,
      speaker,
      target: ev.isSelf ? undefined : ev.toLabel,
      color: participantColorMap.get(ev.from) ?? ev.color,
      body,
      kind: ev.kind,
      status: ev.status,
      timestampMs: ev.timestampMs,
      timeLabel: ev.timeLabel,
      durationMs: ev.durationMs,
      durationLabel: ev.durationLabel,
      images: [...imageMap.values()],
    };
  };

  let timeline: NormalizedTimelineEntry[] = normalizedEvents
    .filter((ev) => {
      const raw = rawEventById.get(ev.id);
      const tl = isPlainObject(raw?.timeline) ? raw.timeline : undefined;
      if (tl?.include === true) return true;
      if (tl?.include === false) return false;
      return ev.kind === 'message' || ev.kind === 'termination' || Boolean(asString(tl?.body).trim());
    })
    .map(buildTimelineEntry);

  if (timeline.length === 0) {
    timeline = normalizedEvents
      .filter((ev) => {
        const raw = rawEventById.get(ev.id);
        const tl = isPlainObject(raw?.timeline) ? raw.timeline : undefined;
        return tl?.include !== false;
      })
      .map(buildTimelineEntry);
  }

  return {
    schemaVersion: '1.0',
    diagramType: 'sequence',
    meta,
    header,
    metrics,
    participants,
    segments,
    events: normalizedEvents,
    issues,
    timeline,
    stats,
  };
}
