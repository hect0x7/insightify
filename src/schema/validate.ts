import type {
  InsightSpec,
  JsonValidationResult,
  ValidationErrorCode,
  ValidationIssue,
  ValidationResult,
  ValidationWarning,
  ValidationWarningCode,
} from '../types.js';
import {
  codePointLength,
  EPOCH_SECONDS_WARN_THRESHOLD,
  ID_PATTERN,
  isJsonPrimitive,
  isPlainObject,
  isSafeHttpUrl,
  isValidHexColor,
  MAX_EPOCH_MS,
  MAX_EVENTS,
  NON_EMPTY_RE,
  orderByAnchoredTimestamp,
  own,
  parseStrictIsoMs,
  parseTimestamp,
  sanitizeUrl,
  SCHEMA_ENUMS,
  type PlainRecord,
} from './primitives.js';

export { isSafeHttpUrl, isValidHexColor, MAX_EPOCH_MS, MAX_EVENTS, sanitizeUrl, SCHEMA_ENUMS };

const ROOT_PROPS = new Set([
  '$schema',
  'schemaVersion',
  'diagramType',
  'meta',
  'header',
  'metrics',
  'participants',
  'segments',
  'events',
  'issues',
]);

const META_PROPS = new Set([
  'title',
  'subtitle',
  'locale',
  'theme',
  'generatedAt',
  'source',
  'tags',
]);

const HEADER_PROPS = new Set(['identities', 'links', 'verdict']);
const IDENTITY_PROPS = new Set(['label', 'value', 'href', 'copyable', 'relatedHref', 'relatedLabel']);
const HEADER_LINK_PROPS = new Set(['label', 'href', 'icon']);
const VERDICT_PROPS = new Set(['label', 'category', 'status', 'tone', 'summary', 'code']);
const METRIC_PROPS = new Set(['label', 'value', 'unit', 'tooltip', 'tone']);
const PARTICIPANT_PROPS = new Set(['id', 'label', 'sublabel', 'color', 'status', 'description']);
const SEGMENT_PROPS = new Set([
  'id',
  'label',
  'owner',
  'eventIds',
  'fromEventId',
  'toEventId',
  'links',
  'tone',
]);
const SEGMENT_LINK_PROPS = new Set(['label', 'href', 'title']);
const EVENT_PROPS = new Set([
  'id',
  'from',
  'to',
  'kind',
  'label',
  'summary',
  'timestamp',
  'durationMs',
  'segmentId',
  'style',
  'display',
  'status',
  'badges',
  'thumbnails',
  'timeline',
  'detail',
]);
const BADGE_PROPS = new Set(['text', 'tone', 'icon', 'tooltip']);
const IMAGE_PROPS = new Set(['url', 'alt', 'href']);
const TIMELINE_PROPS = new Set(['include', 'role', 'speaker', 'body']);
const DETAIL_PROPS = new Set([
  'kicker',
  'heading',
  'statusLabel',
  'description',
  'quote',
  'termination',
  'fields',
  'markdown',
  'steps',
  'io',
  'images',
  'callout',
  'raw',
  'links',
]);
const QUOTE_PROPS = new Set(['label', 'text']);
const TERMINATION_PROPS = new Set(['title', 'reason', 'rawCode']);
const FIELD_PROPS = new Set(['label', 'value', 'wide']);
const STEP_PROPS = new Set(['kind', 'badge', 'label', 'text', 'meta', 'items']);
const STEP_ITEM_PROPS = new Set(['label', 'value']);
const IO_PROPS = new Set(['inputLabel', 'outputLabel', 'input', 'output', 'highlights']);
const IO_HIGHLIGHT_PROPS = new Set(['path', 'value', 'reason', 'message']);
const CALLOUT_PROPS = new Set(['title', 'status', 'body', 'tone']);
const RAW_PROPS = new Set(['label', 'content']);
const DETAIL_LINK_PROPS = new Set(['label', 'href']);
const ISSUE_PROPS = new Set([
  'id',
  'kind',
  'source',
  'actor',
  'message',
  'eventId',
  'timestamp',
  'durationMs',
  'detail',
]);

function escapePointer(segment: string | number): string {
  return String(segment).replaceAll('~', '~0').replaceAll('/', '~1');
}

function joinPath(base: string, ...segments: Array<string | number>): string {
  const suffix = segments.map(escapePointer).join('/');
  if (!base || base === '/') {
    return `/${suffix}`;
  }
  return `${base}/${suffix}`;
}

function pushError(
  errors: ValidationIssue[],
  code: ValidationErrorCode,
  path: string,
  message: string,
  hint?: string,
): void {
  errors.push(hint ? { code, path, message, hint } : { code, path, message });
}

function pushWarning(
  warnings: ValidationWarning[],
  code: ValidationWarningCode,
  path: string,
  message: string,
  hint?: string,
): void {
  warnings.push(hint ? { code, path, message, hint } : { code, path, message });
}

function describeType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  return typeof value;
}

function checkUnknownProps(
  obj: PlainRecord,
  allowed: Set<string>,
  path: string,
  errors: ValidationIssue[],
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      pushError(
        errors,
        'E_UNKNOWN_PROP',
        joinPath(path, key),
        `Unknown property "${key}".`,
        `Allowed properties: ${[...allowed].join(', ')}.`,
      );
    }
  }
}

function checkString(
  value: unknown,
  path: string,
  errors: ValidationIssue[],
  options: { required?: boolean; nonEmpty?: boolean; maxLength?: number } = {},
): value is string {
  if (value === undefined) {
    if (options.required) {
      pushError(errors, 'E_REQUIRED', path, 'Required string field is missing.');
    }
    return false;
  }
  if (typeof value !== 'string') {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected string, received ${describeType(value)}.`);
    return false;
  }
  if (options.nonEmpty && !NON_EMPTY_RE.test(value)) {
    pushError(errors, 'E_INVALID_FORMAT', path, 'String must not be empty or whitespace-only.');
    return false;
  }
  if (options.maxLength !== undefined && codePointLength(value) > options.maxLength) {
    pushError(
      errors,
      'E_INVALID_FORMAT',
      path,
      `String exceeds maximum length of ${options.maxLength} characters.`,
    );
    return false;
  }
  return true;
}

function checkIdString(
  value: unknown,
  path: string,
  errors: ValidationIssue[],
  required = false,
): value is string {
  if (value === undefined) {
    if (required) {
      pushError(errors, 'E_REQUIRED', path, 'Required identifier string is missing.');
    }
    return false;
  }
  if (typeof value !== 'string') {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected string, received ${describeType(value)}.`);
    return false;
  }
  if (codePointLength(value) < 1 || codePointLength(value) > 128) {
    pushError(
      errors,
      'E_INVALID_FORMAT',
      path,
      'Identifier must be between 1 and 128 characters.',
    );
    return false;
  }
  if (!ID_PATTERN.test(value)) {
    pushError(
      errors,
      'E_INVALID_FORMAT',
      path,
      `Invalid identifier "${value}".`,
      'Identifiers must not have leading/trailing whitespace or line breaks.',
    );
    return false;
  }
  return true;
}

function checkBoolean(
  value: unknown,
  path: string,
  errors: ValidationIssue[],
): value is boolean {
  if (value === undefined) return false;
  if (typeof value !== 'boolean') {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected boolean, received ${describeType(value)}.`);
    return false;
  }
  return true;
}

function checkNonNegativeNumber(
  value: unknown,
  path: string,
  errors: ValidationIssue[],
): value is number {
  if (value === undefined) return false;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    pushError(
      errors,
      'E_INVALID_TYPE',
      path,
      `Expected finite number, received ${describeType(value)}.`,
    );
    return false;
  }
  if (value < 0) {
    pushError(errors, 'E_INVALID_FORMAT', path, 'Number must be greater than or equal to 0.');
    return false;
  }
  return true;
}

function checkEnum(
  value: unknown,
  allowed: ReadonlySet<string>,
  path: string,
  errors: ValidationIssue[],
  required = false,
): value is string {
  if (value === undefined) {
    if (required) {
      pushError(
        errors,
        'E_REQUIRED',
        path,
        'Required enum field is missing.',
        `Expected one of: ${[...allowed].join(', ')}.`,
      );
    }
    return false;
  }
  if (typeof value !== 'string') {
    pushError(
      errors,
      'E_INVALID_TYPE',
      path,
      `Expected string enum, received ${describeType(value)}.`,
      `Allowed values: ${[...allowed].join(', ')}.`,
    );
    return false;
  }
  if (!allowed.has(value)) {
    pushError(
      errors,
      'E_INVALID_ENUM',
      path,
      `Invalid value "${value}".`,
      `Allowed values: ${[...allowed].join(', ')}.`,
    );
    return false;
  }
  return true;
}

function checkSafeUrlField(
  value: unknown,
  path: string,
  errors: ValidationIssue[],
  required = false,
): value is string {
  if (value === undefined) {
    if (required) {
      pushError(errors, 'E_REQUIRED', path, 'Required URL field is missing.');
    }
    return false;
  }
  if (typeof value !== 'string') {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected URL string, received ${describeType(value)}.`);
    return false;
  }
  if (!isSafeHttpUrl(value)) {
    pushError(
      errors,
      'E_URL_PROTOCOL',
      path,
      `Unsafe or invalid URL "${value}".`,
      'Use a lowercase http:// or https:// URL without whitespace, backslashes, or embedded credentials.',
    );
    return false;
  }
  return true;
}

function checkTimestamp(
  value: unknown,
  path: string,
  errors: ValidationIssue[],
  warnings: ValidationWarning[],
): boolean {
  if (value === undefined) return true;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      pushError(errors, 'E_INVALID_TYPE', path, 'Timestamp number must be finite.');
      return false;
    }
    if (value < 0 || value > MAX_EPOCH_MS) {
      pushError(
        errors,
        'E_INVALID_FORMAT',
        path,
        `Timestamp epoch milliseconds must be between 0 and ${MAX_EPOCH_MS}.`,
        'Provide Unix epoch milliseconds (e.g. 1712916900000) or a strict ISO-8601 string.',
      );
      return false;
    }
    if (value < EPOCH_SECONDS_WARN_THRESHOLD) {
      pushWarning(
        warnings,
        'W_EPOCH_SECONDS',
        path,
        `Numeric timestamp ${value} is below 1e11 and looks like Unix epoch seconds rather than milliseconds.`,
        'Multiply Unix epoch seconds by 1000 to supply milliseconds, or use an ISO-8601 string.',
      );
    }
    return true;
  }
  if (typeof value === 'string') {
    if (parseStrictIsoMs(value) === null) {
      pushError(
        errors,
        'E_INVALID_FORMAT',
        path,
        `Invalid ISO-8601 timestamp "${value}".`,
        'Use strict ISO-8601 format (e.g. "2026-04-12T10:15:00Z", "2026-04-12T10:15:00.250+08:00", or "2026-04-12").',
      );
      return false;
    }
    return true;
  }
  pushError(
    errors,
    'E_INVALID_TYPE',
    path,
    `Expected ISO-8601 string or epoch ms number, received ${describeType(value)}.`,
  );
  return false;
}

function validateImage(value: unknown, path: string, errors: ValidationIssue[]): void {
  if (!isPlainObject(value)) {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected image object, received ${describeType(value)}.`);
    return;
  }
  checkUnknownProps(value, IMAGE_PROPS, path, errors);
  checkSafeUrlField(own(value, 'url'), joinPath(path, 'url'), errors, true);
  const alt = own(value, 'alt');
  if (alt !== undefined) checkString(alt, joinPath(path, 'alt'), errors);
  const href = own(value, 'href');
  if (href !== undefined) checkSafeUrlField(href, joinPath(path, 'href'), errors);
}

function validateMeta(
  value: unknown,
  path: string,
  errors: ValidationIssue[],
  warnings: ValidationWarning[],
): void {
  if (value === undefined) {
    pushError(errors, 'E_REQUIRED', path, 'Required object "meta" is missing.');
    return;
  }
  if (!isPlainObject(value)) {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected object, received ${describeType(value)}.`);
    return;
  }
  checkUnknownProps(value, META_PROPS, path, errors);
  checkString(own(value, 'title'), joinPath(path, 'title'), errors, { required: true, nonEmpty: true });
  const subtitle = own(value, 'subtitle');
  if (subtitle !== undefined) checkString(subtitle, joinPath(path, 'subtitle'), errors);
  const locale = own(value, 'locale');
  if (locale !== undefined) checkEnum(locale, SCHEMA_ENUMS.locale, joinPath(path, 'locale'), errors);
  const theme = own(value, 'theme');
  if (theme !== undefined) checkEnum(theme, SCHEMA_ENUMS.theme, joinPath(path, 'theme'), errors);
  const generatedAt = own(value, 'generatedAt');
  if (generatedAt !== undefined) checkTimestamp(generatedAt, joinPath(path, 'generatedAt'), errors, warnings);
  const source = own(value, 'source');
  if (source !== undefined) checkString(source, joinPath(path, 'source'), errors);
  const tags = own(value, 'tags');
  if (tags !== undefined) {
    const tagsPath = joinPath(path, 'tags');
    if (!Array.isArray(tags)) {
      pushError(errors, 'E_INVALID_TYPE', tagsPath, `Expected array, received ${describeType(tags)}.`);
    } else {
      tags.forEach((tag, idx) => {
        checkString(tag, joinPath(tagsPath, idx), errors, { required: true, nonEmpty: true });
      });
    }
  }
}

function validateHeader(value: unknown, path: string, errors: ValidationIssue[]): void {
  if (value === undefined) return;
  if (!isPlainObject(value)) {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected object, received ${describeType(value)}.`);
    return;
  }
  checkUnknownProps(value, HEADER_PROPS, path, errors);

  const identities = own(value, 'identities');
  if (identities !== undefined) {
    const listPath = joinPath(path, 'identities');
    if (!Array.isArray(identities)) {
      pushError(errors, 'E_INVALID_TYPE', listPath, `Expected array, received ${describeType(identities)}.`);
    } else {
      identities.forEach((item, idx) => {
        const itemPath = joinPath(listPath, idx);
        if (!isPlainObject(item)) {
          pushError(errors, 'E_INVALID_TYPE', itemPath, `Expected object, received ${describeType(item)}.`);
          return;
        }
        checkUnknownProps(item, IDENTITY_PROPS, itemPath, errors);
        checkString(own(item, 'label'), joinPath(itemPath, 'label'), errors, { required: true, nonEmpty: true });
        checkString(own(item, 'value'), joinPath(itemPath, 'value'), errors, { required: true, nonEmpty: true });
        const href = own(item, 'href');
        if (href !== undefined) checkSafeUrlField(href, joinPath(itemPath, 'href'), errors);
        const copyable = own(item, 'copyable');
        if (copyable !== undefined) checkBoolean(copyable, joinPath(itemPath, 'copyable'), errors);
        const relatedHref = own(item, 'relatedHref');
        if (relatedHref !== undefined) checkSafeUrlField(relatedHref, joinPath(itemPath, 'relatedHref'), errors);
        const relatedLabel = own(item, 'relatedLabel');
        if (relatedLabel !== undefined) checkString(relatedLabel, joinPath(itemPath, 'relatedLabel'), errors);
      });
    }
  }

  const links = own(value, 'links');
  if (links !== undefined) {
    const listPath = joinPath(path, 'links');
    if (!Array.isArray(links)) {
      pushError(errors, 'E_INVALID_TYPE', listPath, `Expected array, received ${describeType(links)}.`);
    } else {
      links.forEach((item, idx) => {
        const itemPath = joinPath(listPath, idx);
        if (!isPlainObject(item)) {
          pushError(errors, 'E_INVALID_TYPE', itemPath, `Expected object, received ${describeType(item)}.`);
          return;
        }
        checkUnknownProps(item, HEADER_LINK_PROPS, itemPath, errors);
        checkString(own(item, 'label'), joinPath(itemPath, 'label'), errors, { required: true, nonEmpty: true });
        checkSafeUrlField(own(item, 'href'), joinPath(itemPath, 'href'), errors, true);
        const icon = own(item, 'icon');
        if (icon !== undefined) checkEnum(icon, SCHEMA_ENUMS.headerLinkIcon, joinPath(itemPath, 'icon'), errors);
      });
    }
  }

  const verdict = own(value, 'verdict');
  if (verdict !== undefined) {
    const vPath = joinPath(path, 'verdict');
    if (!isPlainObject(verdict)) {
      pushError(errors, 'E_INVALID_TYPE', vPath, `Expected object, received ${describeType(verdict)}.`);
    } else {
      checkUnknownProps(verdict, VERDICT_PROPS, vPath, errors);
      checkString(own(verdict, 'label'), joinPath(vPath, 'label'), errors, { required: true, nonEmpty: true });
      const category = own(verdict, 'category');
      if (category !== undefined) checkString(category, joinPath(vPath, 'category'), errors);
      const status = own(verdict, 'status');
      if (status !== undefined) checkString(status, joinPath(vPath, 'status'), errors);
      const tone = own(verdict, 'tone');
      if (tone !== undefined) checkEnum(tone, SCHEMA_ENUMS.tone, joinPath(vPath, 'tone'), errors);
      const summary = own(verdict, 'summary');
      if (summary !== undefined) checkString(summary, joinPath(vPath, 'summary'), errors);
      const code = own(verdict, 'code');
      if (code !== undefined) checkString(code, joinPath(vPath, 'code'), errors);
    }
  }
}

function validateMetrics(value: unknown, path: string, errors: ValidationIssue[]): void {
  if (value === undefined) return;
  if (!Array.isArray(value)) {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected array, received ${describeType(value)}.`);
    return;
  }
  value.forEach((item, idx) => {
    const itemPath = joinPath(path, idx);
    if (!isPlainObject(item)) {
      pushError(errors, 'E_INVALID_TYPE', itemPath, `Expected object, received ${describeType(item)}.`);
      return;
    }
    checkUnknownProps(item, METRIC_PROPS, itemPath, errors);
    checkString(own(item, 'label'), joinPath(itemPath, 'label'), errors, { required: true, nonEmpty: true });
    const valPath = joinPath(itemPath, 'value');
    const metricVal = own(item, 'value');
    if (metricVal === undefined) {
      pushError(errors, 'E_REQUIRED', valPath, 'Required metric value is missing.');
    } else if (
      typeof metricVal !== 'string' &&
      !(typeof metricVal === 'number' && Number.isFinite(metricVal))
    ) {
      pushError(
        errors,
        'E_INVALID_TYPE',
        valPath,
        `Expected string or finite number, received ${describeType(metricVal)}.`,
      );
    }
    const unit = own(item, 'unit');
    if (unit !== undefined) checkString(unit, joinPath(itemPath, 'unit'), errors);
    const tooltip = own(item, 'tooltip');
    if (tooltip !== undefined) checkString(tooltip, joinPath(itemPath, 'tooltip'), errors);
    const tone = own(item, 'tone');
    if (tone !== undefined) checkEnum(tone, SCHEMA_ENUMS.tone, joinPath(itemPath, 'tone'), errors);
  });
}

function validateEventDetail(value: unknown, path: string, errors: ValidationIssue[]): void {
  if (value === undefined) return;
  if (!isPlainObject(value)) {
    pushError(errors, 'E_INVALID_TYPE', path, `Expected object, received ${describeType(value)}.`);
    return;
  }
  checkUnknownProps(value, DETAIL_PROPS, path, errors);
  const kicker = own(value, 'kicker');
  if (kicker !== undefined) checkString(kicker, joinPath(path, 'kicker'), errors);
  const heading = own(value, 'heading');
  if (heading !== undefined) checkString(heading, joinPath(path, 'heading'), errors);
  const statusLabel = own(value, 'statusLabel');
  if (statusLabel !== undefined) checkString(statusLabel, joinPath(path, 'statusLabel'), errors);
  const description = own(value, 'description');
  if (description !== undefined) checkString(description, joinPath(path, 'description'), errors);
  const markdown = own(value, 'markdown');
  if (markdown !== undefined) checkString(markdown, joinPath(path, 'markdown'), errors);

  const quote = own(value, 'quote');
  if (quote !== undefined) {
    const qPath = joinPath(path, 'quote');
    if (!isPlainObject(quote)) {
      pushError(errors, 'E_INVALID_TYPE', qPath, `Expected object, received ${describeType(quote)}.`);
    } else {
      checkUnknownProps(quote, QUOTE_PROPS, qPath, errors);
      const qLabel = own(quote, 'label');
      if (qLabel !== undefined) checkString(qLabel, joinPath(qPath, 'label'), errors);
      checkString(own(quote, 'text'), joinPath(qPath, 'text'), errors, { required: true, nonEmpty: true });
    }
  }

  const termination = own(value, 'termination');
  if (termination !== undefined) {
    const tPath = joinPath(path, 'termination');
    if (!isPlainObject(termination)) {
      pushError(errors, 'E_INVALID_TYPE', tPath, `Expected object, received ${describeType(termination)}.`);
    } else {
      checkUnknownProps(termination, TERMINATION_PROPS, tPath, errors);
      checkString(own(termination, 'title'), joinPath(tPath, 'title'), errors, { required: true, nonEmpty: true });
      checkString(own(termination, 'reason'), joinPath(tPath, 'reason'), errors, { required: true, nonEmpty: true });
      const rawCode = own(termination, 'rawCode');
      if (rawCode !== undefined) checkString(rawCode, joinPath(tPath, 'rawCode'), errors);
    }
  }

  const fields = own(value, 'fields');
  if (fields !== undefined) {
    const listPath = joinPath(path, 'fields');
    if (!Array.isArray(fields)) {
      pushError(errors, 'E_INVALID_TYPE', listPath, `Expected array, received ${describeType(fields)}.`);
    } else {
      fields.forEach((field, idx) => {
        const fPath = joinPath(listPath, idx);
        if (!isPlainObject(field)) {
          pushError(errors, 'E_INVALID_TYPE', fPath, `Expected object, received ${describeType(field)}.`);
          return;
        }
        checkUnknownProps(field, FIELD_PROPS, fPath, errors);
        checkString(own(field, 'label'), joinPath(fPath, 'label'), errors, { required: true, nonEmpty: true });
        checkString(own(field, 'value'), joinPath(fPath, 'value'), errors, { required: true });
        const wide = own(field, 'wide');
        if (wide !== undefined) checkBoolean(wide, joinPath(fPath, 'wide'), errors);
      });
    }
  }

  const steps = own(value, 'steps');
  if (steps !== undefined) {
    const listPath = joinPath(path, 'steps');
    if (!Array.isArray(steps)) {
      pushError(errors, 'E_INVALID_TYPE', listPath, `Expected array, received ${describeType(steps)}.`);
    } else {
      steps.forEach((step, idx) => {
        const sPath = joinPath(listPath, idx);
        if (!isPlainObject(step)) {
          pushError(errors, 'E_INVALID_TYPE', sPath, `Expected object, received ${describeType(step)}.`);
          return;
        }
        checkUnknownProps(step, STEP_PROPS, sPath, errors);
        checkEnum(own(step, 'kind'), SCHEMA_ENUMS.stepKind, joinPath(sPath, 'kind'), errors, true);
        const badge = own(step, 'badge');
        if (badge !== undefined) checkString(badge, joinPath(sPath, 'badge'), errors);
        const label = own(step, 'label');
        if (label !== undefined) checkString(label, joinPath(sPath, 'label'), errors);
        checkString(own(step, 'text'), joinPath(sPath, 'text'), errors, { required: true, nonEmpty: true });
        const meta = own(step, 'meta');
        if (meta !== undefined) checkString(meta, joinPath(sPath, 'meta'), errors);
        const items = own(step, 'items');
        if (items !== undefined) {
          const itemsPath = joinPath(sPath, 'items');
          if (!Array.isArray(items)) {
            pushError(errors, 'E_INVALID_TYPE', itemsPath, `Expected array, received ${describeType(items)}.`);
          } else {
            items.forEach((sub, sIdx) => {
              const subPath = joinPath(itemsPath, sIdx);
              if (!isPlainObject(sub)) {
                pushError(errors, 'E_INVALID_TYPE', subPath, `Expected object, received ${describeType(sub)}.`);
                return;
              }
              checkUnknownProps(sub, STEP_ITEM_PROPS, subPath, errors);
              checkString(own(sub, 'label'), joinPath(subPath, 'label'), errors, { required: true, nonEmpty: true });
              checkString(own(sub, 'value'), joinPath(subPath, 'value'), errors, { required: true });
            });
          }
        }
      });
    }
  }

  const io = own(value, 'io');
  if (io !== undefined) {
    const ioPath = joinPath(path, 'io');
    if (!isPlainObject(io)) {
      pushError(errors, 'E_INVALID_TYPE', ioPath, `Expected object, received ${describeType(io)}.`);
    } else {
      checkUnknownProps(io, IO_PROPS, ioPath, errors);
      const inputLabel = own(io, 'inputLabel');
      if (inputLabel !== undefined) checkString(inputLabel, joinPath(ioPath, 'inputLabel'), errors);
      const outputLabel = own(io, 'outputLabel');
      if (outputLabel !== undefined) checkString(outputLabel, joinPath(ioPath, 'outputLabel'), errors);
      const highlights = own(io, 'highlights');
      if (highlights !== undefined) {
        const hlPath = joinPath(ioPath, 'highlights');
        if (!Array.isArray(highlights)) {
          pushError(errors, 'E_INVALID_TYPE', hlPath, `Expected array, received ${describeType(highlights)}.`);
        } else {
          highlights.forEach((hl, idx) => {
            const itemPath = joinPath(hlPath, idx);
            if (!isPlainObject(hl)) {
              pushError(errors, 'E_INVALID_TYPE', itemPath, `Expected object, received ${describeType(hl)}.`);
              return;
            }
            checkUnknownProps(hl, IO_HIGHLIGHT_PROPS, itemPath, errors);
            checkString(own(hl, 'path'), joinPath(itemPath, 'path'), errors, { required: true, nonEmpty: true });
            const hlVal = own(hl, 'value');
            if (hlVal !== undefined && !isJsonPrimitive(hlVal)) {
              pushError(
                errors,
                'E_INVALID_TYPE',
                joinPath(itemPath, 'value'),
                `Expected JSON primitive (string, finite number, boolean, or null), received ${describeType(hlVal)}.`,
                'Use a primitive value to match leaf JSON fields at the specified path.',
              );
            }
            const reason = own(hl, 'reason');
            if (reason !== undefined) checkBoolean(reason, joinPath(itemPath, 'reason'), errors);
            const message = own(hl, 'message');
            if (message !== undefined) checkString(message, joinPath(itemPath, 'message'), errors);
          });
        }
      }
    }
  }

  const images = own(value, 'images');
  if (images !== undefined) {
    const imgPath = joinPath(path, 'images');
    if (!Array.isArray(images)) {
      pushError(errors, 'E_INVALID_TYPE', imgPath, `Expected array, received ${describeType(images)}.`);
    } else {
      images.forEach((img, idx) => validateImage(img, joinPath(imgPath, idx), errors));
    }
  }

  const callout = own(value, 'callout');
  if (callout !== undefined) {
    const cPath = joinPath(path, 'callout');
    if (!isPlainObject(callout)) {
      pushError(errors, 'E_INVALID_TYPE', cPath, `Expected object, received ${describeType(callout)}.`);
    } else {
      checkUnknownProps(callout, CALLOUT_PROPS, cPath, errors);
      checkString(own(callout, 'title'), joinPath(cPath, 'title'), errors, { required: true, nonEmpty: true });
      const status = own(callout, 'status');
      if (status !== undefined) checkString(status, joinPath(cPath, 'status'), errors);
      checkString(own(callout, 'body'), joinPath(cPath, 'body'), errors, { required: true, nonEmpty: true });
      const tone = own(callout, 'tone');
      if (tone !== undefined) checkEnum(tone, SCHEMA_ENUMS.tone, joinPath(cPath, 'tone'), errors);
    }
  }

  const raw = own(value, 'raw');
  if (raw !== undefined) {
    const rPath = joinPath(path, 'raw');
    if (!isPlainObject(raw)) {
      pushError(errors, 'E_INVALID_TYPE', rPath, `Expected object, received ${describeType(raw)}.`);
    } else {
      checkUnknownProps(raw, RAW_PROPS, rPath, errors);
      const rLabel = own(raw, 'label');
      if (rLabel !== undefined) checkString(rLabel, joinPath(rPath, 'label'), errors);
      if (own(raw, 'content') === undefined) {
        pushError(errors, 'E_REQUIRED', joinPath(rPath, 'content'), 'Required raw content is missing.');
      }
    }
  }

  const links = own(value, 'links');
  if (links !== undefined) {
    const listPath = joinPath(path, 'links');
    if (!Array.isArray(links)) {
      pushError(errors, 'E_INVALID_TYPE', listPath, `Expected array, received ${describeType(links)}.`);
    } else {
      links.forEach((link, idx) => {
        const lPath = joinPath(listPath, idx);
        if (!isPlainObject(link)) {
          pushError(errors, 'E_INVALID_TYPE', lPath, `Expected object, received ${describeType(link)}.`);
          return;
        }
        checkUnknownProps(link, DETAIL_LINK_PROPS, lPath, errors);
        checkString(own(link, 'label'), joinPath(lPath, 'label'), errors, { required: true, nonEmpty: true });
        checkSafeUrlField(own(link, 'href'), joinPath(lPath, 'href'), errors, true);
      });
    }
  }
}

/**
 * Strictly validates an untyped input against the Insightify Sequence 1.0 specification.
 * Enforces schema constraints, URL safety, ID uniqueness, cross-reference integrity,
 * and post-ordering segment contiguity.
 */
export function validate(input: unknown): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationWarning[] = [];

  if (!isPlainObject(input)) {
    pushError(
      errors,
      'E_INVALID_TYPE',
      '/',
      `Specification root must be a JSON object, received ${describeType(input)}.`,
      'Provide a JSON object with schemaVersion, diagramType, meta, participants, and events.',
    );
    return { valid: false, errors, warnings };
  }

  checkUnknownProps(input, ROOT_PROPS, '', errors);

  const schemaField = own(input, '$schema');
  if (schemaField !== undefined) {
    checkString(schemaField, '/$schema', errors);
  }

  const schemaVersion = own(input, 'schemaVersion');
  if (schemaVersion === undefined) {
    pushError(
      errors,
      'E_REQUIRED',
      '/schemaVersion',
      'Required field "schemaVersion" is missing.',
      'Set "schemaVersion": "1.0".',
    );
  } else if (schemaVersion !== '1.0') {
    pushError(
      errors,
      'E_INVALID_ENUM',
      '/schemaVersion',
      `Unsupported schemaVersion "${String(schemaVersion)}".`,
      'Set "schemaVersion": "1.0".',
    );
  }

  const diagramType = own(input, 'diagramType');
  if (diagramType === undefined) {
    pushError(
      errors,
      'E_REQUIRED',
      '/diagramType',
      'Required field "diagramType" is missing.',
      'Set "diagramType": "sequence".',
    );
  } else if (diagramType !== 'sequence') {
    pushError(
      errors,
      'E_INVALID_ENUM',
      '/diagramType',
      `Unsupported diagramType "${String(diagramType)}".`,
      'Set "diagramType": "sequence".',
    );
  }

  validateMeta(own(input, 'meta'), '/meta', errors, warnings);
  validateHeader(own(input, 'header'), '/header', errors);
  validateMetrics(own(input, 'metrics'), '/metrics', errors);

  /* Participants */
  const participantIds = new Set<string>();
  const rawParticipants = own(input, 'participants');
  if (rawParticipants === undefined) {
    pushError(
      errors,
      'E_REQUIRED',
      '/participants',
      'Required array "participants" is missing.',
      'Add at least 2 participants with unique "id" and "label" fields.',
    );
  } else if (!Array.isArray(rawParticipants)) {
    pushError(
      errors,
      'E_INVALID_TYPE',
      '/participants',
      `Expected array, received ${describeType(rawParticipants)}.`,
    );
  } else {
    if (rawParticipants.length < 2) {
      pushError(
        errors,
        'E_INVALID_FORMAT',
        '/participants',
        `At least 2 participants are required, received ${rawParticipants.length}.`,
        'Define at least two actors or systems participating in the sequence.',
      );
    }
    rawParticipants.forEach((p, idx) => {
      const pPath = joinPath('/participants', idx);
      if (!isPlainObject(p)) {
        pushError(errors, 'E_INVALID_TYPE', pPath, `Expected object, received ${describeType(p)}.`);
        return;
      }
      checkUnknownProps(p, PARTICIPANT_PROPS, pPath, errors);
      const pid = own(p, 'id');
      if (checkIdString(pid, joinPath(pPath, 'id'), errors, true)) {
        if (participantIds.has(pid)) {
          pushError(
            errors,
            'E_DUPLICATE_ID',
            joinPath(pPath, 'id'),
            `Duplicate participant id "${pid}".`,
            'Every participant must have a unique "id".',
          );
        } else {
          participantIds.add(pid);
        }
      }
      checkString(own(p, 'label'), joinPath(pPath, 'label'), errors, { required: true, nonEmpty: true });
      const sublabel = own(p, 'sublabel');
      if (sublabel !== undefined) checkString(sublabel, joinPath(pPath, 'sublabel'), errors);
      const color = own(p, 'color');
      if (color !== undefined) {
        if (typeof color !== 'string') {
          pushError(
            errors,
            'E_INVALID_TYPE',
            joinPath(pPath, 'color'),
            `Expected hex color string, received ${describeType(color)}.`,
          );
        } else if (!isValidHexColor(color)) {
          pushError(
            errors,
            'E_INVALID_FORMAT',
            joinPath(pPath, 'color'),
            `Invalid hex color "${color}".`,
            'Use a 3-digit or 6-digit hex color such as "#0ea5e9" without surrounding whitespace.',
          );
        }
      }
      const status = own(p, 'status');
      if (status !== undefined) checkString(status, joinPath(pPath, 'status'), errors);
      const description = own(p, 'description');
      if (description !== undefined) checkString(description, joinPath(pPath, 'description'), errors);
    });
  }

  /* Segments (pass 1: structure + IDs) */
  const segmentIds = new Set<string>();
  const segmentRefs: Array<{
    id?: string;
    path: string;
    owner?: string;
    eventIds?: Array<{ id: string; path: string }>;
    fromEventId?: string;
    toEventId?: string;
  }> = [];

  const rawSegments = own(input, 'segments');
  if (rawSegments !== undefined) {
    if (!Array.isArray(rawSegments)) {
      pushError(
        errors,
        'E_INVALID_TYPE',
        '/segments',
        `Expected array, received ${describeType(rawSegments)}.`,
      );
    } else {
      rawSegments.forEach((seg, idx) => {
        const sPath = joinPath('/segments', idx);
        if (!isPlainObject(seg)) {
          pushError(errors, 'E_INVALID_TYPE', sPath, `Expected object, received ${describeType(seg)}.`);
          return;
        }
        checkUnknownProps(seg, SEGMENT_PROPS, sPath, errors);
        const refEntry: (typeof segmentRefs)[number] = { path: sPath };
        const sid = own(seg, 'id');
        if (checkIdString(sid, joinPath(sPath, 'id'), errors, true)) {
          refEntry.id = sid;
          if (segmentIds.has(sid)) {
            pushError(
              errors,
              'E_DUPLICATE_ID',
              joinPath(sPath, 'id'),
              `Duplicate segment id "${sid}".`,
              'Every segment must have a unique "id".',
            );
          } else {
            segmentIds.add(sid);
          }
        }
        checkString(own(seg, 'label'), joinPath(sPath, 'label'), errors, { required: true, nonEmpty: true });

        const owner = own(seg, 'owner');
        if (owner !== undefined && checkIdString(owner, joinPath(sPath, 'owner'), errors)) {
          refEntry.owner = owner;
        }
        const segEventIds = own(seg, 'eventIds');
        if (segEventIds !== undefined) {
          const eIdsPath = joinPath(sPath, 'eventIds');
          if (!Array.isArray(segEventIds)) {
            pushError(errors, 'E_INVALID_TYPE', eIdsPath, `Expected array, received ${describeType(segEventIds)}.`);
          } else {
            if (segEventIds.length < 1) {
              pushError(
                errors,
                'E_INVALID_FORMAT',
                eIdsPath,
                'Segment "eventIds" must contain at least 1 event ID.',
              );
            }
            refEntry.eventIds = [];
            segEventIds.forEach((eid, eIdx) => {
              const eidPath = joinPath(eIdsPath, eIdx);
              if (checkIdString(eid, eidPath, errors, true)) {
                refEntry.eventIds!.push({ id: eid, path: eidPath });
              }
            });
          }
        }
        const fromEventId = own(seg, 'fromEventId');
        if (fromEventId !== undefined && checkIdString(fromEventId, joinPath(sPath, 'fromEventId'), errors)) {
          refEntry.fromEventId = fromEventId;
        }
        const toEventId = own(seg, 'toEventId');
        if (toEventId !== undefined && checkIdString(toEventId, joinPath(sPath, 'toEventId'), errors)) {
          refEntry.toEventId = toEventId;
        }
        const links = own(seg, 'links');
        if (links !== undefined) {
          const linksPath = joinPath(sPath, 'links');
          if (!Array.isArray(links)) {
            pushError(errors, 'E_INVALID_TYPE', linksPath, `Expected array, received ${describeType(links)}.`);
          } else {
            links.forEach((link, lIdx) => {
              const lPath = joinPath(linksPath, lIdx);
              if (!isPlainObject(link)) {
                pushError(errors, 'E_INVALID_TYPE', lPath, `Expected object, received ${describeType(link)}.`);
                return;
              }
              checkUnknownProps(link, SEGMENT_LINK_PROPS, lPath, errors);
              checkString(own(link, 'label'), joinPath(lPath, 'label'), errors, { required: true, nonEmpty: true });
              checkSafeUrlField(own(link, 'href'), joinPath(lPath, 'href'), errors, true);
              const title = own(link, 'title');
              if (title !== undefined) checkString(title, joinPath(lPath, 'title'), errors);
            });
          }
        }
        const tone = own(seg, 'tone');
        if (tone !== undefined) checkEnum(tone, SCHEMA_ENUMS.tone, joinPath(sPath, 'tone'), errors);
        segmentRefs.push(refEntry);
      });
    }
  }

  /* Events */
  const eventIds = new Set<string>();
  const eventRefs: Array<{
    id?: string;
    path: string;
    from?: string;
    to?: string;
    segmentId?: string;
    timestampMs?: number;
  }> = [];

  const rawEvents = own(input, 'events');
  if (rawEvents === undefined) {
    pushError(
      errors,
      'E_REQUIRED',
      '/events',
      'Required array "events" is missing.',
      'Add at least 1 event describing an interaction between participants.',
    );
  } else if (!Array.isArray(rawEvents)) {
    pushError(
      errors,
      'E_INVALID_TYPE',
      '/events',
      `Expected array, received ${describeType(rawEvents)}.`,
    );
  } else {
    if (rawEvents.length < 1) {
      pushError(
        errors,
        'E_INVALID_FORMAT',
        '/events',
        'At least 1 event is required.',
        'Add at least one entry to the "events" array.',
      );
    } else if (rawEvents.length > MAX_EVENTS) {
      pushError(
        errors,
        'E_INVALID_FORMAT',
        '/events',
        `Event count (${rawEvents.length}) exceeds maximum allowed (${MAX_EVENTS}).`,
        `Reduce the events array to at most ${MAX_EVENTS} entries.`,
      );
    }
    rawEvents.forEach((ev, idx) => {
      const ePath = joinPath('/events', idx);
      if (!isPlainObject(ev)) {
        pushError(errors, 'E_INVALID_TYPE', ePath, `Expected object, received ${describeType(ev)}.`);
        return;
      }
      checkUnknownProps(ev, EVENT_PROPS, ePath, errors);

      const refEntry: (typeof eventRefs)[number] = { path: ePath };
      const eid = own(ev, 'id');
      if (checkIdString(eid, joinPath(ePath, 'id'), errors, true)) {
        refEntry.id = eid;
        if (eventIds.has(eid)) {
          pushError(
            errors,
            'E_DUPLICATE_ID',
            joinPath(ePath, 'id'),
            `Duplicate event id "${eid}".`,
            'Every event must have a unique "id".',
          );
        } else {
          eventIds.add(eid);
        }
      }

      const from = own(ev, 'from');
      if (checkIdString(from, joinPath(ePath, 'from'), errors, true)) {
        refEntry.from = from;
      }
      const to = own(ev, 'to');
      if (checkIdString(to, joinPath(ePath, 'to'), errors, true)) {
        refEntry.to = to;
      }
      checkEnum(own(ev, 'kind'), SCHEMA_ENUMS.eventKind, joinPath(ePath, 'kind'), errors, true);
      checkString(own(ev, 'label'), joinPath(ePath, 'label'), errors, { required: true, nonEmpty: true });
      const summary = own(ev, 'summary');
      if (summary !== undefined) checkString(summary, joinPath(ePath, 'summary'), errors);
      const timestamp = own(ev, 'timestamp');
      if (timestamp !== undefined) {
        if (checkTimestamp(timestamp, joinPath(ePath, 'timestamp'), errors, warnings)) {
          refEntry.timestampMs = parseTimestamp(timestamp as string | number).ms;
        }
      }
      const durationMs = own(ev, 'durationMs');
      if (durationMs !== undefined) checkNonNegativeNumber(durationMs, joinPath(ePath, 'durationMs'), errors);
      const segmentId = own(ev, 'segmentId');
      if (segmentId !== undefined && checkIdString(segmentId, joinPath(ePath, 'segmentId'), errors)) {
        refEntry.segmentId = segmentId;
      }
      const style = own(ev, 'style');
      if (style !== undefined) checkEnum(style, SCHEMA_ENUMS.eventStyle, joinPath(ePath, 'style'), errors);
      const display = own(ev, 'display');
      if (display !== undefined) checkEnum(display, SCHEMA_ENUMS.eventDisplay, joinPath(ePath, 'display'), errors);
      const status = own(ev, 'status');
      if (status !== undefined) checkEnum(status, SCHEMA_ENUMS.eventStatus, joinPath(ePath, 'status'), errors);

      const badges = own(ev, 'badges');
      if (badges !== undefined) {
        const bListPath = joinPath(ePath, 'badges');
        if (!Array.isArray(badges)) {
          pushError(errors, 'E_INVALID_TYPE', bListPath, `Expected array, received ${describeType(badges)}.`);
        } else {
          badges.forEach((badge, bIdx) => {
            const bPath = joinPath(bListPath, bIdx);
            if (!isPlainObject(badge)) {
              pushError(errors, 'E_INVALID_TYPE', bPath, `Expected object, received ${describeType(badge)}.`);
              return;
            }
            checkUnknownProps(badge, BADGE_PROPS, bPath, errors);
            checkString(own(badge, 'text'), joinPath(bPath, 'text'), errors, { required: true, nonEmpty: true });
            const bTone = own(badge, 'tone');
            if (bTone !== undefined) checkEnum(bTone, SCHEMA_ENUMS.tone, joinPath(bPath, 'tone'), errors);
            const bIcon = own(badge, 'icon');
            if (bIcon !== undefined) checkEnum(bIcon, SCHEMA_ENUMS.badgeIcon, joinPath(bPath, 'icon'), errors);
            const bTooltip = own(badge, 'tooltip');
            if (bTooltip !== undefined) checkString(bTooltip, joinPath(bPath, 'tooltip'), errors);
          });
        }
      }

      const thumbnails = own(ev, 'thumbnails');
      if (thumbnails !== undefined) {
        const tListPath = joinPath(ePath, 'thumbnails');
        if (!Array.isArray(thumbnails)) {
          pushError(errors, 'E_INVALID_TYPE', tListPath, `Expected array, received ${describeType(thumbnails)}.`);
        } else {
          thumbnails.forEach((img, iIdx) => validateImage(img, joinPath(tListPath, iIdx), errors));
        }
      }

      const timeline = own(ev, 'timeline');
      if (timeline !== undefined) {
        const tlPath = joinPath(ePath, 'timeline');
        if (!isPlainObject(timeline)) {
          pushError(errors, 'E_INVALID_TYPE', tlPath, `Expected object, received ${describeType(timeline)}.`);
        } else {
          checkUnknownProps(timeline, TIMELINE_PROPS, tlPath, errors);
          const include = own(timeline, 'include');
          if (include !== undefined) checkBoolean(include, joinPath(tlPath, 'include'), errors);
          const role = own(timeline, 'role');
          if (role !== undefined) checkEnum(role, SCHEMA_ENUMS.timelineRole, joinPath(tlPath, 'role'), errors);
          const speaker = own(timeline, 'speaker');
          if (speaker !== undefined) checkString(speaker, joinPath(tlPath, 'speaker'), errors);
          const body = own(timeline, 'body');
          if (body !== undefined) checkString(body, joinPath(tlPath, 'body'), errors);
        }
      }

      validateEventDetail(own(ev, 'detail'), joinPath(ePath, 'detail'), errors);
      eventRefs.push(refEntry);
    });
  }

  /* Issues */
  const issueIds = new Set<string>();
  const issueEventRefs: Array<{ path: string; eventId: string }> = [];

  const rawIssues = own(input, 'issues');
  if (rawIssues !== undefined) {
    if (!Array.isArray(rawIssues)) {
      pushError(
        errors,
        'E_INVALID_TYPE',
        '/issues',
        `Expected array, received ${describeType(rawIssues)}.`,
      );
    } else {
      rawIssues.forEach((issue, idx) => {
        const iPath = joinPath('/issues', idx);
        if (!isPlainObject(issue)) {
          pushError(errors, 'E_INVALID_TYPE', iPath, `Expected object, received ${describeType(issue)}.`);
          return;
        }
        checkUnknownProps(issue, ISSUE_PROPS, iPath, errors);
        const iid = own(issue, 'id');
        if (checkIdString(iid, joinPath(iPath, 'id'), errors, true)) {
          if (issueIds.has(iid)) {
            pushError(
              errors,
              'E_DUPLICATE_ID',
              joinPath(iPath, 'id'),
              `Duplicate issue id "${iid}".`,
              'Every issue entry must have a unique "id".',
            );
          } else {
            issueIds.add(iid);
          }
        }
        checkEnum(own(issue, 'kind'), SCHEMA_ENUMS.issueKind, joinPath(iPath, 'kind'), errors, true);
        checkString(own(issue, 'source'), joinPath(iPath, 'source'), errors, { required: true, nonEmpty: true });
        const actor = own(issue, 'actor');
        if (actor !== undefined) checkString(actor, joinPath(iPath, 'actor'), errors);
        checkString(own(issue, 'message'), joinPath(iPath, 'message'), errors, { required: true, nonEmpty: true });
        const eventId = own(issue, 'eventId');
        if (eventId !== undefined && checkIdString(eventId, joinPath(iPath, 'eventId'), errors)) {
          issueEventRefs.push({ path: joinPath(iPath, 'eventId'), eventId });
        }
        const timestamp = own(issue, 'timestamp');
        if (timestamp !== undefined) checkTimestamp(timestamp, joinPath(iPath, 'timestamp'), errors, warnings);
        const durationMs = own(issue, 'durationMs');
        if (durationMs !== undefined) checkNonNegativeNumber(durationMs, joinPath(iPath, 'durationMs'), errors);
        const detail = own(issue, 'detail');
        if (detail !== undefined) checkString(detail, joinPath(iPath, 'detail'), errors);
      });
    }
  }

  /* Cross-reference validation */
  const knownParticipantsHint =
    participantIds.size > 0
      ? `Declared participant IDs: ${[...participantIds].join(', ')}.`
      : 'Declare the participant in the "participants" array first.';
  const knownSegmentsHint =
    segmentIds.size > 0
      ? `Declared segment IDs: ${[...segmentIds].join(', ')}.`
      : 'Declare the segment in the "segments" array first.';
  const knownEventsHint =
    eventIds.size > 0
      ? `Declared event IDs: ${[...eventIds].slice(0, 12).join(', ')}${eventIds.size > 12 ? ', ...' : ''}.`
      : 'Declare the event in the "events" array first.';

  for (const ref of eventRefs) {
    if (ref.from !== undefined && !participantIds.has(ref.from)) {
      pushError(
        errors,
        'E_REF_NOT_FOUND',
        joinPath(ref.path, 'from'),
        `Participant "${ref.from}" is not declared.`,
        knownParticipantsHint,
      );
    }
    if (ref.to !== undefined && !participantIds.has(ref.to)) {
      pushError(
        errors,
        'E_REF_NOT_FOUND',
        joinPath(ref.path, 'to'),
        `Participant "${ref.to}" is not declared.`,
        knownParticipantsHint,
      );
    }
    if (ref.segmentId !== undefined && !segmentIds.has(ref.segmentId)) {
      pushError(
        errors,
        'E_REF_NOT_FOUND',
        joinPath(ref.path, 'segmentId'),
        `Segment "${ref.segmentId}" is not declared.`,
        knownSegmentsHint,
      );
    }
  }

  for (const seg of segmentRefs) {
    if (seg.owner !== undefined && !participantIds.has(seg.owner)) {
      pushError(
        errors,
        'E_REF_NOT_FOUND',
        joinPath(seg.path, 'owner'),
        `Segment owner participant "${seg.owner}" is not declared.`,
        knownParticipantsHint,
      );
    }
    if (seg.eventIds) {
      for (const item of seg.eventIds) {
        if (!eventIds.has(item.id)) {
          pushError(
            errors,
            'E_REF_NOT_FOUND',
            item.path,
            `Referenced event "${item.id}" is not declared.`,
            knownEventsHint,
          );
        }
      }
    }
    if (seg.fromEventId !== undefined && !eventIds.has(seg.fromEventId)) {
      pushError(
        errors,
        'E_REF_NOT_FOUND',
        joinPath(seg.path, 'fromEventId'),
        `Referenced event "${seg.fromEventId}" is not declared.`,
        knownEventsHint,
      );
    }
    if (seg.toEventId !== undefined && !eventIds.has(seg.toEventId)) {
      pushError(
        errors,
        'E_REF_NOT_FOUND',
        joinPath(seg.path, 'toEventId'),
        `Referenced event "${seg.toEventId}" is not declared.`,
        knownEventsHint,
      );
    }
  }

  for (const ref of issueEventRefs) {
    if (!eventIds.has(ref.eventId)) {
      pushError(
        errors,
        'E_REF_NOT_FOUND',
        ref.path,
        `Referenced event "${ref.eventId}" is not declared.`,
        knownEventsHint,
      );
    }
  }

  /* Post-order segment membership, contiguity, and partial-overlap validation */
  if (segmentRefs.length > 0 && eventRefs.length > 0) {
    const orderedEvents = orderByAnchoredTimestamp(eventRefs, (e) => e.timestampMs);
    const orderedIndexById = new Map<string, number>();
    const orderedIdByIndex = new Map<number, string>();
    orderedEvents.forEach((ev, idx) => {
      if (ev.id !== undefined && !orderedIndexById.has(ev.id)) {
        orderedIndexById.set(ev.id, idx);
        orderedIdByIndex.set(idx, ev.id);
      }
    });

    const resolvedRanges: Array<{ id: string; path: string; start: number; end: number }> = [];

    for (const seg of segmentRefs) {
      const hasMissingExplicitRef =
        (seg.eventIds !== undefined && seg.eventIds.some((e) => !orderedIndexById.has(e.id))) ||
        (seg.fromEventId !== undefined && !orderedIndexById.has(seg.fromEventId)) ||
        (seg.toEventId !== undefined && !orderedIndexById.has(seg.toEventId));

      if (hasMissingExplicitRef) {
        continue;
      }

      const memberIndices = new Set<number>();
      if (seg.eventIds) {
        for (const item of seg.eventIds) {
          const idx = orderedIndexById.get(item.id);
          if (idx !== undefined) memberIndices.add(idx);
        }
      }
      if (seg.fromEventId !== undefined || seg.toEventId !== undefined) {
        const fromIdx = seg.fromEventId !== undefined ? orderedIndexById.get(seg.fromEventId) : undefined;
        const toIdx = seg.toEventId !== undefined ? orderedIndexById.get(seg.toEventId) : undefined;
        if (fromIdx !== undefined && toIdx !== undefined) {
          const lo = Math.min(fromIdx, toIdx);
          const hi = Math.max(fromIdx, toIdx);
          for (let i = lo; i <= hi; i += 1) memberIndices.add(i);
        } else if (fromIdx !== undefined) {
          memberIndices.add(fromIdx);
        } else if (toIdx !== undefined) {
          memberIndices.add(toIdx);
        }
      }
      if (seg.id !== undefined) {
        orderedEvents.forEach((ev, idx) => {
          if (ev.segmentId === seg.id) memberIndices.add(idx);
        });
      }

      if (memberIndices.size === 0) {
        pushError(
          errors,
          'E_INVALID_FORMAT',
          seg.path,
          `Segment "${seg.id ?? seg.path}" has no member events.`,
          'Specify eventIds, fromEventId/toEventId, or assign events via event.segmentId.',
        );
        continue;
      }

      let minIdx = Number.POSITIVE_INFINITY;
      let maxIdx = Number.NEGATIVE_INFINITY;
      for (const idx of memberIndices) {
        if (idx < minIdx) minIdx = idx;
        if (idx > maxIdx) maxIdx = idx;
      }

      if (maxIdx - minIdx + 1 !== memberIndices.size) {
        let firstGapId = '';
        for (let i = minIdx; i <= maxIdx; i += 1) {
          if (!memberIndices.has(i)) {
            firstGapId = orderedIdByIndex.get(i) ?? `#${i}`;
            break;
          }
        }
        pushError(
          errors,
          'E_INVALID_FORMAT',
          seg.path,
          `Segment "${seg.id ?? seg.path}" spans non-contiguous events (gap at event "${firstGapId}").`,
          'Ensure segment member events form a contiguous range after chronological ordering, or split into separate segments.',
        );
        continue;
      }

      if (seg.id !== undefined) {
        resolvedRanges.push({ id: seg.id, path: seg.path, start: minIdx, end: maxIdx });
      }
    }

    for (let i = 0; i < resolvedRanges.length; i += 1) {
      for (let j = i + 1; j < resolvedRanges.length; j += 1) {
        const a = resolvedRanges[i];
        const b = resolvedRanges[j];
        const crossing =
          (a.start < b.start && a.end >= b.start && a.end < b.end) ||
          (b.start < a.start && b.end >= a.start && b.end < a.end);
        if (crossing) {
          pushWarning(
            warnings,
            'W_SEGMENT_OVERLAP',
            b.path,
            `Segment "${b.id}" partially overlaps segment "${a.id}" (crossing boundaries).`,
            'Segments may be disjoint or strictly nested; avoid partial boundary overlap for clear visual framing.',
          );
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Parses a JSON string (stripping any leading UTF-8 BOM) and validates it against
 * the Insightify Sequence 1.0 specification.
 */
export function validateJson(jsonText: string): JsonValidationResult {
  const cleanText = jsonText.replace(/^\uFEFF/, '');
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanText);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      valid: false,
      errors: [
        {
          code: 'E_INVALID_JSON',
          path: '/',
          message: `Invalid JSON syntax: ${detail}`,
          hint: 'Verify commas, quotes, and brackets in the input JSON.',
        },
      ],
      warnings: [],
    };
  }
  const result = validate(parsed);
  return result.valid ? { ...result, data: parsed as InsightSpec } : result;
}

/**
 * Formats validation issues into a concise, human-readable multi-line diagnostic string.
 */
export function formatValidationErrors(errors: ValidationIssue[]): string {
  return errors
    .map((err) => {
      const base = `[${err.code}] ${err.path}: ${err.message}`;
      return err.hint ? `${base}\n  hint: ${err.hint}` : base;
    })
    .join('\n');
}
