import type { TimestampValue } from '../types.js';

/** Maximum Unix epoch milliseconds supported by ECMA-262 Date (inclusive). */
export const MAX_EPOCH_MS = 8_640_000_000_000_000;

/** Numeric timestamps strictly below 1e11 (~1973-03-03 in ms) are likely Unix epoch seconds. */
export const EPOCH_SECONDS_WARN_THRESHOLD = 1e11;

/** Hard upper bound on events per diagram to match JSON Schema maxItems. */
export const MAX_EVENTS = 10_000;

/** Strict lowercase http(s) URL without whitespace, backslashes, or authority credentials. */
export const SAFE_URL_RE = /^https?:\/\/[^\s/?#@\\]+(?:[/?#][^\s\\]*)?$/;

/** Strict 3-digit or 6-digit hex color code without surrounding whitespace. */
export const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Non-empty trimmed identifier without surrounding whitespace or embedded newlines. */
export const ID_PATTERN = /^\S(?:.*\S)?$/;

/** Matches strings containing at least one non-whitespace character (mirrors schema pattern "\S"). */
export const NON_EMPTY_RE = /\S/;

/**
 * Strict ISO-8601 date or date-time string.
 * Captures: 1=year, 2=month, 3=day, 4=time portion (with leading T), 5=timezone suffix.
 */
export const STRICT_ISO_RE =
  /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/;

export const SCHEMA_ENUMS = {
  locale: new Set(['en', 'zh']),
  theme: new Set(['light', 'dark', 'auto']),
  tone: new Set(['neutral', 'info', 'success', 'warning', 'error']),
  headerLinkIcon: new Set(['external', 'logs', 'trace', 'repo', 'docs', 'alert', 'link']),
  eventKind: new Set(['message', 'call', 'lifecycle', 'termination']),
  eventStyle: new Set(['default', 'emphasis', 'tool', 'dashed']),
  eventDisplay: new Set(['card', 'inline', 'dot']),
  eventStatus: new Set(['ok', 'error', 'warning', 'pending', 'muted']),
  badgeIcon: new Set(['clock', 'alert', 'retry', 'check', 'info']),
  timelineRole: new Set(['left', 'right', 'system']),
  stepKind: new Set(['condition', 'branch', 'action', 'switch', 'note', 'resource']),
  issueKind: new Set(['error', 'warning', 'termination', 'inefficiency']),
} as const;

export type PlainRecord = Record<string, unknown>;

export function isPlainObject(value: unknown): value is PlainRecord {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function own(obj: PlainRecord, key: string): unknown {
  return Object.hasOwn(obj, key) ? obj[key] : undefined;
}

export function codePointLength(value: string): number {
  return [...value].length;
}

/**
 * Validates a strict lowercase http:// or https:// URL without whitespace,
 * backslashes, or embedded credentials.
 */
export function isSafeHttpUrl(value: string): boolean {
  if (typeof value !== 'string' || value.length < 8) return false;
  if (!SAFE_URL_RE.test(value)) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns a normalized safe http/https URL string, or undefined if unsafe or invalid.
 */
export function sanitizeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (!isSafeHttpUrl(value)) return undefined;
  try {
    return new URL(value).href;
  } catch {
    return undefined;
  }
}

/**
 * Strictly validates a 3-digit or 6-digit hex color without trimming whitespace.
 */
export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value);
}

/**
 * Parses a strict ISO-8601 date/date-time string into epoch milliseconds (UTC).
 * Offsetless strings default to UTC ('Z') for deterministic cross-machine results.
 * Returns null if syntax or calendar date (e.g. Feb 30) is invalid.
 */
export function parseStrictIsoMs(value: string): number | null {
  const match = STRICT_ISO_RE.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hasTime = Boolean(match[4]);
  const hasZone = Boolean(match[5]);

  const calendarCheck = new Date(0);
  calendarCheck.setUTCFullYear(year, month - 1, day);
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return null;
  }

  const normalizedIso = !hasTime
    ? `${value}T00:00:00.000Z`
    : hasZone
      ? value
      : `${value}Z`;

  const ms = Date.parse(normalizedIso);
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_EPOCH_MS) {
    return null;
  }
  return ms;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export interface ParsedTimestamp {
  ms?: number;
  iso?: string;
  timeLabel: string;
  dateTimeLabel?: string;
  isLikelySeconds?: boolean;
}

/**
 * Deterministically parses a strict ISO-8601 string or epoch-ms number into UTC labels.
 * Safely guards NaN and out-of-range Date values without throwing RangeError.
 */
export function parseTimestamp(value: TimestampValue | undefined): ParsedTimestamp {
  if (value === undefined) {
    return { timeLabel: '' };
  }

  let ms: number;
  let isLikelySeconds = false;

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > MAX_EPOCH_MS) {
      return { timeLabel: '' };
    }
    ms = value;
    isLikelySeconds = value < EPOCH_SECONDS_WARN_THRESHOLD;
  } else if (typeof value === 'string') {
    const parsed = parseStrictIsoMs(value);
    if (parsed === null) {
      return { timeLabel: '' };
    }
    ms = parsed;
  } else {
    return { timeLabel: '' };
  }

  const date = new Date(ms);
  const timeMs = date.getTime();
  if (!Number.isFinite(timeMs)) {
    return { timeLabel: '' };
  }

  const hh = pad2(date.getUTCHours());
  const mm = pad2(date.getUTCMinutes());
  const ss = pad2(date.getUTCSeconds());
  const yyyy = String(date.getUTCFullYear()).padStart(4, '0');
  const mo = pad2(date.getUTCMonth() + 1);
  const dd = pad2(date.getUTCDate());

  const result: ParsedTimestamp = {
    ms: timeMs,
    iso: date.toISOString(),
    timeLabel: `${hh}:${mm}:${ss}`,
    dateTimeLabel: `${yyyy}-${mo}-${dd} ${hh}:${mm}:${ss} UTC`,
  };
  if (isLikelySeconds) {
    result.isLikelySeconds = true;
  }
  return result;
}

/**
 * Stably sorts contiguous runs of timestamped items in ascending chronological order
 * while keeping untimestamped items anchored at their authored indices.
 */
export function orderByAnchoredTimestamp<T>(
  items: readonly T[],
  getTimestampMs: (item: T) => number | undefined,
): T[] {
  const result: T[] = new Array(items.length);
  let i = 0;
  while (i < items.length) {
    if (getTimestampMs(items[i]) === undefined) {
      result[i] = items[i];
      i += 1;
      continue;
    }
    const start = i;
    while (i < items.length && getTimestampMs(items[i]) !== undefined) {
      i += 1;
    }
    const run = new Array<{ item: T; ts: number; offset: number }>(i - start);
    for (let k = 0; k < run.length; k += 1) {
      const item = items[start + k];
      run[k] = { item, ts: getTimestampMs(item)!, offset: k };
    }
    run.sort((a, b) => (a.ts !== b.ts ? a.ts - b.ts : a.offset - b.offset));
    for (let k = 0; k < run.length; k += 1) {
      result[start + k] = run[k].item;
    }
  }
  return result;
}

export function isJsonPrimitive(value: unknown): value is string | number | boolean | null {
  if (value === null) return true;
  if (typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  return false;
}
