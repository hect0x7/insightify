import type {
  EventKind,
  EventStatus,
  IssueKind,
  Locale,
  NormalizedIssues,
  ParticipantStats,
  StepKind,
} from '../types.js';

export interface I18nMessages {
  /* Language, Theme & Settings */
  langToggle: string;
  langToggleTitle: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  themeToggleTitle: string;
  settingsButton: string;
  settingsButtonTitle: string;
  settingsDialogTitle: string;
  settingsStyleLabel: string;
  settingsThemeLabel: string;
  settingsLangLabel: string;
  skinClean: string;
  skinStudio: string;
  langOptionEn: string;
  langOptionZh: string;

  /* Standalone Header & Actions */
  timelineButton: string;
  timelineButtonTitle: string;
  contextButton: string;
  contextButtonTitle: string;
  contextDialogTitle: string;
  contextMetadataHeading: string;
  contextIdentitiesHeading: string;
  contextLinksHeading: string;
  contextTagsHeading: string;
  downloadHtml: string;
  downloadHtmlTitle: string;
  copyValue: string;
  copied: string;
  copyFailed: string;
  relatedLink: string;
  sourceLabel: string;
  generatedAtLabel: string;

  /* Overview KPI & Verdict */
  overviewAria: string;
  verdictDefaultLabel: string;
  verdictHelpTitle: string;
  verdictCategoryLabel: string;
  verdictStatusLabel: string;
  verdictCodeLabel: string;
  metricParticipants: string;
  metricEvents: string;
  metricCalls: string;
  metricMessages: string;
  metricTotalDuration: string;
  metricAvgCallDuration: string;
  metricIssues: string;
  unitCount: string;
  unitMs: string;
  unitSec: string;
  unitMin: string;
  unitHour: string;
  unitDay: string;

  /* Issues & Diagnostics */
  issuesLabel: string;
  issuesDialogTitle: string;
  issuesEmpty: string;
  issuesOpenTitle: string;
  close: string;
  issueKindError: string;
  issueKindWarning: string;
  issueKindTermination: string;
  issueKindInefficiency: string;
  issueKindErrorOne: string;
  issueKindErrorOther: string;
  issueKindWarningOne: string;
  issueKindWarningOther: string;
  issueKindTerminationOne: string;
  issueKindTerminationOther: string;
  issueKindInefficiencyOne: string;
  issueKindInefficiencyOther: string;
  issueCountSuffix: string;
  issuesGroupsOne: string;
  issuesGroupsOther: string;
  locateNode: string;
  locateNodeTitle: string;
  durationPrefix: string;

  /* Canvas Toolbar, Search & Zoom */
  searchPlaceholder: string;
  searchAria: string;
  searchClear: string;
  searchPrev: string;
  searchNext: string;
  searchNoMatches: string;
  zoomControlsAria: string;
  zoomIn: string;
  zoomOut: string;
  zoomReset: string;
  zoomFit: string;
  zoomFitTitle: string;
  shortcutsHint: string;
  shortcutsButtonTitle: string;
  shortcutsDialogTitle: string;
  shortcutZoom: string;
  shortcutZoomKey: string;
  shortcutPan: string;
  shortcutPanKey: string;
  shortcutSearch: string;
  shortcutReset: string;
  shortcutZoomKeys: string;
  shortcutClose: string;

  /* Participants & Focus */
  focusParticipantHint: string;
  clearFocus: string;
  focusingLabel: string;
  focusingPrefix: string;
  participantEventsUnit: string;
  participantErrorsUnit: string;
  participantWarningsUnit: string;
  participantEventsOne: string;
  participantEventsOther: string;
  participantErrorsOne: string;
  participantErrorsOther: string;
  participantWarningsOne: string;
  participantWarningsOther: string;
  noEvents: string;

  /* Inline Cards */
  expandText: string;
  collapseText: string;
  inspectDetail: string;
  inspectDetailTitle: string;

  /* Event Detail Dialog */
  detailClose: string;
  detailDescriptionLabel: string;
  detailExpandDescription: string;
  detailCollapseDescription: string;
  detailQuoteDefaultLabel: string;
  detailStatusCode: string;
  detailInputLabel: string;
  detailOutputLabel: string;
  detailNoInput: string;
  detailNoOutput: string;
  detailCopy: string;
  detailCopyInput: string;
  detailCopyOutput: string;
  detailErrorFieldTitle: string;
  detailErrorReasonTitle: string;
  detailStepsHeading: string;
  detailStepCondition: string;
  detailStepBranch: string;
  detailStepAction: string;
  detailStepSwitch: string;
  detailStepNote: string;
  detailStepResource: string;
  detailImagesOpenOriginal: string;
  detailImageLoadError: string;
  detailRawDefaultLabel: string;
  detailSelfCall: string;
  detailDurationLabel: string;
  detailTimestampLabel: string;
  detailIdPrefix: string;
  attachmentAltPrefix: string;
  imageAltPrefix: string;

  /* Timeline / Transcript Modal */
  timelineDialogTitle: string;
  timelineSubtitle: string;
  timelineEmpty: string;
  timelineLocate: string;
  timelineEntriesSuffix: string;
  timelineEntriesOne: string;
  timelineEntriesOther: string;

  /* Event Kinds & Statuses */
  kindMessage: string;
  kindCall: string;
  kindLifecycle: string;
  kindTermination: string;
  statusOk: string;
  statusError: string;
  statusWarning: string;
  statusPending: string;
  statusMuted: string;

  /* Notifications & Footer */
  toastCopied: string;
  toastDownloaded: string;
  poweredBy: string;
}

export const MESSAGES: Record<Locale, I18nMessages> = {
  en: {
    langToggle: '中文',
    langToggleTitle: 'Switch interface language to Chinese',
    themeAuto: 'Auto',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeToggleTitle: 'Cycle color theme (Auto / Dark / Light)',
    settingsButton: 'Settings',
    settingsButtonTitle: 'Appearance & language settings',
    settingsDialogTitle: 'Settings',
    settingsStyleLabel: 'Style',
    settingsThemeLabel: 'Theme',
    settingsLangLabel: 'Language',
    skinClean: 'Clean',
    skinStudio: 'Studio',
    langOptionEn: 'English',
    langOptionZh: '简体中文',

    timelineButton: 'Timeline',
    timelineButtonTitle: 'Open chronological event transcript',
    contextButton: 'Details',
    contextButtonTitle: 'Inspect metadata, identifiers, tags, and external links',
    contextDialogTitle: 'Context & Details',
    contextMetadataHeading: 'Metadata',
    contextIdentitiesHeading: 'Identifiers',
    contextLinksHeading: 'External Links',
    contextTagsHeading: 'Tags',
    downloadHtml: 'Download HTML',
    downloadHtmlTitle: 'Download self-contained interactive HTML',
    copyValue: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    relatedLink: 'Related',
    sourceLabel: 'Source',
    generatedAtLabel: 'Generated',

    overviewAria: 'Diagram overview',
    verdictDefaultLabel: 'Verdict',
    verdictHelpTitle: 'Inspect verdict details',
    verdictCategoryLabel: 'Category',
    verdictStatusLabel: 'Status',
    verdictCodeLabel: 'Code',
    metricParticipants: 'Participants',
    metricEvents: 'Events',
    metricCalls: 'Calls',
    metricMessages: 'Messages',
    metricTotalDuration: 'Total Duration',
    metricAvgCallDuration: 'Avg Call Latency',
    metricIssues: 'Issues',
    unitCount: '',
    unitMs: 'ms',
    unitSec: 's',
    unitMin: 'm',
    unitHour: 'h',
    unitDay: 'd',

    issuesLabel: 'Diagnostics',
    issuesDialogTitle: 'Diagnostics & Issues',
    issuesEmpty: 'No issues detected in this sequence.',
    issuesOpenTitle: 'Inspect grouped errors, warnings, and terminations',
    close: 'Close',
    issueKindError: 'Error',
    issueKindWarning: 'Warning',
    issueKindTermination: 'Termination',
    issueKindInefficiency: 'Inefficiency',
    issueKindErrorOne: 'Error',
    issueKindErrorOther: 'Errors',
    issueKindWarningOne: 'Warning',
    issueKindWarningOther: 'Warnings',
    issueKindTerminationOne: 'Termination',
    issueKindTerminationOther: 'Terminations',
    issueKindInefficiencyOne: 'Inefficiency',
    issueKindInefficiencyOther: 'Inefficiencies',
    issueCountSuffix: '×',
    issuesGroupsOne: 'group',
    issuesGroupsOther: 'groups',
    locateNode: 'Locate ↓',
    locateNodeTitle: 'Focus and scroll to this event in the diagram',
    durationPrefix: 'took',

    searchPlaceholder: 'Filter or search events…',
    searchAria: 'Search events in sequence diagram',
    searchClear: 'Clear search',
    searchPrev: 'Previous match',
    searchNext: 'Next match',
    searchNoMatches: '0 matches',
    zoomControlsAria: 'Zoom',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomReset: 'Reset zoom to 100%',
    zoomFit: 'Fit',
    zoomFitTitle: 'Fit diagram to viewport (0)',
    shortcutsHint: 'Ctrl+Wheel zoom · Drag to pan · / Search · 0 Reset · Esc Close',
    shortcutsButtonTitle: 'Keyboard shortcuts',
    shortcutsDialogTitle: 'Keyboard Shortcuts',
    shortcutZoom: 'Zoom canvas',
    shortcutZoomKey: 'Ctrl+Wheel',
    shortcutPan: 'Pan canvas',
    shortcutPanKey: 'Drag',
    shortcutSearch: 'Search events',
    shortcutReset: 'Reset zoom',
    shortcutZoomKeys: 'Zoom in / out',
    shortcutClose: 'Close / clear',

    focusParticipantHint: 'Click to focus this lane and dim unrelated events',
    clearFocus: 'Clear focus',
    focusingLabel: 'Focused',
    focusingPrefix: 'Focused: ',
    participantEventsUnit: 'events',
    participantErrorsUnit: 'error',
    participantWarningsUnit: 'warning',
    participantEventsOne: 'event',
    participantEventsOther: 'events',
    participantErrorsOne: 'error',
    participantErrorsOther: 'errors',
    participantWarningsOne: 'warning',
    participantWarningsOther: 'warnings',
    noEvents: 'No events',

    expandText: 'Expand',
    collapseText: 'Collapse',
    inspectDetail: 'Details',
    inspectDetailTitle: 'Inspect event details',

    detailClose: 'Close detail dialog',
    detailDescriptionLabel: 'Description',
    detailExpandDescription: 'Show full description',
    detailCollapseDescription: 'Collapse',
    detailQuoteDefaultLabel: 'Message',
    detailStatusCode: 'Status Code',
    detailInputLabel: 'Input',
    detailOutputLabel: 'Output',
    detailNoInput: 'No input payload recorded',
    detailNoOutput: 'No output payload recorded',
    detailCopy: 'Copy',
    detailCopyInput: 'Copy input',
    detailCopyOutput: 'Copy output',
    detailErrorFieldTitle: 'Error field: ',
    detailErrorReasonTitle: 'Error reason: ',
    detailStepsHeading: 'Execution Steps',
    detailStepCondition: 'Condition',
    detailStepBranch: 'Branch',
    detailStepAction: 'Action',
    detailStepSwitch: 'Switch',
    detailStepNote: 'Note',
    detailStepResource: 'Resource',
    detailImagesOpenOriginal: 'Open image ↗',
    detailImageLoadError: 'Preview unavailable — open original image',
    detailRawDefaultLabel: 'Raw Payload',
    detailSelfCall: 'Self',
    detailDurationLabel: 'Duration',
    detailTimestampLabel: 'Timestamp',
    detailIdPrefix: 'id: ',
    attachmentAltPrefix: 'Attachment',
    imageAltPrefix: 'Image',

    timelineDialogTitle: 'Chronological Timeline',
    timelineSubtitle: 'Ordered transcript extracted from sequence events',
    timelineEmpty: 'No timeline entries available.',
    timelineLocate: 'Locate',
    timelineEntriesSuffix: 'entries',
    timelineEntriesOne: 'entry',
    timelineEntriesOther: 'entries',

    kindMessage: 'Message',
    kindCall: 'Call',
    kindLifecycle: 'Lifecycle',
    kindTermination: 'Termination',
    statusOk: 'OK',
    statusError: 'Error',
    statusWarning: 'Warning',
    statusPending: 'Pending',
    statusMuted: 'Muted',

    toastCopied: 'Copied to clipboard',
    toastDownloaded: 'Downloaded standalone HTML',
    poweredBy: 'Compiled with Insightify',
  },
  zh: {
    langToggle: 'EN',
    langToggleTitle: '切换界面语言为英文',
    themeAuto: '自动',
    themeLight: '浅色',
    themeDark: '深色',
    themeToggleTitle: '切换颜色主题（自动 / 深色 / 浅色）',
    settingsButton: '设置',
    settingsButtonTitle: '外观与语言设置',
    settingsDialogTitle: '设置',
    settingsStyleLabel: '风格',
    settingsThemeLabel: '主题',
    settingsLangLabel: '语言',
    skinClean: '清爽',
    skinStudio: '工程',
    langOptionEn: 'English',
    langOptionZh: '简体中文',

    timelineButton: '时间线',
    timelineButtonTitle: '查看按时间顺序整理的交互记录',
    contextButton: '详情',
    contextButtonTitle: '查看元数据、标识信息、标签与外部链接',
    contextDialogTitle: '上下文与详情',
    contextMetadataHeading: '元数据',
    contextIdentitiesHeading: '标识信息',
    contextLinksHeading: '外部链接',
    contextTagsHeading: '标签',
    downloadHtml: '下载 HTML',
    downloadHtmlTitle: '下载离线可交互的独立 HTML 文件',
    copyValue: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
    relatedLink: '关联链接',
    sourceLabel: '来源',
    generatedAtLabel: '生成时间',

    overviewAria: '时序概览',
    verdictDefaultLabel: '诊断结论',
    verdictHelpTitle: '查看结论详情',
    verdictCategoryLabel: '分类',
    verdictStatusLabel: '状态',
    verdictCodeLabel: '状态码',
    metricParticipants: '参与方',
    metricEvents: '事件总数',
    metricCalls: '调用次数',
    metricMessages: '消息次数',
    metricTotalDuration: '总耗时',
    metricAvgCallDuration: '平均调用耗时',
    metricIssues: '异常诊断',
    unitCount: '次',
    unitMs: 'ms',
    unitSec: '秒',
    unitMin: '分',
    unitHour: '小时',
    unitDay: '天',

    issuesLabel: '异常诊断',
    issuesDialogTitle: '异常与诊断详情',
    issuesEmpty: '当前时序中未发现异常项。',
    issuesOpenTitle: '查看聚合后的错误、警告与终止记录',
    close: '关闭',
    issueKindError: '错误',
    issueKindWarning: '警告',
    issueKindTermination: '终止',
    issueKindInefficiency: '低效',
    issueKindErrorOne: '个错误',
    issueKindErrorOther: '个错误',
    issueKindWarningOne: '个警告',
    issueKindWarningOther: '个警告',
    issueKindTerminationOne: '次终止',
    issueKindTerminationOther: '次终止',
    issueKindInefficiencyOne: '项低效',
    issueKindInefficiencyOther: '项低效',
    issueCountSuffix: ' 次',
    issuesGroupsOne: '类',
    issuesGroupsOther: '类',
    locateNode: '定位 ↓',
    locateNodeTitle: '定位并高亮时序图中的对应节点',
    durationPrefix: '耗时',

    searchPlaceholder: '搜索节点、参数或错误信息…',
    searchAria: '在时序图中搜索事件',
    searchClear: '清除搜索',
    searchPrev: '上一个匹配',
    searchNext: '下一个匹配',
    searchNoMatches: '0 个匹配',
    zoomControlsAria: '缩放',
    zoomIn: '放大',
    zoomOut: '缩小',
    zoomReset: '重置缩放到 100%',
    zoomFit: '适应宽度',
    zoomFitTitle: '适应画布宽度 (0)',
    shortcutsHint: 'Ctrl+滚轮缩放 · 拖拽平移 · / 搜索 · 0 重置 · Esc 关闭',
    shortcutsButtonTitle: '键盘快捷键',
    shortcutsDialogTitle: '键盘快捷键',
    shortcutZoom: '缩放画布',
    shortcutZoomKey: 'Ctrl+滚轮',
    shortcutPan: '平移画布',
    shortcutPanKey: '拖拽',
    shortcutSearch: '搜索事件',
    shortcutReset: '重置缩放',
    shortcutZoomKeys: '放大 / 缩小',
    shortcutClose: '关闭 / 清除',

    focusParticipantHint: '点击聚焦该泳道并淡化无关事件',
    clearFocus: '取消聚焦',
    focusingLabel: '聚焦中',
    focusingPrefix: '聚焦中：',
    participantEventsUnit: '条事件',
    participantErrorsUnit: '个错误',
    participantWarningsUnit: '个警告',
    participantEventsOne: '条事件',
    participantEventsOther: '条事件',
    participantErrorsOne: '个错误',
    participantErrorsOther: '个错误',
    participantWarningsOne: '个警告',
    participantWarningsOther: '个警告',
    noEvents: '暂无事件',

    expandText: '展开全文',
    collapseText: '收起',
    inspectDetail: '详情',
    inspectDetailTitle: '查看事件详情',

    detailClose: '关闭详情弹窗',
    detailDescriptionLabel: '说明',
    detailExpandDescription: '展开完整说明',
    detailCollapseDescription: '收起',
    detailQuoteDefaultLabel: '消息内容',
    detailStatusCode: '状态码',
    detailInputLabel: '入参',
    detailOutputLabel: '返回',
    detailNoInput: '未记录入参内容',
    detailNoOutput: '未记录返回内容',
    detailCopy: '复制',
    detailCopyInput: '复制入参',
    detailCopyOutput: '复制返回',
    detailErrorFieldTitle: '异常字段：',
    detailErrorReasonTitle: '异常原因：',
    detailStepsHeading: '执行步骤',
    detailStepCondition: '条件判断',
    detailStepBranch: '分支',
    detailStepAction: '动作',
    detailStepSwitch: '流程切换',
    detailStepNote: '说明',
    detailStepResource: '引用资源',
    detailImagesOpenOriginal: '打开原图 ↗',
    detailImageLoadError: '图片暂不可预览，可尝试打开原图',
    detailRawDefaultLabel: '原始数据',
    detailSelfCall: '内部事件',
    detailDurationLabel: '耗时',
    detailTimestampLabel: '时间',
    detailIdPrefix: '编号：',
    attachmentAltPrefix: '附件',
    imageAltPrefix: '图片',

    timelineDialogTitle: '完整时间线',
    timelineSubtitle: '按时间顺序汇总的交互与关键节点记录',
    timelineEmpty: '暂无可展示的时间线记录。',
    timelineLocate: '定位',
    timelineEntriesSuffix: '条记录',
    timelineEntriesOne: '条记录',
    timelineEntriesOther: '条记录',

    kindMessage: '消息',
    kindCall: '调用',
    kindLifecycle: '生命周期',
    kindTermination: '终止',
    statusOk: '正常',
    statusError: '错误',
    statusWarning: '警告',
    statusPending: '处理中',
    statusMuted: '忽略',

    toastCopied: '已复制到剪贴板',
    toastDownloaded: '已下载独立 HTML 文件',
    poweredBy: '由 Insightify 编译生成',
  },
};

export function getMessages(locale: Locale = 'en'): I18nMessages {
  return MESSAGES[locale] ?? MESSAGES.en;
}

function resolveMessages(localeOrMessages?: Locale | I18nMessages): I18nMessages {
  if (!localeOrMessages) return MESSAGES.en;
  return typeof localeOrMessages === 'string'
    ? getMessages(localeOrMessages)
    : localeOrMessages;
}

export function issueKindMessageKey(kind: IssueKind): keyof I18nMessages {
  switch (kind) {
    case 'error':
      return 'issueKindError';
    case 'warning':
      return 'issueKindWarning';
    case 'termination':
      return 'issueKindTermination';
    case 'inefficiency':
      return 'issueKindInefficiency';
  }
}

export function issueKindCountMessageKey(kind: IssueKind, count: number): keyof I18nMessages {
  const singular = count === 1;
  switch (kind) {
    case 'error':
      return singular ? 'issueKindErrorOne' : 'issueKindErrorOther';
    case 'warning':
      return singular ? 'issueKindWarningOne' : 'issueKindWarningOther';
    case 'termination':
      return singular ? 'issueKindTerminationOne' : 'issueKindTerminationOther';
    case 'inefficiency':
      return singular ? 'issueKindInefficiencyOne' : 'issueKindInefficiencyOther';
  }
}

export function eventKindMessageKey(kind: EventKind): keyof I18nMessages {
  switch (kind) {
    case 'message':
      return 'kindMessage';
    case 'call':
      return 'kindCall';
    case 'lifecycle':
      return 'kindLifecycle';
    case 'termination':
      return 'kindTermination';
  }
}

export function eventStatusMessageKey(status: EventStatus): keyof I18nMessages {
  switch (status) {
    case 'ok':
      return 'statusOk';
    case 'error':
      return 'statusError';
    case 'warning':
      return 'statusWarning';
    case 'pending':
      return 'statusPending';
    case 'muted':
      return 'statusMuted';
  }
}

export function stepKindMessageKey(kind: StepKind): keyof I18nMessages {
  switch (kind) {
    case 'condition':
      return 'detailStepCondition';
    case 'branch':
      return 'detailStepBranch';
    case 'action':
      return 'detailStepAction';
    case 'switch':
      return 'detailStepSwitch';
    case 'note':
      return 'detailStepNote';
    case 'resource':
      return 'detailStepResource';
  }
}

/**
 * Formats a participant's status caption with proper singular/plural forms.
 * Shared across normalizer, SSR SVG layout, and client-side live locale switching.
 */
export function formatParticipantStatusText(
  stats: Pick<ParticipantStats, 'totalEvents' | 'errorCount' | 'warningCount'>,
  localeOrMessages: Locale | I18nMessages = 'en',
  customStatus?: string,
): string {
  if (customStatus) {
    return customStatus;
  }
  const m = resolveMessages(localeOrMessages);
  if (stats.totalEvents === 0) {
    return m.noEvents;
  }
  const parts: string[] = [
    `${stats.totalEvents} ${stats.totalEvents === 1 ? m.participantEventsOne : m.participantEventsOther}`,
  ];
  if (stats.errorCount > 0) {
    parts.push(
      `${stats.errorCount} ${stats.errorCount === 1 ? m.participantErrorsOne : m.participantErrorsOther}`,
    );
  }
  if (stats.warningCount > 0) {
    parts.push(
      `${stats.warningCount} ${stats.warningCount === 1 ? m.participantWarningsOne : m.participantWarningsOther}`,
    );
  }
  return parts.join(' · ');
}

const ISSUE_SUMMARY_ORDER: IssueKind[] = ['termination', 'error', 'warning', 'inefficiency'];

/**
 * Formats grouped diagnostics counts with proper singular/plural forms.
 */
export function formatIssuesSummaryText(
  issues: Pick<NormalizedIssues, 'byKind'>,
  localeOrMessages: Locale | I18nMessages = 'en',
): string {
  const m = resolveMessages(localeOrMessages);
  const parts: string[] = [];
  for (const kind of ISSUE_SUMMARY_ORDER) {
    const count = issues.byKind[kind];
    if (!count) continue;
    parts.push(`${count} ${m[issueKindCountMessageKey(kind, count)]}`);
  }
  return parts.join(' · ');
}

/**
 * Formats the timeline entry count label with proper singular/plural forms.
 */
export function formatTimelineEntriesCount(
  count: number,
  localeOrMessages: Locale | I18nMessages = 'en',
): string {
  const m = resolveMessages(localeOrMessages);
  return `${count} ${count === 1 ? m.timelineEntriesOne : m.timelineEntriesOther}`;
}

/**
 * Formats a duration in milliseconds into a concise localized label across
 * ms / s / m / h / d tiers, avoiding boundary rounding artifacts like "1000ms".
 */
export function formatDurationText(
  durationMs: number | undefined,
  localeOrMessages: Locale | I18nMessages = 'en',
): string | undefined {
  if (durationMs === undefined || !Number.isFinite(durationMs) || durationMs < 0) {
    return undefined;
  }
  const m = resolveMessages(localeOrMessages);
  const roundedMs = Math.round(durationMs);
  if (roundedMs < 1000) {
    return `${roundedMs}${m.unitMs}`;
  }

  const secondsValue = Number((durationMs / 1000).toFixed(2));
  if (secondsValue < 60) {
    return `${secondsValue}${m.unitSec}`;
  }

  const sep = localeOrMessages === 'zh' || m.unitSec === MESSAGES.zh.unitSec ? '' : ' ';

  const totalSec = Math.round(durationMs / 1000);
  if (totalSec < 3600) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return secs === 0 ? `${mins}${m.unitMin}` : `${mins}${m.unitMin}${sep}${secs}${m.unitSec}`;
  }

  const totalMin = Math.round(durationMs / 60_000);
  if (totalMin < 1440) {
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return mins === 0 ? `${hours}${m.unitHour}` : `${hours}${m.unitHour}${sep}${mins}${m.unitMin}`;
  }

  const totalHours = Math.round(durationMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return hours === 0 ? `${days}${m.unitDay}` : `${days}${m.unitDay}${sep}${hours}${m.unitHour}`;
}
