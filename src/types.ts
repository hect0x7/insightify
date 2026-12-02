/**
 * Core domain-agnostic types for Insightify's Sequence Insight IR,
 * schema validation diagnostics, normalized render model, and compiler options.
 */

export type SchemaVersion = '1.0';
export type DiagramType = 'sequence';
export type Locale = 'en' | 'zh';
export type ThemeMode = 'light' | 'dark' | 'auto';
export type SkinMode = 'clean' | 'studio';
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'error';
export type TimestampValue = string | number;
export type JsonPrimitive = string | number | boolean | null;

export type HeaderLinkIcon = 'external' | 'logs' | 'trace' | 'repo' | 'docs' | 'alert' | 'link';
export type EventKind = 'message' | 'call' | 'lifecycle' | 'termination';
export type EventStyle = 'default' | 'emphasis' | 'tool' | 'dashed';
export type EventDisplay = 'card' | 'inline' | 'dot';
export type EventStatus = 'ok' | 'error' | 'warning' | 'pending' | 'muted';
export type BadgeIcon = 'clock' | 'alert' | 'retry' | 'check' | 'info';
export type TimelineRole = 'left' | 'right' | 'system';
export type StepKind = 'condition' | 'branch' | 'action' | 'switch' | 'note' | 'resource';
export type IssueKind = 'error' | 'warning' | 'termination' | 'inefficiency';

/* -------------------------------------------------------------------------- */
/* Raw Input Specification (matches schemas/sequence.schema.json)             */
/* -------------------------------------------------------------------------- */

export interface InsightMeta {
  title: string;
  subtitle?: string;
  locale?: Locale;
  theme?: ThemeMode;
  generatedAt?: TimestampValue;
  source?: string;
  tags?: string[];
}

export interface InsightIdentity {
  label: string;
  value: string;
  href?: string;
  copyable?: boolean;
  relatedHref?: string;
  relatedLabel?: string;
}

export interface InsightHeaderLink {
  label: string;
  href: string;
  icon?: HeaderLinkIcon;
}

export interface InsightVerdict {
  label: string;
  category?: string;
  status?: string;
  tone?: Tone;
  summary?: string;
  code?: string;
}

export interface InsightHeader {
  identities?: InsightIdentity[];
  links?: InsightHeaderLink[];
  verdict?: InsightVerdict;
}

export interface InsightMetric {
  label: string;
  value: string | number;
  unit?: string;
  tooltip?: string;
  tone?: Tone;
}

export interface InsightParticipant {
  id: string;
  label: string;
  sublabel?: string;
  color?: string;
  status?: string;
  description?: string;
}

export interface InsightSegmentLink {
  label: string;
  href: string;
  title?: string;
}

export interface InsightSegment {
  id: string;
  label: string;
  owner?: string;
  eventIds?: string[];
  fromEventId?: string;
  toEventId?: string;
  links?: InsightSegmentLink[];
  tone?: Tone;
}

export interface InsightBadge {
  text: string;
  tone?: Tone;
  icon?: BadgeIcon;
  tooltip?: string;
}

export interface InsightImage {
  url: string;
  alt?: string;
  href?: string;
}

export interface InsightTimelineConfig {
  include?: boolean;
  role?: TimelineRole;
  speaker?: string;
  body?: string;
}

export interface InsightDetailQuote {
  label?: string;
  text: string;
}

export interface InsightDetailTermination {
  title: string;
  reason: string;
  rawCode?: string;
}

export interface InsightDetailField {
  label: string;
  value: string;
  wide?: boolean;
}

export interface InsightDetailStepItem {
  label: string;
  value: string;
}

export interface InsightDetailStep {
  kind: StepKind;
  badge?: string;
  label?: string;
  text: string;
  meta?: string;
  items?: InsightDetailStepItem[];
}

export interface InsightIoHighlight {
  path: string;
  value?: JsonPrimitive;
  reason?: boolean;
  message?: string;
}

export interface InsightDetailIo {
  inputLabel?: string;
  outputLabel?: string;
  input?: unknown;
  output?: unknown;
  highlights?: InsightIoHighlight[];
}

export interface InsightDetailCallout {
  title: string;
  status?: string;
  body: string;
  tone?: Tone;
}

export interface InsightDetailRaw {
  label?: string;
  content: unknown;
}

export interface InsightDetailLink {
  label: string;
  href: string;
}

export interface InsightEventDetail {
  kicker?: string;
  heading?: string;
  statusLabel?: string;
  description?: string;
  quote?: InsightDetailQuote;
  termination?: InsightDetailTermination;
  fields?: InsightDetailField[];
  markdown?: string;
  steps?: InsightDetailStep[];
  io?: InsightDetailIo;
  images?: InsightImage[];
  callout?: InsightDetailCallout;
  raw?: InsightDetailRaw;
  links?: InsightDetailLink[];
}

export interface InsightEvent {
  id: string;
  from: string;
  to: string;
  kind: EventKind;
  label: string;
  summary?: string;
  timestamp?: TimestampValue;
  durationMs?: number;
  segmentId?: string;
  style?: EventStyle;
  display?: EventDisplay;
  status?: EventStatus;
  badges?: InsightBadge[];
  thumbnails?: InsightImage[];
  timeline?: InsightTimelineConfig;
  detail?: InsightEventDetail;
}

export interface InsightIssue {
  id: string;
  kind: IssueKind;
  source: string;
  actor?: string;
  message: string;
  eventId?: string;
  timestamp?: TimestampValue;
  durationMs?: number;
  detail?: string;
}

export interface InsightSpec {
  $schema?: string;
  schemaVersion: SchemaVersion;
  diagramType: DiagramType;
  meta: InsightMeta;
  header?: InsightHeader;
  metrics?: InsightMetric[];
  participants: InsightParticipant[];
  segments?: InsightSegment[];
  events: InsightEvent[];
  issues?: InsightIssue[];
}

/* -------------------------------------------------------------------------- */
/* Validation Types                                                           */
/* -------------------------------------------------------------------------- */

export type ValidationErrorCode =
  | 'E_INVALID_JSON'
  | 'E_REQUIRED'
  | 'E_UNKNOWN_PROP'
  | 'E_INVALID_TYPE'
  | 'E_INVALID_ENUM'
  | 'E_INVALID_FORMAT'
  | 'E_REF_NOT_FOUND'
  | 'E_DUPLICATE_ID'
  | 'E_URL_PROTOCOL';

export type ValidationWarningCode =
  | 'W_EPOCH_SECONDS'
  | 'W_SEGMENT_OVERLAP';

export interface ValidationIssue {
  code: ValidationErrorCode;
  path: string;
  message: string;
  hint?: string;
}

export interface ValidationWarning {
  code: ValidationWarningCode;
  path: string;
  message: string;
  hint?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings?: ValidationWarning[];
}

export interface JsonValidationResult extends ValidationResult {
  data?: InsightSpec;
}

/* -------------------------------------------------------------------------- */
/* Normalized Render Model                                                    */
/* -------------------------------------------------------------------------- */

export interface NormalizedMeta {
  title: string;
  subtitle?: string;
  locale: Locale;
  theme: ThemeMode;
  generatedAtMs?: number;
  generatedAtIso?: string;
  generatedAtLabel?: string;
  source?: string;
  tags: string[];
}

export interface NormalizedIdentity {
  label: string;
  value: string;
  href?: string;
  copyable: boolean;
  relatedHref?: string;
  relatedLabel?: string;
}

export interface NormalizedHeaderLink {
  label: string;
  href: string;
  icon: HeaderLinkIcon;
}

export interface NormalizedVerdict {
  label: string;
  category?: string;
  status?: string;
  tone: Tone;
  summary?: string;
  code?: string;
}

export interface NormalizedHeader {
  identities: NormalizedIdentity[];
  links: NormalizedHeaderLink[];
  verdict?: NormalizedVerdict;
}

export interface NormalizedMetric {
  label: string;
  value: string | number;
  unit?: string;
  tooltip?: string;
  tone: Tone;
  /** Present on auto-derived metrics so live bilingual toggles can translate labels. */
  labelKey?: string;
  /** Present on auto-derived metrics so live bilingual toggles can translate units. */
  unitKey?: string;
  /** Present on auto-derived duration metrics so live bilingual toggles can re-format values. */
  durationMs?: number;
  autoDerived: boolean;
}

export interface ParticipantStats {
  totalEvents: number;
  sentCount: number;
  receivedCount: number;
  selfCount: number;
  errorCount: number;
  warningCount: number;
  avgDurationMs: number | null;
}

export interface NormalizedParticipant {
  index: number;
  id: string;
  label: string;
  sublabel?: string;
  color: string;
  status: string;
  customStatus?: string;
  description?: string;
  stats: ParticipantStats;
}

export interface NormalizedSegmentLink {
  label: string;
  href: string;
  title?: string;
}

export interface NormalizedSegment {
  id: string;
  label: string;
  owner?: string;
  ownerLabel?: string;
  color: string;
  tone?: Tone;
  startIndex: number;
  endIndex: number;
  eventIds: string[];
  links: NormalizedSegmentLink[];
}

export interface NormalizedBadge {
  text: string;
  tone: Tone;
  icon?: BadgeIcon;
  tooltip?: string;
}

export interface NormalizedImage {
  url: string;
  alt: string;
  href: string;
}

export interface NormalizedIoHighlight {
  path: string;
  hasValue: boolean;
  value?: JsonPrimitive;
  reason: boolean;
  message?: string;
  autoDetected: boolean;
}

export interface NormalizedDetailIo {
  inputLabel?: string;
  outputLabel?: string;
  inputText?: string;
  outputText?: string;
  hasInput: boolean;
  hasOutput: boolean;
  highlights: NormalizedIoHighlight[];
  autoDetectedFailure: boolean;
  autoErrorMessage?: string;
}

export interface NormalizedDetailCallout {
  title: string;
  status?: string;
  body: string;
  tone: Tone;
}

export interface NormalizedDetailRaw {
  label?: string;
  text: string;
}

export interface NormalizedEventDetail {
  kicker?: string;
  heading: string;
  statusLabel?: string;
  description?: string;
  quote?: InsightDetailQuote;
  termination?: InsightDetailTermination;
  fields: InsightDetailField[];
  markdown?: string;
  steps: InsightDetailStep[];
  io?: NormalizedDetailIo;
  images: NormalizedImage[];
  callout?: NormalizedDetailCallout;
  raw?: NormalizedDetailRaw;
  links: InsightDetailLink[];
}

export interface NormalizedEvent {
  index: number;
  id: string;
  from: string;
  to: string;
  fromIndex: number;
  toIndex: number;
  fromLabel: string;
  toLabel: string;
  isSelf: boolean;
  kind: EventKind;
  style: EventStyle;
  display: EventDisplay;
  status: EventStatus;
  color: string;
  label: string;
  summary?: string;
  timestampMs?: number;
  timestampIso?: string;
  timeLabel: string;
  durationMs?: number;
  durationLabel?: string;
  segmentId?: string;
  badges: NormalizedBadge[];
  thumbnails: NormalizedImage[];
  detail: NormalizedEventDetail;
  searchText: string;
}

export interface NormalizedIssueOccurrence {
  id: string;
  eventId?: string;
  eventIndex?: number;
  actor: string;
  timestampMs?: number;
  timeLabel: string;
  durationMs?: number;
  durationLabel?: string;
}

export interface NormalizedIssueGroup {
  key: string;
  kind: IssueKind;
  source: string;
  actor: string;
  message: string;
  detail?: string;
  count: number;
  occurrences: NormalizedIssueOccurrence[];
}

export interface NormalizedIssues {
  total: number;
  groupCount: number;
  byKind: Record<IssueKind, number>;
  groups: NormalizedIssueGroup[];
}

export interface NormalizedTimelineEntry {
  eventId: string;
  eventIndex: number;
  role: TimelineRole;
  speaker: string;
  target?: string;
  color: string;
  body: string;
  kind: EventKind;
  status: EventStatus;
  timestampMs?: number;
  timeLabel: string;
  durationMs?: number;
  durationLabel?: string;
  images: NormalizedImage[];
}

export interface NormalizedStats {
  participantCount: number;
  eventCount: number;
  callCount: number;
  messageCount: number;
  lifecycleCount: number;
  terminationCount: number;
  errorCount: number;
  warningCount: number;
  issueCount: number;
  totalDurationMs: number | null;
  avgCallDurationMs: number | null;
  maxDurationMs: number | null;
}

export interface NormalizedDiagram {
  schemaVersion: SchemaVersion;
  diagramType: DiagramType;
  meta: NormalizedMeta;
  header: NormalizedHeader;
  metrics: NormalizedMetric[];
  participants: NormalizedParticipant[];
  segments: NormalizedSegment[];
  events: NormalizedEvent[];
  issues: NormalizedIssues;
  timeline: NormalizedTimelineEntry[];
  stats: NormalizedStats;
}

/* -------------------------------------------------------------------------- */
/* Renderer & Compiler Options                                                */
/* -------------------------------------------------------------------------- */

export interface NormalizeOptions {
  /** Override UI language used for derived labels and durations (`meta.locale` fallback). */
  locale?: Locale;
  /** Override initial color theme (`meta.theme` fallback). */
  theme?: ThemeMode;
}

export interface RenderOptions {
  /** Omit outer standalone header/chrome for clean iframe or app embedding. */
  embedded?: boolean;
  /**
   * Explicit trusted parent origin (e.g. "https://app.example.com") for the
   * postMessage bridge. The bridge is only enabled when both `embedded` and
   * `parentOrigin` are set.
   */
  parentOrigin?: string;
  /** Override initial color theme (`meta.theme` fallback). */
  theme?: ThemeMode;
  /** Override initial visual skin ('clean' or 'studio'). Default 'clean'. */
  skin?: SkinMode;
  /** Override initial UI language (`meta.locale` fallback). */
  locale?: Locale;
  /** Enable interactive controls (zoom, search, modals, focus). Default true. */
  interactive?: boolean;
  /** Override HTML document `<title>` when standalone. */
  title?: string;
}

export interface CompileResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings?: ValidationWarning[];
  diagram?: NormalizedDiagram;
  html?: string;
}
