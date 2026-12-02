import { formatDurationText } from '../i18n/messages.js';
import type { I18nMessages } from '../i18n/messages.js';
import type {
  NormalizedDiagram,
  NormalizedEvent,
  NormalizedParticipant,
  NormalizedSegment,
} from '../types.js';
import {
  charDisplayWidth,
  computeRenderUid,
  escapeHtml,
  formatParticipantStatus,
  formatParticipantStatusLines,
  measureTextUnits,
  renderBadgeIcon,
  safeHexColor,
  safeHref,
  safeToken,
  UI_ICONS,
} from './utils.js';

export interface SvgRenderResult {
  stageHtml: string;
  svg: string;
  width: number;
  height: number;
  uid: string;
}

interface PositionedSegment {
  segment: NormalizedSegment;
  depth: number;
  topY: number;
  bottomY: number;
}

function clamp(min: number, val: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, val));
}

function estimateTextPx(text: string, cjkPx = 12.5, asciiPx = 7): number {
  let px = 0;
  for (const ch of text) {
    px += charDisplayWidth(ch.codePointAt(0) ?? 0) === 2 ? cjkPx : asciiPx;
  }
  return px;
}

function isTwoLineCard(ev: NormalizedEvent): boolean {
  if (ev.display === 'dot' || ev.display === 'inline') return false;
  return Boolean(ev.summary) || (ev.badges.length > 0 && measureTextUnits(ev.label) > 18);
}

function hasExtraDetail(ev: NormalizedEvent): boolean {
  const d = ev.detail;
  return Boolean(
    d.description ||
      d.termination ||
      d.fields.length > 0 ||
      d.markdown ||
      d.steps.length > 0 ||
      d.io ||
      d.images.length > 0 ||
      d.callout ||
      d.raw ||
      d.links.length > 0,
  );
}

/**
 * Checks whether any event badge already displays the same duration value
 * (e.g., "62 ms" badge alongside a "62ms" duration chip) to avoid duplication.
 */
function badgeDuplicatesDuration(ev: NormalizedEvent, durationText?: string): boolean {
  const candidates = [durationText, ev.durationLabel].filter((v): v is string => Boolean(v));
  if (!candidates.length || !ev.badges.length) return false;
  const targets = candidates
    .map((v) => v.replace(/\s+/g, '').toLowerCase())
    .filter(Boolean);
  if (!targets.length) return false;
  return ev.badges.some((badge) => {
    const norm = badge.text.replace(/\s+/g, '').toLowerCase();
    return targets.some((target) => norm.includes(target));
  });
}

function estimateBadgesPx(ev: NormalizedEvent): number {
  let total = 0;
  for (const badge of ev.badges) {
    total += 18 + measureTextUnits(badge.text) * 6 + (badge.icon ? 14 : 0);
  }
  return total;
}

function buildBadgesHtml(ev: NormalizedEvent): string {
  if (!ev.badges.length) return '';
  return ev.badges
    .map((badge) => {
      const iconHtml = badge.icon ? renderBadgeIcon(badge.icon) : '';
      const titleAttr = badge.tooltip ? ` title="${escapeHtml(badge.tooltip)}"` : '';
      const tone = safeToken(badge.tone, 'neutral');
      return `<span class="ins-badge tone-${escapeHtml(tone)}"${titleAttr}>${iconHtml}<span>${escapeHtml(badge.text)}</span></span>`;
    })
    .join('');
}

function buildThumbnailsHtml(ev: NormalizedEvent, messages: I18nMessages): string {
  if (!ev.thumbnails.length) return '';
  const visible = ev.thumbnails.slice(0, 3);
  const items = visible
    .map((thumb, idx) => {
      const src = safeHref(thumb.url);
      const href = safeHref(thumb.href || thumb.url);
      if (!src || !href) return '';
      const fallbackAlt = `${messages.imageAltPrefix} ${idx + 1}`;
      const alt = thumb.alt || fallbackAlt;
      return `<a class="ins-thumb" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(alt)}"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" referrerpolicy="no-referrer" /></a>`;
    })
    .filter(Boolean)
    .join('');
  if (!items) return '';
  const more =
    ev.thumbnails.length > 3
      ? `<span class="ins-thumb-more">+${ev.thumbnails.length - 3}</span>`
      : '';
  return `<div class="ins-thumbnails">${items}${more}</div>`;
}

export function renderSequenceSvg(
  diagram: NormalizedDiagram,
  messages: I18nMessages,
  options: { embedded: boolean; interactive: boolean; locale?: 'en' | 'zh' },
): SvgRenderResult {
  const uid = computeRenderUid(diagram);
  const isZh = options.locale === 'zh';
  const ariaColon = isZh ? '：' : ': ';
  const ariaPeriod = isZh ? '。' : '. ';
  const participants = diagram.participants;
  const events = diagram.events;
  const segments = diagram.segments;
  const count = Math.max(1, participants.length);

  /* 1. Adaptive horizontal geometry */
  let width: number;
  let lanePositions: number[];
  let laneGap: number;

  if (count === 1) {
    width = 1080;
    laneGap = 320;
    lanePositions = [width / 2];
  } else if (count === 2) {
    width = 1080;
    laneGap = 440;
    const startX = (width - laneGap) / 2;
    lanePositions = [startX, startX + laneGap];
  } else if (count === 3) {
    width = 1080;
    laneGap = 330;
    const startX = (width - laneGap * 2) / 2;
    lanePositions = [startX, startX + laneGap, startX + laneGap * 2];
  } else {
    const targetGap = count <= 4 ? 264 : count === 5 ? 248 : count === 6 ? 224 : count === 7 ? 212 : 204;
    const sidePad = count <= 5 ? 122 : count === 6 ? 114 : 108;
    width = Math.max(1080, sidePad * 2 + (count - 1) * targetGap);
    laneGap = (width - sidePad * 2) / (count - 1);
    lanePositions = participants.map((_, idx) => Math.round(sidePad + idx * laneGap));
  }

  const posById = new Map<string, number>();
  participants.forEach((p, idx) => posById.set(p.id, lanePositions[idx] ?? 120));

  const participantTop = options.embedded ? 14 : 18;
  const participantBoxH = 74;
  const participantBoxW = Math.min(150, Math.max(134, Math.floor(laneGap * 0.65)));

  /* 2. Order segments outer-to-inner and compute nesting depth */
  const orderedSegments = [...segments].sort(
    (a, b) => a.startIndex - b.startIndex || b.endIndex - a.endIndex,
  );
  const segDepthMap = new Map<string, number>();
  for (let i = 0; i < orderedSegments.length; i += 1) {
    const cur = orderedSegments[i];
    let depth = 0;
    for (let j = 0; j < i; j += 1) {
      const prev = orderedSegments[j];
      if (prev.startIndex <= cur.startIndex && prev.endIndex >= cur.endIndex) {
        depth += 1;
      }
    }
    segDepthMap.set(cur.id, Math.min(depth, 4));
  }

  /* 3. Compute vertical row positions & segment bounds */
  let cursorY = participantTop + participantBoxH + 20;
  const segTopMap = new Map<string, number>();
  const segBottomMap = new Map<string, number>();
  const eventY: number[] = [];

  for (let i = 0; i < events.length; i += 1) {
    const startsHere = orderedSegments.filter((s) => s.startIndex === i);
    for (const seg of startsHere) {
      segTopMap.set(seg.id, cursorY);
      cursorY += 30;
    }

    const ev = events[i];
    const isDot = ev.display === 'dot';
    const twoLine = isTwoLineCard(ev);
    const hasThumbs = ev.thumbnails.length > 0;
    const cardH = twoLine ? 52 : 32;

    const aboveY = isDot
      ? 20
      : ev.isSelf
        ? cardH + 4
        : cardH + (ev.display === 'inline' ? 5 : 6);
    const belowY = isDot
      ? 20
      : (ev.isSelf ? 6 : 12) + (hasThumbs ? 82 : 0);

    eventY[i] = cursorY + aboveY;
    cursorY = cursorY + aboveY + belowY + 4;

    const endsHere = orderedSegments.filter((s) => s.endIndex === i).reverse();
    for (const seg of endsHere) {
      segBottomMap.set(seg.id, cursorY + 2);
      cursorY += 12;
    }
  }

  const height = Math.max(420, events.length > 0 ? cursorY + 36 : 420);

  /* 4. Marker registry for exact color-matched arrowheads (UID-prefixed) */
  const colorToMarker = new Map<string, string>();
  const customMarkerDefs: string[] = [];
  const registerColorMarker = (rawHex: string): string => {
    const hex = safeHexColor(rawHex);
    const key = hex.toLowerCase();
    const existing = colorToMarker.get(key);
    if (existing) return existing;
    const id = `${uid}-arrow-c-${colorToMarker.size}`;
    colorToMarker.set(key, id);
    customMarkerDefs.push(
      `<marker id="${id}" markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path class="ins-marker-path" style="--marker-color:${escapeHtml(hex)}" d="M0,0 L7,3 L0,6 Z" /></marker>`,
    );
    return id;
  };
  participants.forEach((p) => registerColorMarker(p.color));

  /* 5. Segment HTML frames (Layer 0) */
  const positionedSegments: PositionedSegment[] = orderedSegments
    .map((segment) => ({
      segment,
      depth: segDepthMap.get(segment.id) ?? 0,
      topY: segTopMap.get(segment.id) ?? participantTop + participantBoxH + 18,
      bottomY: segBottomMap.get(segment.id) ?? height - 44,
    }))
    .filter((item) => item.bottomY > item.topY);

  const segmentsHtml = positionedSegments
    .map(({ segment, depth, topY, bottomY }) => {
      const inset = 22 + depth * 12;
      const segW = Math.max(200, width - inset * 2);
      const segH = Math.max(48, bottomY - topY);
      const segColor = safeHexColor(segment.color);
      const validLinks = segment.links
        .map((link) => ({ link, href: safeHref(link.href) }))
        .filter((item): item is { link: (typeof segment.links)[number]; href: string } =>
          Boolean(item.href),
        );
      const primaryLinkIdx = validLinks.findIndex(
        (item) => item.link.label.trim() === segment.label.trim(),
      );
      const primaryLink = primaryLinkIdx >= 0 ? validLinks[primaryLinkIdx] : undefined;
      const extraLinks = validLinks.filter((_, idx) => idx !== primaryLinkIdx);
      const labelHtml = primaryLink
        ? `<a class="ins-seg-label ins-seg-label-link" href="${escapeHtml(primaryLink.href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(primaryLink.link.title || segment.label)}">${escapeHtml(segment.label)} <span class="ins-seg-label-arrow" aria-hidden="true">↗</span></a>`
        : `<span class="ins-seg-label" title="${escapeHtml(segment.label)}">${escapeHtml(segment.label)}</span>`;
      const linksHtml = extraLinks
        .map(({ link, href }) => {
          const titleAttr = link.title ? ` title="${escapeHtml(link.title)}"` : '';
          return `<a class="ins-seg-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"${titleAttr}>${escapeHtml(link.label)} ↗</a>`;
        })
        .join('');
      const ownerBadge = segment.ownerLabel
        ? `<span class="ins-seg-owner">${escapeHtml(segment.ownerLabel)}</span>`
        : '';
      return `<div class="ins-segment-group ins-segment-box" data-segment-id="${escapeHtml(segment.id)}" style="left:${inset}px;top:${topY}px;width:${segW}px;height:${segH}px;--segment-color:${escapeHtml(segColor)}"><div class="ins-seg-header"><span class="ins-seg-dot" aria-hidden="true"></span>${labelHtml}${ownerBadge}${linksHtml ? `<span class="ins-seg-links">${linksHtml}</span>` : ''}</div></div>`;
    })
    .join('');

  /* 6. Participant HTML cards (Layer 2) & SVG lifelines (Layer 1) */
  const lifelineSvgParts: string[] = [];
  const participantHtmlParts: string[] = [];

  for (const p of participants as NormalizedParticipant[]) {
    const x = posById.get(p.id) ?? 120;
    const boxX = Math.round(x - participantBoxW / 2);
    const safeColor = safeHexColor(p.color);
    const fullStatus = formatParticipantStatus(p, messages);
    const statusUnits = Math.max(18, Math.floor((participantBoxW - 18) / 5.9));
    const statusLines = formatParticipantStatusLines(p, messages, statusUnits);
    const tooltipLines = [
      p.label,
      p.sublabel,
      fullStatus,
      p.description,
      messages.focusParticipantHint,
    ]
      .filter(Boolean)
      .join(' — ');
    const interactiveAttrs = options.interactive
      ? ` role="button" tabindex="0" aria-label="${escapeHtml(`${p.label}${ariaColon}${fullStatus}${ariaPeriod}${messages.focusParticipantHint}`)}"`
      : '';

    const statusInnerHtml = statusLines
      .map((line) => `<span>${escapeHtml(line)}</span>`)
      .join('');

    lifelineSvgParts.push(
      `<g class="ins-lifeline-group" data-participant-line="${escapeHtml(p.id)}" style="--participant:${escapeHtml(safeColor)}"><path class="ins-lifeline" d="M ${x} ${participantTop + participantBoxH + 2} L ${x} ${height - 28}" /></g>`,
    );

    participantHtmlParts.push(
      `<div class="ins-participant-group ins-participant-card" data-participant-id="${escapeHtml(p.id)}"${interactiveAttrs} title="${escapeHtml(tooltipLines)}" style="left:${boxX}px;top:${participantTop}px;width:${participantBoxW}px;height:${participantBoxH}px;--participant:${escapeHtml(safeColor)}"><div class="ins-participant-title">${escapeHtml(p.label)}</div>${p.sublabel ? `<div class="ins-participant-sub">${escapeHtml(p.sublabel)}</div>` : ''}<div class="ins-participant-status" data-participant-status="${escapeHtml(p.id)}" data-status-max-units="${statusUnits}">${statusInnerHtml}</div></div>`,
    );
  }

  /* 7. Events: SVG arrows/dots (Layer 1) & HTML cards (Layer 2) */
  const eventVectorParts: string[] = [];
  const eventHtmlParts: string[] = [];

  for (let index = 0; index < events.length; index += 1) {
    const ev = events[index];
    const fromX = posById.get(ev.from) ?? 120;
    const toX = posById.get(ev.to) ?? fromX;
    const y = eventY[index] ?? participantTop + participantBoxH + 56 + index * 68;

    const safeStyle = safeToken(ev.style, 'default');
    const safeKind = safeToken(ev.kind, 'message');
    const safeStatus = safeToken(ev.status, 'ok');

    const isTermination = ev.kind === 'termination';
    const isError = ev.status === 'error' || isTermination;
    const isWarning = !isError && ev.status === 'warning';
    const isMuted = !isError && !isWarning && ev.status === 'muted';
    const isDashed = ev.style === 'dashed' || isMuted;

    let msgColor: string;
    let markerId: string;
    if (isError) {
      msgColor = 'var(--error)';
      markerId = `${uid}-arrow-error`;
    } else if (isWarning) {
      msgColor = 'var(--warning)';
      markerId = `${uid}-arrow-warning`;
    } else if (isMuted) {
      msgColor = 'var(--muted)';
      markerId = `${uid}-arrow-muted`;
    } else {
      const hex = safeHexColor(ev.color);
      msgColor = hex;
      markerId = registerColorMarker(hex);
    }

    const stateClasses = `${isDashed ? ' is-dashed' : ''}${isError ? ' is-error' : ''}${isWarning ? ' is-warning' : ''}`;
    const commonNodeAttrs = [
      `class="ins-event-group ins-event-node${stateClasses}"`,
      `data-message-index="${index}"`,
      `data-event-id="${escapeHtml(ev.id)}"`,
      `data-node-id="${escapeHtml(ev.id)}"`,
      `data-from="${escapeHtml(ev.from)}"`,
      `data-to="${escapeHtml(ev.to)}"`,
      `data-kind="${escapeHtml(safeKind)}"`,
      `data-status="${escapeHtml(safeStatus)}"`,
    ].join(' ');

    const durationText =
      ev.durationMs !== undefined ? formatDurationText(ev.durationMs, messages) : ev.durationLabel;
    const showDurChip = Boolean(durationText) && !badgeDuplicatesDuration(ev, durationText);
    const timePrefix = ev.timeLabel ? `${ev.timeLabel} ` : '';
    const durationSuffix = showDurChip && durationText ? ` · ${durationText}` : '';
    const durAttr =
      ev.durationMs !== undefined && Number.isFinite(ev.durationMs)
        ? ` data-duration-ms="${ev.durationMs}"`
        : '';
    const durChipHtml =
      showDurChip && durationText
        ? `<span class="ins-card-dur"${durAttr}>${escapeHtml(durationText)}</span>`
        : '';
    const badgesHtml = buildBadgesHtml(ev);
    const thumbsHtml = buildThumbnailsHtml(ev, messages);

    const badgesPx = estimateBadgesPx(ev);
    const timePx = ev.timeLabel ? 58 : 0;
    const durPx = showDurChip && durationText ? measureTextUnits(durationText) * 6.2 + 20 : 0;
    const termPx = isTermination ? 20 : 0;

    /* 7a. Compact dot lifecycle event */
    if (ev.display === 'dot') {
      const dotLabel = `${timePrefix}${ev.label}${durationSuffix}`;
      const dotReservePx = 46 + timePx + badgesPx + durPx + termPx;
      const desiredPillW = Math.ceil(measureTextUnits(ev.label) * 6.6 + dotReservePx + 18);
      const rightAvail = width - fromX - 36;
      const leftAvail = fromX - 36;
      const alignLeft = fromX > width - 360 || (desiredPillW > rightAvail && leftAvail > rightAvail);
      const maxAvailW = Math.max(220, alignLeft ? leftAvail : rightAvail);
      const pillW = Math.min(maxAvailW, Math.max(220, desiredPillW));
      const pillX = alignLeft
        ? Math.max(24, fromX - pillW - 14)
        : Math.min(width - pillW - 24, fromX + 14);
      const cardAttr = options.interactive ? ' data-message-card' : '';
      const btnAttrs = options.interactive
        ? ` role="button" tabindex="0" aria-haspopup="dialog" aria-label="${escapeHtml(dotLabel)}"`
        : '';

      eventVectorParts.push(
        `<g class="ins-event-vector${stateClasses}" data-event-arrow="${index}" style="--message-color:${escapeHtml(msgColor)}"><circle class="ins-dot-halo" cx="${fromX}" cy="${y}" r="9" /><circle class="ins-dot-core" cx="${fromX}" cy="${y}" r="4.5" /></g>`,
      );

      eventHtmlParts.push(
        `<div ${commonNodeAttrs} data-lifecycle-dot${cardAttr} style="left:${pillX}px;top:${y - 14}px;width:${pillW}px;--message-color:${escapeHtml(msgColor)}"><div class="ins-dot-wrap${alignLeft ? ' is-right' : ''}"><div class="flow-card ins-dot-pill${isTermination ? ' is-termination' : ''}"${btnAttrs}>${isTermination ? UI_ICONS.alertTriangle : ''}${ev.timeLabel ? `<span class="ins-card-time">${escapeHtml(ev.timeLabel)}</span>` : ''}<span class="ins-dot-text" title="${escapeHtml(ev.label)}">${escapeHtml(ev.label)}</span>${badgesHtml}${durChipHtml}</div></div></div>`,
      );
      continue;
    }

    /* 7b. Arrow geometry (self-event vs cross-lane) & snug content-fit card width */
    const twoLine = isTwoLineCard(ev);
    const hasDetail = hasExtraDetail(ev);
    const showInlineDetailBtn = ev.display === 'inline' && options.interactive && hasDetail;
    const detailBtnPx = showInlineDetailBtn ? 26 : 0;
    const cardH = twoLine ? 52 : 32;
    const cjkPx = 12.5;
    const asciiPx = ev.style === 'tool' ? 7.2 : 7;
    const preciseTimePx = ev.timeLabel ? Math.ceil(estimateTextPx(ev.timeLabel, 11, 6.4)) + 8 : 0;
    const preciseDurPx =
      showDurChip && durationText ? Math.ceil(estimateTextPx(durationText, 11, 6.2)) + 18 : 0;
    const labelPx = estimateTextPx(ev.label, cjkPx, asciiPx);
    const summaryPx = estimateTextPx(ev.summary ?? '', 11, 6.2);

    let arrowSvg: string;
    let anchorCenter: number;
    let cardX: number;
    let cardW: number;
    let estW: number;

    if (ev.isSelf) {
      arrowSvg = '';
      const line1W = Math.ceil(
        preciseTimePx +
          termPx +
          labelPx +
          preciseDurPx +
          (twoLine ? 38 : badgesPx + 38),
      );
      const line2W = twoLine ? Math.ceil(badgesPx + summaryPx + 38) : 0;
      estW = twoLine ? Math.max(line1W, line2W) : line1W;
      cardW = clamp(160, estW, Math.min(280, width - 52));
      cardX = clamp(26, Math.round(fromX - cardW / 2), width - cardW - 26);
      anchorCenter = fromX;
    } else {
      const direction = toX >= fromX ? 1 : -1;
      const startX = fromX + direction * 5;
      const endX = toX - direction * 5;
      arrowSvg = `<line class="ins-msg-line style-${escapeHtml(safeStyle)}${isDashed ? ' is-dashed' : ''}" x1="${startX}" y1="${y}" x2="${endX}" y2="${y}" marker-end="url(#${markerId})" />`;
      const spanW = Math.abs(toX - fromX);
      const minX = Math.min(fromX, toX);
      const maxX = Math.max(fromX, toX);
      anchorCenter = (fromX + toX) / 2;

      if (ev.display === 'inline') {
        estW = Math.ceil(preciseTimePx + termPx + labelPx + badgesPx + detailBtnPx + 28);
        const maxInlineW = Math.max(120, spanW - 12);
        cardW = clamp(120, estW, maxInlineW);
        const laneLeft = minX + 6;
        const laneRight = Math.max(laneLeft, maxX - 6 - cardW);
        cardX = clamp(12, clamp(laneLeft, Math.round(anchorCenter - cardW / 2), laneRight), width - cardW - 12);
      } else {
        const line1W = twoLine
          ? Math.ceil(termPx + labelPx + preciseDurPx + 42)
          : Math.ceil(preciseTimePx + termPx + labelPx + badgesPx + preciseDurPx + 44);
        const line2W = twoLine
          ? Math.ceil(preciseTimePx + badgesPx + summaryPx + 42)
          : 0;
        estW = twoLine ? Math.max(line1W, line2W) : line1W;
        const maxCardW = Math.min(340, Math.max(150, spanW - 20));
        cardW = clamp(150, estW, maxCardW);
        const laneLeft = minX + 10;
        const laneRight = Math.max(laneLeft, maxX - 10 - cardW);
        cardX = clamp(12, clamp(laneLeft, Math.round(anchorCenter - cardW / 2), laneRight), width - cardW - 12);
      }
    }

    eventVectorParts.push(
      `<g class="ins-event-vector${stateClasses}" data-event-arrow="${index}" style="--message-color:${escapeHtml(msgColor)}">${arrowSvg}</g>`,
    );

    const cardY = ev.isSelf
      ? y - cardH
      : y - cardH - (ev.display === 'inline' ? 1 : 2);
    const thumbWrapHtml = thumbsHtml
      ? `<div class="ins-thumb-anchor" style="margin-top:${ev.isSelf ? 8 : 10}px">${thumbsHtml}</div>`
      : '';

    const styleClasses = [
      'flow-card',
      `style-${escapeHtml(safeStyle)}`,
      `kind-${escapeHtml(safeKind)}`,
      `status-${escapeHtml(safeStatus)}`,
      ev.isSelf ? 'is-self' : '',
      twoLine ? 'is-two-line' : '',
      isTermination ? 'is-termination' : '',
      isDashed ? 'is-dashed' : '',
    ]
      .filter(Boolean)
      .join(' ');

    /* 7c. Inline click-to-expand card */
    if (ev.display === 'inline') {
      const labelTrim = ev.label.trim();
      const extraLines: string[] = [];
      const summaryTrim = ev.summary?.trim();
      if (summaryTrim && summaryTrim !== labelTrim) {
        extraLines.push(summaryTrim);
      }
      const quoteTrim = ev.detail.quote?.text?.trim();
      if (quoteTrim && quoteTrim !== labelTrim && quoteTrim !== summaryTrim) {
        extraLines.push(quoteTrim);
      }
      const expandedText =
        extraLines.length > 0 ? `${ev.label}\n${extraLines.join('\n')}` : ev.label;
      const compactLabel = `${timePrefix}${ev.label}`;
      const fullText = `${timePrefix}${expandedText}`;
      const isExpandable = fullText !== compactLabel || estW > cardW;
      const expandedW = Math.min(480, width - 48);
      const expandedX = Math.max(
        24,
        Math.min(width - expandedW - 24, Math.round(anchorCenter - expandedW / 2)),
      );
      const extraDetailAttr = hasDetail ? ' data-has-detail="true"' : '';
      const expandableAttr = ` data-expandable="${isExpandable ? 'true' : 'false'}"`;
      const btnAttrs = options.interactive
        ? ` role="button" tabindex="0" aria-expanded="false" aria-label="${escapeHtml(`${messages.expandText}${ariaColon}${ev.label}`)}"`
        : '';
      const inlineBadgesHtml = badgesHtml
        ? `<span class="ins-inline-badges">${badgesHtml}</span>`
        : '';
      const detailBtnHtml = showInlineDetailBtn
        ? `<button type="button" class="ins-inline-detail-btn" data-open-detail aria-haspopup="dialog" data-i18n-title="inspectDetailTitle" data-i18n-aria="inspectDetailTitle" title="${escapeHtml(messages.inspectDetailTitle)}" aria-label="${escapeHtml(messages.inspectDetailTitle)}"><span class="ins-inline-detail-label" data-i18n="inspectDetail">${escapeHtml(messages.inspectDetail)}</span><span class="ins-inline-detail-arrow" aria-hidden="true">↗</span></button>`
        : '';
      eventHtmlParts.push(
        `<div ${commonNodeAttrs} data-inline-message${extraDetailAttr}${expandableAttr} data-full-label="${escapeHtml(fullText)}" data-compact-text="${escapeHtml(ev.label)}" data-expanded-text="${escapeHtml(expandedText)}" data-collapsed-x="${cardX}" data-collapsed-y="${cardY}" data-collapsed-width="${cardW}" data-expanded-x="${expandedX}" data-expanded-width="${expandedW}" style="left:${cardX}px;top:${cardY}px;width:${cardW}px;--message-color:${escapeHtml(msgColor)}"><div class="${styleClasses} is-inline"${btnAttrs}><div class="ins-inline-content">${ev.timeLabel ? `<span class="ins-card-time">${escapeHtml(ev.timeLabel)}</span>` : ''}<span class="ins-inline-text" title="${escapeHtml(ev.label)}">${escapeHtml(ev.label)}</span>${inlineBadgesHtml}${detailBtnHtml}</div></div>${thumbWrapHtml}</div>`,
      );
      continue;
    }

    /* 7d. Standard clickable card (1-line or 2-line with badges on row 2) */
    const cardAttr = options.interactive ? ' data-message-card' : '';
    const btnAttrs = options.interactive
      ? ` role="button" tabindex="0" aria-haspopup="dialog" aria-label="${escapeHtml(ev.label)}"`
      : '';
    const termIcon = isTermination ? UI_ICONS.alertTriangle : '';
    let innerHtml: string;
    if (twoLine) {
      const subTextHtml = ev.summary
        ? `<span class="ins-card-sub-text" title="${escapeHtml(ev.summary)}">${escapeHtml(ev.summary)}</span>`
        : '';
      if (ev.isSelf) {
        innerHtml = `<div class="ins-card-row-top">${termIcon}${ev.timeLabel ? `<span class="ins-card-time is-self-time">${escapeHtml(ev.timeLabel)}</span>` : ''}<strong class="ins-card-title" title="${escapeHtml(ev.label)}">${escapeHtml(ev.label)}</strong>${durChipHtml}</div><div class="ins-card-row-sub">${badgesHtml}${subTextHtml}</div>`;
      } else {
        innerHtml = `<div class="ins-card-row-top">${termIcon}<strong class="ins-card-title" title="${escapeHtml(ev.label)}">${escapeHtml(ev.label)}</strong>${durChipHtml}</div><div class="ins-card-row-sub">${ev.timeLabel ? `<span class="ins-card-time">${escapeHtml(ev.timeLabel)}</span>` : ''}${badgesHtml}${subTextHtml}</div>`;
      }
    } else {
      innerHtml = `<div class="ins-card-row-single">${termIcon}${ev.timeLabel ? `<span class="ins-card-time">${escapeHtml(ev.timeLabel)}</span>` : ''}<span class="ins-card-label" title="${escapeHtml(ev.label)}">${escapeHtml(ev.label)}</span>${badgesHtml}${durChipHtml}</div>`;
    }

    eventHtmlParts.push(
      `<div ${commonNodeAttrs}${cardAttr} style="left:${cardX}px;top:${cardY}px;width:${cardW}px;--message-color:${escapeHtml(msgColor)}"><div class="${styleClasses}"${btnAttrs}>${innerHtml}</div>${thumbWrapHtml}</div>`,
    );
  }

  const svg = `<svg class="ins-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="${escapeHtml(diagram.meta.title)}"><defs><marker id="${uid}-arrow-default" markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L7,3 L0,6 Z" fill="var(--line)"/></marker><marker id="${uid}-arrow-error" markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L7,3 L0,6 Z" fill="var(--error)"/></marker><marker id="${uid}-arrow-warning" markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L7,3 L0,6 Z" fill="var(--warning)"/></marker><marker id="${uid}-arrow-muted" markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L7,3 L0,6 Z" fill="var(--muted)"/></marker>${customMarkerDefs.join('')}</defs>${lifelineSvgParts.join('')}${eventVectorParts.join('')}</svg>`;

  const stageHtml = `<div id="ins-stage" class="ins-stage" style="width:${width}px;height:${height}px"><div class="ins-layer-segments">${segmentsHtml}</div>${svg}<div class="ins-layer-nodes">${participantHtmlParts.join('')}${eventHtmlParts.join('')}</div></div>`;

  return { stageHtml, svg, width, height, uid };
}
