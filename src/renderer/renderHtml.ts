import { formatDurationText, getMessages } from '../i18n/messages.js';
import type { I18nMessages } from '../i18n/messages.js';
import { SCHEMA_ENUMS } from '../schema/primitives.js';
import type {
  Locale,
  NormalizedDiagram,
  RenderOptions,
  SkinMode,
  ThemeMode,
} from '../types.js';
import { createClientScript } from './clientScript.js';
import { createStylesheet } from './styles.js';
import { renderSequenceSvg } from './svgLayout.js';
import {
  escapeHtml,
  formatIssuesSummary,
  renderHeaderLinkIcon,
  safeHref,
  safeParentOrigin,
  safeToken,
  UI_ICONS,
} from './utils.js';

function hasContextData(diagram: NormalizedDiagram): boolean {
  return Boolean(
    diagram.meta.source ||
      diagram.meta.generatedAtLabel ||
      diagram.meta.tags.length > 0 ||
      diagram.header.identities.length > 0 ||
      diagram.header.links.length > 0,
  );
}

function countContextItems(diagram: NormalizedDiagram): number {
  return (
    diagram.header.identities.length +
    diagram.header.links.length +
    diagram.meta.tags.length
  );
}

function renderTimelineButtonHtml(
  diagram: NormalizedDiagram,
  messages: I18nMessages,
  interactive: boolean,
  compact: boolean,
): string {
  if (!interactive || diagram.timeline.length === 0) return '';
  const cls = compact ? 'ins-tool-btn ins-tool-ghost is-timeline' : 'ins-ghost-btn is-timeline';
  return `<button class="${cls}" id="ins-timeline-btn" type="button" data-open-timeline data-i18n-title="timelineButtonTitle" title="${escapeHtml(messages.timelineButtonTitle)}">${UI_ICONS.timeline}<span data-i18n="timelineButton">${escapeHtml(messages.timelineButton)}</span></button>`;
}

function renderContextButtonHtml(
  diagram: NormalizedDiagram,
  messages: I18nMessages,
  interactive: boolean,
  compact: boolean,
): string {
  if (!interactive || !hasContextData(diagram)) return '';
  const count = countContextItems(diagram);
  const badgeHtml = count > 0 ? `<span class="ins-count-badge">${count}</span>` : '';
  const cls = compact ? 'ins-tool-btn ins-tool-ghost' : 'ins-ghost-btn';
  return `<button class="${cls}" id="ins-context-btn" type="button" aria-expanded="false" aria-haspopup="dialog" aria-controls="ins-context-popover" data-i18n-title="contextButtonTitle" title="${escapeHtml(messages.contextButtonTitle)}">${UI_ICONS.info}<span data-i18n="contextButton">${escapeHtml(messages.contextButton)}</span>${badgeHtml}</button>`;
}

function renderHeaderHtml(
  diagram: NormalizedDiagram,
  messages: I18nMessages,
  interactive: boolean,
): string {
  const timelineBtnHtml = renderTimelineButtonHtml(diagram, messages, interactive, false);
  const contextBtnHtml = renderContextButtonHtml(diagram, messages, interactive, false);

  const headerToolsHtml = interactive
    ? `<div class="ins-header-tools">${timelineBtnHtml}${contextBtnHtml}<button class="ins-ghost-btn ins-settings-trigger" id="ins-settings-btn" type="button" aria-expanded="false" aria-haspopup="dialog" aria-controls="ins-settings-popover" data-i18n-title="settingsButtonTitle" data-i18n-aria="settingsButtonTitle" title="${escapeHtml(messages.settingsButtonTitle)}" aria-label="${escapeHtml(messages.settingsButtonTitle)}">${UI_ICONS.settings}</button><button class="ins-btn-export" id="ins-download-btn" type="button" data-i18n-title="downloadHtmlTitle" title="${escapeHtml(messages.downloadHtmlTitle)}">${UI_ICONS.download}<span data-i18n="downloadHtml">${escapeHtml(messages.downloadHtml)}</span></button></div>`
    : '';

  return `<header class="ins-header">
  <div class="ins-brand">
    <span class="ins-brand-mark" aria-hidden="true">${UI_ICONS.brand}</span>
    <div class="ins-title-wrap">
      <h1 title="${escapeHtml(diagram.meta.title)}">${escapeHtml(diagram.meta.title)}</h1>
      ${diagram.meta.subtitle ? `<p class="ins-subtitle" title="${escapeHtml(diagram.meta.subtitle)}">${escapeHtml(diagram.meta.subtitle)}</p>` : ''}
    </div>
  </div>
  ${headerToolsHtml}
</header>`;
}

function renderOverviewHtml(
  diagram: NormalizedDiagram,
  messages: I18nMessages,
  interactive: boolean,
): string {
  const hasMetrics = diagram.metrics.length > 0;
  const hasVerdict = Boolean(diagram.header.verdict);
  const hasIssues = diagram.issues.total > 0;

  const metricsHtml = hasMetrics
    ? `<div class="ins-overview-kpis">${diagram.metrics
        .map((m) => {
          const labelAttr = m.labelKey ? ` data-metric-label-key="${escapeHtml(m.labelKey)}"` : '';
          const unitAttr = m.unitKey ? ` data-metric-unit-key="${escapeHtml(m.unitKey)}"` : '';
          const hasDurationMs = typeof m.durationMs === 'number' && Number.isFinite(m.durationMs);
          const durAttr = hasDurationMs ? ` data-metric-duration-ms="${m.durationMs}"` : '';
          const labelText =
            m.labelKey && Object.hasOwn(messages, m.labelKey)
              ? messages[m.labelKey as keyof I18nMessages]
              : m.label;
          const unitText =
            m.unitKey && Object.hasOwn(messages, m.unitKey)
              ? messages[m.unitKey as keyof I18nMessages]
              : (m.unit ?? '');
          const displayValue =
            hasDurationMs && !m.unitKey
              ? (formatDurationText(m.durationMs, messages) ?? m.value)
              : m.value;
          const titleAttr = m.tooltip ? ` title="${escapeHtml(m.tooltip)}"` : '';
          const tone = safeToken(m.tone, 'neutral');
          return `<div class="ins-metric tone-${escapeHtml(tone)}"${titleAttr}><span class="ins-metric-label"${labelAttr}>${escapeHtml(labelText)}</span><strong class="ins-metric-value"${durAttr}><span>${escapeHtml(displayValue)}</span>${unitText || m.unitKey ? `<small${unitAttr}>${escapeHtml(unitText)}</small>` : ''}</strong></div>`;
        })
        .join('')}</div>`
    : '';

  let verdictHtml = '';
  if (hasVerdict && diagram.header.verdict) {
    const v = diagram.header.verdict;
    const tone = safeToken(v.tone, 'neutral');
    const statusText = v.category || v.status || v.label;
    const helpBtn = interactive
      ? `<button class="ins-help-btn" id="ins-verdict-help" type="button" aria-expanded="false" aria-haspopup="dialog" aria-controls="ins-verdict-popover" data-i18n-title="verdictHelpTitle" data-i18n-aria="verdictHelpTitle" title="${escapeHtml(messages.verdictHelpTitle)}" aria-label="${escapeHtml(messages.verdictHelpTitle)}">?</button>`
      : '';
    verdictHtml = `<div class="ins-metric ins-verdict-metric"><span class="ins-metric-label">${escapeHtml(v.label || messages.verdictDefaultLabel)}</span><div class="ins-verdict-row"><span class="ins-verdict-status tone-${escapeHtml(tone)}" title="${escapeHtml(v.summary || statusText)}"><span class="ins-verdict-dot" aria-hidden="true"></span><span>${escapeHtml(statusText)}</span></span>${helpBtn}</div></div>`;
  }

  let issuesHtml = '';
  if (hasIssues) {
    const summaryText = formatIssuesSummary(diagram.issues, messages);
    const hasSevere =
      (diagram.issues.byKind.error || 0) > 0 || (diagram.issues.byKind.termination || 0) > 0;
    const warnOnlyClass = hasSevere ? '' : ' is-warn-only';
    issuesHtml = `<div class="ins-metric ins-issues-metric"><span class="ins-metric-label" data-i18n="issuesLabel">${escapeHtml(messages.issuesLabel)}</span><button class="ins-issues-btn${warnOnlyClass}" id="ins-issues-btn" type="button" aria-expanded="false" aria-haspopup="dialog" aria-controls="ins-issues-popover" data-i18n-title="issuesOpenTitle" title="${escapeHtml(messages.issuesOpenTitle)}"${interactive ? '' : ' disabled'}><strong id="ins-issues-summary">${escapeHtml(summaryText)}</strong>${UI_ICONS.issuesInfo}</button></div>`;
  }

  const rightGroupHtml =
    verdictHtml || issuesHtml
      ? `<div class="ins-overview-right">${verdictHtml}${issuesHtml}</div>`
      : '';

  if (!metricsHtml && !rightGroupHtml) return '';
  return `<section class="ins-overview" data-i18n-aria="overviewAria" aria-label="${escapeHtml(messages.overviewAria)}">${metricsHtml}${rightGroupHtml}</section>`;
}

function renderToolbarHtml(
  diagram: NormalizedDiagram,
  messages: I18nMessages,
  embedded: boolean,
  interactive: boolean,
): string {
  const embeddedTimeline = embedded
    ? renderTimelineButtonHtml(diagram, messages, interactive, true)
    : '';
  const embeddedContext = embedded
    ? renderContextButtonHtml(diagram, messages, interactive, true)
    : '';
  const embeddedActions =
    embeddedTimeline || embeddedContext
      ? `${embeddedTimeline}${embeddedContext}<span class="ins-toolbar-sep" aria-hidden="true"></span>`
      : '';

  return `<div class="ins-toolbar">
  <div class="ins-toolbar-left">
    <div class="ins-search-box">
      ${UI_ICONS.search}
      <input id="ins-search-input" class="ins-search-input" type="search" autocomplete="off" spellcheck="false" data-i18n-placeholder="searchPlaceholder" data-i18n-aria="searchAria" placeholder="${escapeHtml(messages.searchPlaceholder)}" aria-label="${escapeHtml(messages.searchAria)}" />
      <span id="ins-search-count" class="ins-search-count" aria-live="polite"></span>
      <button id="ins-search-clear" class="ins-icon-btn" type="button" hidden data-i18n-title="searchClear" data-i18n-aria="searchClear" title="${escapeHtml(messages.searchClear)}" aria-label="${escapeHtml(messages.searchClear)}">×</button>
    </div>
    <div id="ins-search-nav" class="ins-search-nav" hidden>
      <button id="ins-search-prev" class="ins-tool-btn" type="button" disabled data-i18n-title="searchPrev" data-i18n-aria="searchPrev" title="${escapeHtml(messages.searchPrev)}" aria-label="${escapeHtml(messages.searchPrev)}">↑</button>
      <button id="ins-search-next" class="ins-tool-btn" type="button" disabled data-i18n-title="searchNext" data-i18n-aria="searchNext" title="${escapeHtml(messages.searchNext)}" aria-label="${escapeHtml(messages.searchNext)}">↓</button>
    </div>
    <div id="ins-focus-chip" class="ins-focus-chip" hidden>
      <span id="ins-focus-name"></span>
      <button id="ins-focus-clear" type="button" data-i18n-title="clearFocus" data-i18n-aria="clearFocus" title="${escapeHtml(messages.clearFocus)}" aria-label="${escapeHtml(messages.clearFocus)}">×</button>
    </div>
  </div>
  <div class="ins-toolbar-right">
    ${embeddedActions}
    <div class="ins-zoom-group" role="group" data-i18n-aria="zoomControlsAria" aria-label="${escapeHtml(messages.zoomControlsAria)}">
      <button id="ins-zoom-out" class="ins-zoom-btn" type="button" data-i18n-title="zoomOut" data-i18n-aria="zoomOut" title="${escapeHtml(messages.zoomOut)}" aria-label="${escapeHtml(messages.zoomOut)}">−</button>
      <button id="ins-zoom-reset" class="ins-zoom-btn ins-zoom-label" type="button" data-i18n-title="zoomReset" title="${escapeHtml(messages.zoomReset)}">100%</button>
      <button id="ins-zoom-in" class="ins-zoom-btn" type="button" data-i18n-title="zoomIn" data-i18n-aria="zoomIn" title="${escapeHtml(messages.zoomIn)}" aria-label="${escapeHtml(messages.zoomIn)}">+</button>
      <span class="ins-zoom-sep" aria-hidden="true"></span>
      <button id="ins-zoom-fit" class="ins-zoom-btn ins-zoom-fit" type="button" data-i18n="zoomFit" data-i18n-title="zoomFitTitle" title="${escapeHtml(messages.zoomFitTitle)}">${escapeHtml(messages.zoomFit)}</button>
    </div>
    <button id="ins-shortcuts-btn" class="ins-tool-btn ins-shortcuts-trigger" type="button" aria-expanded="false" aria-haspopup="dialog" aria-controls="ins-shortcuts-popover" data-i18n-title="shortcutsButtonTitle" data-i18n-aria="shortcutsButtonTitle" title="${escapeHtml(messages.shortcutsButtonTitle)}" aria-label="${escapeHtml(messages.shortcutsButtonTitle)}">?</button>
  </div>
</div>`;
}

function renderContextPopoverHtml(
  diagram: NormalizedDiagram,
  messages: I18nMessages,
  locale: Locale,
  interactive: boolean,
): string {
  if (!interactive || !hasContextData(diagram)) return '';
  const metaColon = locale === 'zh' ? '：' : ':';
  const sections: string[] = [];

  const metaRows: string[] = [];
  if (diagram.meta.source) {
    metaRows.push(
      `<div class="ins-context-meta-row"><span class="ins-meta-key"><span data-i18n="sourceLabel">${escapeHtml(messages.sourceLabel)}</span><span class="ins-meta-colon">${metaColon}</span></span><span class="ins-meta-val">${escapeHtml(diagram.meta.source)}</span></div>`,
    );
  }
  if (diagram.meta.generatedAtLabel) {
    metaRows.push(
      `<div class="ins-context-meta-row"><span class="ins-meta-key"><span data-i18n="generatedAtLabel">${escapeHtml(messages.generatedAtLabel)}</span><span class="ins-meta-colon">${metaColon}</span></span><span class="ins-meta-val">${escapeHtml(diagram.meta.generatedAtLabel)}</span></div>`,
    );
  }
  if (metaRows.length > 0) {
    sections.push(
      `<div class="ins-context-section"><div class="ins-context-heading" data-i18n="contextMetadataHeading">${escapeHtml(messages.contextMetadataHeading)}</div><div class="ins-context-meta-list">${metaRows.join('')}</div></div>`,
    );
  }

  if (diagram.header.identities.length > 0) {
    const idRows = diagram.header.identities
      .map((idItem) => {
        const href = safeHref(idItem.href);
        const relatedHref = safeHref(idItem.relatedHref);
        const valueNode = href
          ? `<a class="ins-identity-value" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(idItem.value)}">${escapeHtml(idItem.value)}</a>`
          : `<span class="ins-identity-value" title="${escapeHtml(idItem.value)}">${escapeHtml(idItem.value)}</span>`;
        const copyBtn = idItem.copyable
          ? `<button class="ins-icon-btn" type="button" data-copy-value="${escapeHtml(idItem.value)}" data-i18n-title="copyValue" data-i18n-aria="copyValue" title="${escapeHtml(messages.copyValue)}" aria-label="${escapeHtml(messages.copyValue)}">${UI_ICONS.copy}</button>`
          : '';
        const relatedI18nAttrs = idItem.relatedLabel
          ? ''
          : ' data-i18n-title="relatedLink" data-i18n-aria="relatedLink"';
        const relatedText = idItem.relatedLabel || messages.relatedLink;
        const relatedBtn = relatedHref
          ? `<a class="ins-icon-btn" href="${escapeHtml(relatedHref)}" target="_blank" rel="noopener noreferrer"${relatedI18nAttrs} title="${escapeHtml(relatedText)}" aria-label="${escapeHtml(relatedText)}">${UI_ICONS.related}</a>`
          : '';
        const actions = copyBtn || relatedBtn ? `<span class="ins-identity-actions">${copyBtn}${relatedBtn}</span>` : '';
        return `<div class="ins-context-id-row"><span class="ins-identity-label">${escapeHtml(idItem.label)}</span><div class="ins-identity-main">${valueNode}${actions}</div></div>`;
      })
      .join('');
    sections.push(
      `<div class="ins-context-section"><div class="ins-context-heading" data-i18n="contextIdentitiesHeading">${escapeHtml(messages.contextIdentitiesHeading)}</div><div class="ins-context-id-list">${idRows}</div></div>`,
    );
  }

  const externalLinks = diagram.header.links
    .map((link) => {
      const href = safeHref(link.href);
      if (!href) return '';
      return `<a class="ins-context-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${renderHeaderLinkIcon(link.icon, 13)}<span>${escapeHtml(link.label)}</span><span class="ins-ext-arrow" aria-hidden="true">↗</span></a>`;
    })
    .filter(Boolean);

  if (externalLinks.length > 0) {
    sections.push(
      `<div class="ins-context-section"><div class="ins-context-heading" data-i18n="contextLinksHeading">${escapeHtml(messages.contextLinksHeading)}</div><div class="ins-context-links-grid">${externalLinks.join('')}</div></div>`,
    );
  }

  if (diagram.meta.tags.length > 0) {
    const tagsHtml = diagram.meta.tags
      .map((tag) => `<span class="ins-tag-pill">#${escapeHtml(tag)}</span>`)
      .join('');
    sections.push(
      `<div class="ins-context-section"><div class="ins-context-heading" data-i18n="contextTagsHeading">${escapeHtml(messages.contextTagsHeading)}</div><div class="ins-meta-tags">${tagsHtml}</div></div>`,
    );
  }

  return `<div id="ins-context-popover" class="ins-popover ins-context-popover" role="dialog" aria-labelledby="ins-context-popover-title" hidden>
  <div class="ins-popover-head">
    <strong class="ins-popover-title" id="ins-context-popover-title" data-i18n="contextDialogTitle">${escapeHtml(messages.contextDialogTitle)}</strong>
    <button class="ins-popover-close" id="ins-context-close" type="button" data-i18n-aria="close" aria-label="${escapeHtml(messages.close)}">×</button>
  </div>
  <div class="ins-context-body">${sections.join('')}</div>
</div>`;
}

function renderSettingsPopoverHtml(
  messages: I18nMessages,
  locale: Locale,
  theme: ThemeMode,
  skin: SkinMode,
): string {
  return `<div id="ins-settings-popover" class="ins-popover ins-settings-popover" role="dialog" aria-labelledby="ins-settings-popover-title" hidden>
  <div class="ins-popover-head">
    <strong class="ins-popover-title" id="ins-settings-popover-title" data-i18n="settingsDialogTitle">${escapeHtml(messages.settingsDialogTitle)}</strong>
    <button class="ins-popover-close" id="ins-settings-close" type="button" data-i18n-aria="close" aria-label="${escapeHtml(messages.close)}">×</button>
  </div>
  <div class="ins-settings-body">
    <div class="ins-settings-row">
      <span class="ins-settings-label" data-i18n="settingsStyleLabel">${escapeHtml(messages.settingsStyleLabel)}</span>
      <div class="ins-seg-control" role="radiogroup" data-i18n-aria="settingsStyleLabel" aria-label="${escapeHtml(messages.settingsStyleLabel)}">
        <button class="ins-seg-opt${skin === 'clean' ? ' is-active' : ''}" type="button" role="radio" aria-checked="${skin === 'clean' ? 'true' : 'false'}" data-set-skin="clean" data-i18n="skinClean">${escapeHtml(messages.skinClean)}</button>
        <button class="ins-seg-opt${skin === 'studio' ? ' is-active' : ''}" type="button" role="radio" aria-checked="${skin === 'studio' ? 'true' : 'false'}" data-set-skin="studio" data-i18n="skinStudio">${escapeHtml(messages.skinStudio)}</button>
      </div>
    </div>
    <div class="ins-settings-row">
      <span class="ins-settings-label" data-i18n="settingsThemeLabel">${escapeHtml(messages.settingsThemeLabel)}</span>
      <div class="ins-seg-control" role="radiogroup" data-i18n-aria="settingsThemeLabel" aria-label="${escapeHtml(messages.settingsThemeLabel)}">
        <button class="ins-seg-opt${theme === 'auto' ? ' is-active' : ''}" type="button" role="radio" aria-checked="${theme === 'auto' ? 'true' : 'false'}" data-set-theme="auto" data-i18n="themeAuto">${escapeHtml(messages.themeAuto)}</button>
        <button class="ins-seg-opt${theme === 'light' ? ' is-active' : ''}" type="button" role="radio" aria-checked="${theme === 'light' ? 'true' : 'false'}" data-set-theme="light" data-i18n="themeLight">${escapeHtml(messages.themeLight)}</button>
        <button class="ins-seg-opt${theme === 'dark' ? ' is-active' : ''}" type="button" role="radio" aria-checked="${theme === 'dark' ? 'true' : 'false'}" data-set-theme="dark" data-i18n="themeDark">${escapeHtml(messages.themeDark)}</button>
      </div>
    </div>
    <div class="ins-settings-row">
      <span class="ins-settings-label" data-i18n="settingsLangLabel">${escapeHtml(messages.settingsLangLabel)}</span>
      <div class="ins-seg-control" role="radiogroup" data-i18n-aria="settingsLangLabel" aria-label="${escapeHtml(messages.settingsLangLabel)}">
        <button class="ins-seg-opt${locale === 'en' ? ' is-active' : ''}" type="button" role="radio" aria-checked="${locale === 'en' ? 'true' : 'false'}" data-set-locale="en">${escapeHtml(messages.langOptionEn)}</button>
        <button class="ins-seg-opt${locale === 'zh' ? ' is-active' : ''}" type="button" role="radio" aria-checked="${locale === 'zh' ? 'true' : 'false'}" data-set-locale="zh">${escapeHtml(messages.langOptionZh)}</button>
      </div>
    </div>
  </div>
</div>`;
}

function renderShortcutsPopoverHtml(messages: I18nMessages): string {
  return `<div id="ins-shortcuts-popover" class="ins-popover ins-shortcuts-popover" role="dialog" aria-labelledby="ins-shortcuts-popover-title" hidden>
  <div class="ins-popover-head">
    <strong class="ins-popover-title" id="ins-shortcuts-popover-title" data-i18n="shortcutsDialogTitle">${escapeHtml(messages.shortcutsDialogTitle)}</strong>
    <button class="ins-popover-close" id="ins-shortcuts-close" type="button" data-i18n-aria="close" aria-label="${escapeHtml(messages.close)}">×</button>
  </div>
  <div class="ins-shortcuts-list">
    <div class="ins-shortcut-row"><span data-i18n="shortcutZoom">${escapeHtml(messages.shortcutZoom)}</span><span class="ins-shortcut-keys" data-i18n-kbd="shortcutZoomKey"><kbd>${escapeHtml(messages.shortcutZoomKey)}</kbd></span></div>
    <div class="ins-shortcut-row"><span data-i18n="shortcutPan">${escapeHtml(messages.shortcutPan)}</span><span class="ins-shortcut-keys"><kbd data-i18n="shortcutPanKey">${escapeHtml(messages.shortcutPanKey)}</kbd></span></div>
    <div class="ins-shortcut-row"><span data-i18n="shortcutSearch">${escapeHtml(messages.shortcutSearch)}</span><span class="ins-shortcut-keys"><kbd>/</kbd></span></div>
    <div class="ins-shortcut-row"><span data-i18n="shortcutReset">${escapeHtml(messages.shortcutReset)}</span><span class="ins-shortcut-keys"><kbd>0</kbd></span></div>
    <div class="ins-shortcut-row"><span data-i18n="shortcutZoomKeys">${escapeHtml(messages.shortcutZoomKeys)}</span><span class="ins-shortcut-keys"><kbd>+</kbd><kbd>−</kbd></span></div>
    <div class="ins-shortcut-row"><span data-i18n="shortcutClose">${escapeHtml(messages.shortcutClose)}</span><span class="ins-shortcut-keys"><kbd>Esc</kbd></span></div>
  </div>
</div>`;
}

export function renderHtml(
  diagram: NormalizedDiagram,
  options: RenderOptions = {},
): string {
  const embedded = Boolean(options.embedded);
  const parentOrigin = embedded ? safeParentOrigin(options.parentOrigin) : '';
  const interactive = options.interactive !== false;
  const rawLocale = options.locale ?? diagram.meta.locale;
  const locale: Locale =
    typeof rawLocale === 'string' && SCHEMA_ENUMS.locale.has(rawLocale)
      ? (rawLocale as Locale)
      : 'en';
  const rawTheme = options.theme ?? diagram.meta.theme;
  const theme: ThemeMode =
    typeof rawTheme === 'string' && SCHEMA_ENUMS.theme.has(rawTheme)
      ? (rawTheme as ThemeMode)
      : 'auto';
  const rawSkin = options.skin;
  const skin: SkinMode = rawSkin === 'studio' ? 'studio' : 'clean';
  const messages = getMessages(locale);
  const docTitle = options.title?.trim() || diagram.meta.title;

  const { stageHtml, width, height } = renderSequenceSvg(diagram, messages, {
    embedded,
    interactive,
    locale,
  });

  const headerHtml = embedded
    ? ''
    : renderHeaderHtml(diagram, messages, interactive);
  const overviewHtml = renderOverviewHtml(diagram, messages, interactive);
  const toolbarHtml = interactive
    ? renderToolbarHtml(diagram, messages, embedded, interactive)
    : '';
  const emptyHtml =
    diagram.events.length === 0
      ? `<div class="ins-empty" data-i18n="noEvents">${escapeHtml(messages.noEvents)}</div>`
      : '';
  const footerHtml = embedded
    ? ''
    : `<footer class="ins-footer"><span data-i18n="poweredBy">${escapeHtml(messages.poweredBy)}</span><span class="ins-meta-pill">schema v${escapeHtml(diagram.schemaVersion)}</span></footer>`;

  const contextPopoverHtml = renderContextPopoverHtml(diagram, messages, locale, interactive);
  const settingsPopoverHtml =
    interactive && !embedded ? renderSettingsPopoverHtml(messages, locale, theme, skin) : '';
  const shortcutsPopoverHtml = interactive ? renderShortcutsPopoverHtml(messages) : '';

  const overlaysHtml = interactive
    ? `
${contextPopoverHtml}
${settingsPopoverHtml}
${shortcutsPopoverHtml}
<div id="ins-verdict-popover" class="ins-popover ins-verdict-popover" role="dialog" aria-labelledby="ins-verdict-popover-title" hidden></div>
<div id="ins-issues-popover" class="ins-popover ins-issues-popover" role="dialog" aria-labelledby="ins-issues-popover-title" hidden></div>
<dialog id="event-detail" class="detail-dialog" aria-labelledby="detail-title">
  <div class="detail-layout">
    <header class="detail-header">
      <div class="detail-head-main">
        <span class="detail-kicker" id="detail-kicker"></span>
        <div class="detail-titleline">
          <h2 id="detail-title"></h2>
          <span class="detail-status" id="detail-status" hidden></span>
        </div>
      </div>
      <button class="detail-close" id="detail-close" type="button" data-i18n-aria="detailClose" aria-label="${escapeHtml(messages.detailClose)}">×</button>
    </header>
    <div class="detail-body" id="detail-body"></div>
    <footer class="detail-footer">
      <p class="detail-meta" id="detail-meta"></p>
      <div class="detail-links" id="detail-links"></div>
    </footer>
  </div>
</dialog>
<dialog id="timeline-dialog" class="ins-timeline-dialog" aria-labelledby="timeline-title">
  <div class="detail-layout">
    <header class="detail-header">
      <div class="detail-head-main">
        <span class="detail-kicker" id="timeline-subtitle">${escapeHtml(messages.timelineSubtitle)}</span>
        <h2 id="timeline-title" data-i18n="timelineDialogTitle">${escapeHtml(messages.timelineDialogTitle)}</h2>
      </div>
      <button class="detail-close" id="timeline-close" type="button" data-i18n-aria="close" aria-label="${escapeHtml(messages.close)}">×</button>
    </header>
    <div class="ins-timeline-body" id="timeline-body"></div>
  </div>
</dialog>
<div id="ins-toast" class="ins-toast" role="status" aria-live="polite"></div>`
    : '';

  const scriptHtml = interactive
    ? createClientScript(diagram, {
        locale,
        theme,
        skin,
        embedded,
        parentOrigin,
        interactive,
        svgWidth: width,
        svgHeight: height,
      })
    : '';

  const colorSchemeMeta =
    theme === 'light' ? 'only light' : theme === 'dark' ? 'dark' : 'light dark';

  return `<!doctype html>
<html lang="${locale === 'zh' ? 'zh-CN' : 'en'}" data-theme="${escapeHtml(theme)}" data-skin="${escapeHtml(skin)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="${colorSchemeMeta}" />
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%234353c9' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='4' width='6' height='5' rx='1.5'/%3E%3Crect x='15' y='4' width='6' height='5' rx='1.5'/%3E%3Cpath d='M6 9v11M18 9v11M6 13h10m-3-3 3 3-3 3M18 18H8m3-3-3 3 3 3'/%3E%3C/svg%3E" />
<title>${escapeHtml(docTitle)}</title>
<style>${createStylesheet()}</style>
</head>
<body class="${embedded ? 'is-embedded' : 'is-standalone'}">
<main class="ins-page">
${headerHtml}
<section class="ins-surface">
${overviewHtml}
${toolbarHtml}
<div id="ins-panel" class="ins-panel">
  <div id="ins-canvas" class="ins-canvas" style="width:${width}px">
    ${emptyHtml}
    ${stageHtml}
  </div>
</div>
</section>
${footerHtml}
</main>
${overlaysHtml}
${scriptHtml}
</body>
</html>`;
}
