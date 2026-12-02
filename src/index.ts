export type {
  BadgeIcon,
  CompileResult,
  DiagramType,
  EventDisplay,
  EventKind,
  EventStatus,
  EventStyle,
  HeaderLinkIcon,
  InsightBadge,
  InsightDetailCallout,
  InsightDetailField,
  InsightDetailIo,
  InsightDetailLink,
  InsightDetailQuote,
  InsightDetailRaw,
  InsightDetailStep,
  InsightDetailStepItem,
  InsightDetailTermination,
  InsightEvent,
  InsightEventDetail,
  InsightHeader,
  InsightHeaderLink,
  InsightIdentity,
  InsightImage,
  InsightIoHighlight,
  InsightIssue,
  InsightMeta,
  InsightMetric,
  InsightParticipant,
  InsightSegment,
  InsightSegmentLink,
  InsightSpec,
  InsightTimelineConfig,
  InsightVerdict,
  IssueKind,
  JsonPrimitive,
  JsonValidationResult,
  Locale,
  NormalizedBadge,
  NormalizedDetailCallout,
  NormalizedDetailIo,
  NormalizedDetailRaw,
  NormalizedDiagram,
  NormalizedEvent,
  NormalizedEventDetail,
  NormalizedHeader,
  NormalizedHeaderLink,
  NormalizedIdentity,
  NormalizedImage,
  NormalizedIoHighlight,
  NormalizedIssueGroup,
  NormalizedIssueOccurrence,
  NormalizedIssues,
  NormalizedMeta,
  NormalizedMetric,
  NormalizedParticipant,
  NormalizedSegment,
  NormalizedSegmentLink,
  NormalizedStats,
  NormalizedTimelineEntry,
  NormalizedVerdict,
  NormalizeOptions,
  ParticipantStats,
  RenderOptions,
  SchemaVersion,
  SkinMode,
  StepKind,
  ThemeMode,
  TimelineRole,
  TimestampValue,
  Tone,
  ValidationErrorCode,
  ValidationIssue,
  ValidationResult,
  ValidationWarning,
  ValidationWarningCode,
} from './types.js';

export type { I18nMessages } from './i18n/messages.js';
export {
  MESSAGES,
  eventKindMessageKey,
  eventStatusMessageKey,
  formatDurationText,
  formatIssuesSummaryText,
  formatParticipantStatusText,
  formatTimelineEntriesCount,
  getMessages,
  issueKindCountMessageKey,
  issueKindMessageKey,
  stepKindMessageKey,
} from './i18n/messages.js';

export {
  MAX_EPOCH_MS,
  MAX_EVENTS,
  SCHEMA_ENUMS,
} from './schema/primitives.js';

export {
  formatValidationErrors,
  isSafeHttpUrl,
  isValidHexColor,
  sanitizeUrl,
  validate,
  validateJson,
} from './schema/validate.js';

export { formatDuration, normalize, parseTimestamp } from './normalize/normalize.js';
export { renderHtml } from './renderer/renderHtml.js';

import { normalize } from './normalize/normalize.js';
import { renderHtml } from './renderer/renderHtml.js';
import { validate, validateJson } from './schema/validate.js';
import type { CompileResult, InsightSpec, RenderOptions, ValidationWarning } from './types.js';

/**
 * Validates, normalizes, and compiles an Insightify spec object or raw JSON text
 * into a self-contained interactive HTML document.
 */
export function compile(input: unknown, options: RenderOptions = {}): CompileResult {
  let spec: InsightSpec;
  let warnings: ValidationWarning[] | undefined;

  if (typeof input === 'string') {
    const parsed = validateJson(input);
    warnings = parsed.warnings;
    if (!parsed.valid || !parsed.data) {
      return {
        valid: false,
        errors: parsed.errors,
        ...(warnings && warnings.length > 0 ? { warnings } : {}),
      };
    }
    spec = parsed.data;
  } else {
    const result = validate(input);
    warnings = result.warnings;
    if (!result.valid) {
      return {
        valid: false,
        errors: result.errors,
        ...(warnings && warnings.length > 0 ? { warnings } : {}),
      };
    }
    spec = input as InsightSpec;
  }

  const diagram = normalize(spec, {
    locale: options.locale,
    theme: options.theme,
  });
  const html = renderHtml(diagram, options);
  return {
    valid: true,
    errors: [],
    ...(warnings && warnings.length > 0 ? { warnings } : {}),
    diagram,
    html,
  };
}
