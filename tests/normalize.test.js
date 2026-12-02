import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatDuration,
  formatDurationText,
  formatIssuesSummaryText,
  formatParticipantStatusText,
  formatTimelineEntriesCount,
  getMessages,
  normalize,
  parseTimestamp,
} from '../dist/index.js';

describe('Normalization (normalize, parseTimestamp, formatDuration, i18n formatters)', () => {
  it('auto-derives metrics, participant palette colors, stats, and statuses for minimal specs', () => {
    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Auto Derivation Test' },
      participants: [
        { id: 'client', label: 'Client' },
        { id: 'api', label: 'API' },
        { id: 'db', label: 'Database', status: 'Primary Node' },
      ],
      events: [
        {
          id: 'e1',
          from: 'client',
          to: 'api',
          kind: 'message',
          label: 'Request order',
          timestamp: '2026-02-01T12:00:00.000Z',
        },
        {
          id: 'e2',
          from: 'api',
          to: 'db',
          kind: 'call',
          label: 'SELECT * FROM orders',
          timestamp: '2026-02-01T12:00:00.120Z',
          durationMs: 45,
          status: 'ok',
        },
        {
          id: 'e3',
          from: 'api',
          to: 'api',
          kind: 'lifecycle',
          label: 'Serialize JSON',
          timestamp: '2026-02-01T12:00:00.200Z',
          durationMs: 5,
        },
      ],
    });

    assert.equal(diagram.meta.locale, 'en');
    assert.equal(diagram.meta.theme, 'auto');
    assert.ok(diagram.metrics.length >= 2);
    assert.equal(diagram.metrics.every((m) => m.autoDerived), true);
    assert.ok(diagram.metrics.some((m) => m.labelKey));

    assert.match(diagram.participants[0].color, /^#[0-9a-f]{6}$/i);
    assert.match(diagram.participants[1].color, /^#[0-9a-f]{6}$/i);
    assert.notEqual(diagram.participants[0].color, diagram.participants[1].color);

    const api = diagram.participants.find((p) => p.id === 'api');
    assert.equal(api.stats.sentCount, 1);
    assert.equal(api.stats.receivedCount, 1);
    assert.equal(api.stats.selfCount, 1);
    assert.equal(api.stats.totalEvents, 3);

    const db = diagram.participants.find((p) => p.id === 'db');
    assert.equal(db.customStatus, 'Primary Node');
    assert.equal(db.status, 'Primary Node');
  });

  it('auto-detects JSON IO failure envelopes (object and top-level array) and merges explicit highlights', () => {
    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'IO Highlight Detection' },
      participants: [
        { id: 'svc', label: 'Order Service' },
        { id: 'pay', label: 'Payment API' },
      ],
      events: [
        {
          id: 'e-pay',
          from: 'svc',
          to: 'pay',
          kind: 'call',
          label: 'charge_card',
          durationMs: 1420,
          detail: {
            io: {
              input: { orderId: 'ord_500', amountCents: 4900 },
              output: {
                ok: false,
                status: 'failed',
                errorCode: 'GATEWAY_TIMEOUT',
                errorMessage: 'Upstream processor timed out after 1400ms',
              },
              highlights: [
                {
                  path: 'errorCode',
                  value: 'GATEWAY_TIMEOUT',
                  reason: false,
                  message: 'Explicit highlight',
                },
              ],
            },
          },
        },
        {
          id: 'e-batch',
          from: 'svc',
          to: 'pay',
          kind: 'call',
          label: 'batch_verify',
          detail: {
            io: {
              output: [
                { id: 'item-1', ok: true },
                { id: 'item-2', ok: false, errorMessage: 'Card expired' },
              ],
            },
          },
        },
      ],
    });

    const ev = diagram.events[0];
    assert.equal(ev.status, 'error');
    assert.ok(ev.detail.io);
    assert.equal(ev.detail.io.autoDetectedFailure, true);
    assert.match(ev.detail.io.autoErrorMessage ?? '', /Upstream processor timed out/);

    const paths = ev.detail.io.highlights.map((h) => h.path);
    assert.ok(paths.includes('ok'));
    assert.ok(paths.includes('status'));
    assert.ok(paths.includes('errorCode'));
    assert.ok(paths.includes('errorMessage'));

    // Top-level array IO failure scan (R1-18)
    const batchEv = diagram.events[1];
    assert.equal(batchEv.status, 'error');
    assert.equal(batchEv.detail.io.autoDetectedFailure, true);
    assert.ok(batchEv.detail.io.highlights.some((h) => h.path === '1.ok'));

    assert.equal(diagram.issues.total, 2);
  });

  it('groups and deduplicates repeated issues while preserving exact-kind auto extraction (R1-18)', () => {
    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Issue Grouping' },
      participants: [
        { id: 'worker', label: 'Worker' },
        { id: 'upstream', label: 'Upstream' },
      ],
      events: [
        {
          id: 'e1',
          from: 'worker',
          to: 'upstream',
          kind: 'call',
          label: 'fetch_batch',
          status: 'error',
          timestamp: '2026-02-01T10:00:01.000Z',
          durationMs: 500,
        },
        {
          id: 'e2',
          from: 'worker',
          to: 'upstream',
          kind: 'call',
          label: 'fetch_batch',
          status: 'error',
          timestamp: '2026-02-01T10:00:02.000Z',
          durationMs: 510,
        },
        {
          id: 'e3',
          from: 'worker',
          to: 'worker',
          kind: 'termination',
          label: 'Circuit breaker tripped',
          timestamp: '2026-02-01T10:00:03.000Z',
        },
      ],
      issues: [
        {
          id: 'i1',
          kind: 'error',
          source: 'fetch_batch',
          actor: 'Worker',
          message: 'HTTP 503 Service Unavailable',
          eventId: 'e1',
          timestamp: '2026-02-01T10:00:01.000Z',
          durationMs: 500,
        },
        {
          id: 'i2',
          kind: 'error',
          source: 'fetch_batch',
          actor: 'Worker',
          message: 'HTTP 503 Service Unavailable',
          eventId: 'e2',
          timestamp: '2026-02-01T10:00:02.000Z',
          durationMs: 510,
        },
        // Explicit inefficiency on e3 must NOT suppress auto-extracted termination on e3
        {
          id: 'i3',
          kind: 'inefficiency',
          source: 'Worker',
          actor: '   ',
          message: 'Late trip',
          eventId: 'e3',
        },
      ],
    });

    assert.equal(diagram.issues.total, 4);
    assert.equal(diagram.issues.groupCount, 3);
    assert.equal(diagram.issues.groups[0].kind, 'termination');
    assert.equal(diagram.issues.groups[1].kind, 'error');
    assert.equal(diagram.issues.groups[1].count, 2);
    assert.deepEqual(
      diagram.issues.groups[1].occurrences.map((o) => o.eventId),
      ['e1', 'e2'],
    );
    // Whitespace-only actor falls back cleanly to source/event actor
    const ineff = diagram.issues.groups.find((g) => g.kind === 'inefficiency');
    assert.ok(ineff && ineff.actor.trim().length > 0);
  });

  it('extracts chronological timeline entries and respects include overrides', () => {
    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Timeline Extraction' },
      participants: [
        { id: 'user', label: 'User' },
        { id: 'bot', label: 'Assistant' },
        { id: 'tool', label: 'Search API' },
      ],
      events: [
        {
          id: 'e1',
          from: 'user',
          to: 'bot',
          kind: 'message',
          label: 'What is the rollout status?',
          timestamp: '2026-02-01T08:00:00.000Z',
        },
        {
          id: 'e2',
          from: 'bot',
          to: 'tool',
          kind: 'call',
          label: 'get_rollout',
          timestamp: '2026-02-01T08:00:01.000Z',
          timeline: { include: true, role: 'system', body: 'Queried rollout status' },
        },
        {
          id: 'e3',
          from: 'bot',
          to: 'user',
          kind: 'message',
          label: 'Hidden debug echo',
          timestamp: '2026-02-01T08:00:02.000Z',
          timeline: { include: false },
        },
        {
          id: 'e4',
          from: 'bot',
          to: 'user',
          kind: 'message',
          label: 'Rollout is 100% healthy.',
          timestamp: '2026-02-01T08:00:03.000Z',
        },
      ],
    });

    assert.deepEqual(
      diagram.timeline.map((t) => t.eventId),
      ['e1', 'e2', 'e4'],
    );
    assert.equal(diagram.timeline[1].role, 'system');
    assert.equal(diagram.timeline[1].body, 'Queried rollout status');
  });

  it('parses strict ISO (defaulting offsetless to UTC) and formats duration tiers accurately (R1-09, R1-18)', () => {
    const tsIso = parseTimestamp('2026-03-10T09:15:30.000Z');
    assert.equal(tsIso.timeLabel, '09:15:30');
    assert.equal(tsIso.iso, '2026-03-10T09:15:30.000Z');

    // Offsetless ISO defaults deterministically to UTC
    const tsOffsetless = parseTimestamp('2026-03-10T09:15:30');
    assert.equal(tsOffsetless.iso, '2026-03-10T09:15:30.000Z');
    assert.equal(tsOffsetless.timeLabel, '09:15:30');

    // Lenient / overflowing timestamps return empty label safely
    assert.equal(parseTimestamp('Jan 1 2026').ms, undefined);
    assert.equal(parseTimestamp(9e15).ms, undefined);

    const tsEpoch = parseTimestamp(Date.UTC(2026, 2, 10, 9, 15, 30));
    assert.equal(tsEpoch.timeLabel, '09:15:30');

    assert.equal(formatDuration(85), '85ms');
    assert.equal(formatDuration(999.6), '1s');
    assert.equal(formatDuration(1250), '1.25s');
    assert.equal(formatDuration(65000), '1m 5s');
    assert.equal(formatDuration(3600000), '1h');
    assert.equal(formatDuration(90000000), '1d 1h');
    assert.equal(formatDuration(undefined), undefined);

    const zh = getMessages('zh');
    assert.match(formatDurationText(65000, zh), /1分/);
  });

  it('formats singular vs plural participant, issue, and timeline counts cleanly (R1-06)', () => {
    const en = getMessages('en');
    const zh = getMessages('zh');

    assert.equal(
      formatParticipantStatusText({ totalEvents: 1, errorCount: 1, warningCount: 1 }, en),
      '1 event · 1 error · 1 warning',
    );
    assert.equal(
      formatParticipantStatusText({ totalEvents: 10, errorCount: 4, warningCount: 2 }, en),
      '10 events · 4 errors · 2 warnings',
    );
    assert.equal(
      formatParticipantStatusText({ totalEvents: 1, errorCount: 0, warningCount: 0 }, zh),
      '1 条事件',
    );

    assert.equal(
      formatIssuesSummaryText(
        { byKind: { termination: 1, error: 1, warning: 2, inefficiency: 2 } },
        en,
      ),
      '1 Termination · 1 Error · 2 Warnings · 2 Inefficiencies',
    );

    assert.equal(formatTimelineEntriesCount(1, en), '1 entry');
    assert.equal(formatTimelineEntriesCount(5, en), '5 entries');
    assert.equal(formatTimelineEntriesCount(3, zh), '3 条记录');
  });

  it('whitelists invalid enum tokens and colors defensively in direct normalize() calls (R1-02)', () => {
    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Sanitized Direct Input', locale: 'xx', theme: 'bogus' },
      participants: [
        { id: 'a', label: 'A', color: 'red;background-image:url(https://evil.example/x)' },
        { id: 'b', label: 'B', color: '#0ea5e9' },
      ],
      events: [
        {
          id: 'e1',
          from: 'a',
          to: 'b',
          kind: '"><img src=x onerror=alert(1)>',
          style: '" onmouseover="alert(1)',
          display: 'evil',
          status: 'broken',
          label: 'Injected enums',
        },
      ],
    });

    assert.equal(diagram.meta.locale, 'en');
    assert.equal(diagram.meta.theme, 'auto');
    assert.match(diagram.participants[0].color, /^#[0-9a-f]{6}$/i);
    assert.equal(diagram.events[0].kind, 'message');
    assert.equal(diagram.events[0].style, 'default');
    assert.equal(diagram.events[0].display, 'card');
    assert.equal(diagram.events[0].status, 'ok');
  });

  it('normalizes 200,000 events without triggering a call stack overflow (R1-10)', () => {
    const count = 200_000;
    const events = new Array(count);
    for (let i = 0; i < count; i += 1) {
      events[i] = {
        id: `ev-${i}`,
        from: i % 2 === 0 ? 'a' : 'b',
        to: i % 2 === 0 ? 'b' : 'a',
        kind: 'call',
        label: `step ${i}`,
        timestamp: 1_700_000_000_000 + i,
        durationMs: (i % 50) + 1,
      };
    }

    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Scale Stress Test' },
      participants: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      events,
    });

    assert.equal(diagram.events.length, count);
    assert.equal(diagram.stats.eventCount, count);
    assert.equal(diagram.stats.maxDurationMs, 50);
  });

  it('resolves segments cleanly and stably sorts contiguous timestamp runs around untimestamped anchors', () => {
    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Anchored Ordering & Segment' },
      participants: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      segments: [
        { id: 'seg-1', label: 'Checkout Span', owner: 'a', fromEventId: 'e1', toEventId: 'e2' },
      ],
      events: [
        { id: 'e2', from: 'b', to: 'a', kind: 'message', label: 'Later', timestamp: 1_700_000_002_500 },
        { id: 'e1', from: 'a', to: 'b', kind: 'call', label: 'Earlier', timestamp: 1_700_000_001_000 },
        { id: 'e-anchor', from: 'a', to: 'a', kind: 'lifecycle', label: 'Untimestamped anchor' },
        { id: 'e3', from: 'a', to: 'b', kind: 'call', label: 'After anchor', timestamp: 1_700_000_000_500 },
      ],
    });

    assert.deepEqual(
      diagram.events.map((e) => e.id),
      ['e1', 'e2', 'e-anchor', 'e3'],
    );
    assert.equal(diagram.segments.length, 1);
    assert.equal(diagram.segments[0].startIndex, 0);
    assert.equal(diagram.segments[0].endIndex, 1);
  });

  it('forwards locale/theme options in normalize(), formats compound zh durations, and attaches durationMs metadata (C-02)', () => {
    assert.equal(formatDuration(2140, 'en'), '2.14s');
    assert.equal(formatDuration(2140, 'zh'), '2.14秒');
    assert.equal(formatDuration(5000, 'en'), '5s');
    assert.equal(formatDuration(5000, 'zh'), '5秒');
    assert.equal(formatDuration(95000, 'en'), '1m 35s');
    assert.equal(formatDuration(95000, 'zh'), '1分35秒');
    assert.equal(formatDuration(3660000, 'en'), '1h 1m');
    assert.equal(formatDuration(3660000, 'zh'), '1小时1分');
    assert.equal(formatDuration(90000000, 'en'), '1d 1h');
    assert.equal(formatDuration(90000000, 'zh'), '1天1小时');

    const baseSpec = {
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Locale Override Check', locale: 'zh', theme: 'light' },
      participants: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      events: [
        {
          id: 'e1',
          from: 'a',
          to: 'b',
          kind: 'call',
          label: 'Long call',
          status: 'error',
          durationMs: 95000,
          timeline: { include: true },
        },
      ],
    };

    const enDiagram = normalize(baseSpec, { locale: 'en', theme: 'dark' });
    assert.equal(enDiagram.meta.locale, 'en');
    assert.equal(enDiagram.meta.theme, 'dark');
    assert.equal(enDiagram.events[0].durationLabel, '1m 35s');
    assert.equal(enDiagram.issues.groups[0].occurrences[0].durationLabel, '1m 35s');
    assert.equal(enDiagram.timeline[0].durationMs, 95000);
    assert.equal(enDiagram.timeline[0].durationLabel, '1m 35s');
    const enTotalMetric = enDiagram.metrics.find((m) => m.labelKey === 'metricTotalDuration');
    assert.ok(enTotalMetric);
    assert.equal(enTotalMetric.label, 'Total Duration');
    assert.equal(enTotalMetric.value, '1m 35s');
    assert.equal(enTotalMetric.durationMs, 95000);

    const zhDiagram = normalize(baseSpec, { locale: 'zh' });
    assert.equal(zhDiagram.meta.locale, 'zh');
    assert.equal(zhDiagram.events[0].durationLabel, '1分35秒');
    assert.equal(zhDiagram.issues.groups[0].occurrences[0].durationLabel, '1分35秒');
    assert.equal(zhDiagram.timeline[0].durationMs, 95000);
    assert.equal(zhDiagram.timeline[0].durationLabel, '1分35秒');
    const zhTotalMetric = zhDiagram.metrics.find((m) => m.labelKey === 'metricTotalDuration');
    assert.ok(zhTotalMetric);
    assert.equal(zhTotalMetric.label, '总耗时');
    assert.equal(zhTotalMetric.value, '1分35秒');
    assert.equal(zhTotalMetric.durationMs, 95000);
  });

  it('deduplicates bracket vs dot array highlight paths in normalizeIo (C-05)', () => {
    const diagram = normalize({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'IO Highlight Dedup Check' },
      participants: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      events: [
        {
          id: 'e-top-array',
          from: 'a',
          to: 'b',
          kind: 'call',
          label: 'Batch array response',
          detail: {
            io: {
              output: [{ error: 'rate limited' }],
              highlights: [
                { path: '[0].error', reason: true, message: 'Explicit top-level bracket path' },
              ],
            },
          },
        },
        {
          id: 'e-nested-array',
          from: 'a',
          to: 'b',
          kind: 'call',
          label: 'Nested array response',
          detail: {
            io: {
              output: { items: [{ error: 'timeout' }] },
              highlights: [
                { path: 'items[0].error', reason: true, message: 'Explicit nested bracket path' },
              ],
            },
          },
        },
      ],
    });

    const topHighlights = diagram.events[0].detail.io.highlights;
    assert.equal(topHighlights.length, 1);
    assert.equal(topHighlights[0].path, '[0].error');
    assert.equal(topHighlights[0].autoDetected, false);

    const nestedHighlights = diagram.events[1].detail.io.highlights;
    assert.equal(nestedHighlights.length, 1);
    assert.equal(nestedHighlights[0].path, 'items[0].error');
    assert.equal(nestedHighlights[0].autoDetected, false);
  });
});
