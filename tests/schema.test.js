import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  formatValidationErrors,
  isSafeHttpUrl,
  isValidHexColor,
  MAX_EPOCH_MS,
  MAX_EVENTS,
  sanitizeUrl,
  SCHEMA_ENUMS,
  validate,
  validateJson,
} from '../dist/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const EXAMPLES_DIR = path.join(ROOT_DIR, 'examples');
const SHOWCASE_DIR = path.join(ROOT_DIR, 'showcase');
const SCHEMA_PATH = path.join(ROOT_DIR, 'schemas', 'sequence.schema.json');
const VALIDATOR_SRC_PATH = path.join(ROOT_DIR, 'src', 'schema', 'validate.ts');

function createMinimalSpec() {
  return {
    schemaVersion: '1.0',
    diagramType: 'sequence',
    meta: {
      title: 'Minimal Request Flow',
    },
    participants: [
      { id: 'client', label: 'Client' },
      { id: 'server', label: 'Server' },
    ],
    events: [
      {
        id: 'ev-1',
        from: 'client',
        to: 'server',
        kind: 'call',
        label: 'GET /health',
      },
    ],
  };
}

describe('Schema Validation (validate & validateJson)', () => {
  it('accepts a minimal valid specification', () => {
    const res = validate(createMinimalSpec());
    assert.equal(res.valid, true);
    assert.deepEqual(res.errors, []);
  });

  it('validates all 5 bundled example JSON files cleanly with zero warnings', () => {
    const expectedFiles = [
      'cache-fallback-zh.json',
      'cicd-pipeline-failure.json',
      'microservices-incident.json',
      'multi-agent-workflow.json',
      'oauth-webhook-flow.json',
    ];
    const actualFiles = fs.readdirSync(EXAMPLES_DIR).filter((f) => f.endsWith('.json')).sort();
    assert.deepEqual(actualFiles, expectedFiles);

    for (const file of expectedFiles) {
      const fullPath = path.join(EXAMPLES_DIR, file);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const res = validateJson(raw);
      assert.equal(
        res.valid,
        true,
        `Example ${file} failed validation:\n${formatValidationErrors(res.errors)}`,
      );
      assert.deepEqual(res.warnings ?? [], [], `Example ${file} produced unexpected warnings`);
      assert.ok(res.data);
      assert.ok(res.data.participants.length >= 2);
      assert.ok(res.data.events.length >= 1);
    }
  });

  it('validates all 4 real-world showcase JSON files cleanly with zero errors and zero warnings', () => {
    const expectedFiles = [
      'jm-view-server.json',
      'jmcomic-ai.json',
      'jmcomic-apk.json',
      'jmcomic-crawler-python.json',
    ];
    const actualFiles = fs.readdirSync(SHOWCASE_DIR).filter((f) => f.endsWith('.json')).sort();
    assert.deepEqual(actualFiles, expectedFiles);

    for (const file of expectedFiles) {
      const fullPath = path.join(SHOWCASE_DIR, file);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const res = validateJson(raw);
      assert.equal(
        res.valid,
        true,
        `Showcase ${file} failed validateJson:\n${formatValidationErrors(res.errors)}`,
      );
      assert.deepEqual(res.errors, [], `Showcase ${file} returned unexpected errors`);
      assert.deepEqual(res.warnings ?? [], [], `Showcase ${file} produced unexpected warnings`);
      assert.ok(res.data);
      assert.ok(res.data.participants.length >= 2);
      assert.ok(res.data.events.length >= 1);

      const objRes = validate(JSON.parse(raw));
      assert.equal(objRes.valid, true, `Showcase ${file} failed validate()`);
      assert.deepEqual(objRes.errors, []);
      assert.deepEqual(objRes.warnings ?? [], []);
    }
  });

  it('strips leading UTF-8 BOM in validateJson (R1-12)', () => {
    const withBom = `\uFEFF${JSON.stringify(createMinimalSpec())}`;
    const res = validateJson(withBom);
    assert.equal(res.valid, true);
    assert.deepEqual(res.errors, []);
    assert.equal(res.data?.meta.title, 'Minimal Request Flow');
  });

  it('rejects malformed JSON with E_INVALID_JSON', () => {
    const res = validateJson('{ "schemaVersion": "1.0", broken');
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 1);
    assert.equal(res.errors[0].code, 'E_INVALID_JSON');
    assert.equal(res.errors[0].path, '/');
  });

  it('rejects missing required fields with E_REQUIRED and stable paths', () => {
    const res = validate({});
    assert.equal(res.valid, false);
    const byPath = new Map(res.errors.map((e) => [e.path, e.code]));
    assert.equal(byPath.get('/schemaVersion'), 'E_REQUIRED');
    assert.equal(byPath.get('/diagramType'), 'E_REQUIRED');
    assert.equal(byPath.get('/meta'), 'E_REQUIRED');
    assert.equal(byPath.get('/participants'), 'E_REQUIRED');
    assert.equal(byPath.get('/events'), 'E_REQUIRED');
  });

  it('rejects unknown properties across root, meta, participants, events, and detail', () => {
    const spec = createMinimalSpec();
    spec.extraRoot = true;
    spec.meta.unknownMeta = 'nope';
    spec.participants[0].extraActor = 123;
    spec.events[0].unknownEvent = 'bad';
    spec.events[0].detail = { unknownDetail: 'bad' };

    const res = validate(spec);
    assert.equal(res.valid, false);
    const unknownPaths = res.errors
      .filter((e) => e.code === 'E_UNKNOWN_PROP')
      .map((e) => e.path);

    assert.ok(unknownPaths.includes('/extraRoot'));
    assert.ok(unknownPaths.includes('/meta/unknownMeta'));
    assert.ok(unknownPaths.includes('/participants/0/extraActor'));
    assert.ok(unknownPaths.includes('/events/0/unknownEvent'));
    assert.ok(unknownPaths.includes('/events/0/detail/unknownDetail'));
  });

  it('rejects fewer than 2 participants and invalid enum values', () => {
    const spec = createMinimalSpec();
    spec.participants = [{ id: 'only-one', label: 'Solo' }];
    spec.meta.locale = 'fr';
    spec.meta.theme = 'neon';
    spec.events[0].kind = 'rpc';
    spec.events[0].status = 'broken';

    const res = validate(spec);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.path === '/participants'));
    assert.ok(res.errors.some((e) => e.path === '/meta/locale' && e.code === 'E_INVALID_ENUM'));
    assert.ok(res.errors.some((e) => e.path === '/meta/theme' && e.code === 'E_INVALID_ENUM'));
    assert.ok(res.errors.some((e) => e.path === '/events/0/kind' && e.code === 'E_INVALID_ENUM'));
    assert.ok(res.errors.some((e) => e.path === '/events/0/status' && e.code === 'E_INVALID_ENUM'));
  });

  it('rejects broken participant, segment, and event references with E_REF_NOT_FOUND', () => {
    const spec = createMinimalSpec();
    spec.segments = [
      {
        id: 'seg-1',
        label: 'Phase 1',
        owner: 'ghost-owner',
        fromEventId: 'missing-start',
        toEventId: 'missing-end',
      },
    ];
    spec.events.push({
      id: 'ev-2',
      from: 'client',
      to: 'ghost-target',
      kind: 'message',
      label: 'Bad target',
      segmentId: 'missing-seg',
    });
    spec.issues = [
      {
        id: 'iss-1',
        kind: 'error',
        source: 'gateway',
        message: 'Failure',
        eventId: 'missing-event',
      },
    ];

    const res = validate(spec);
    assert.equal(res.valid, false);
    const refErrors = res.errors.filter((e) => e.code === 'E_REF_NOT_FOUND').map((e) => e.path);
    assert.ok(refErrors.includes('/segments/0/owner'));
    assert.ok(refErrors.includes('/segments/0/fromEventId'));
    assert.ok(refErrors.includes('/segments/0/toEventId'));
    assert.ok(refErrors.includes('/events/1/to'));
    assert.ok(refErrors.includes('/events/1/segmentId'));
    assert.ok(refErrors.includes('/issues/0/eventId'));
  });

  it('rejects duplicate IDs for participants, segments, events, and issues', () => {
    const spec = createMinimalSpec();
    spec.participants.push({ id: 'client', label: 'Duplicate Client' });
    spec.segments = [
      { id: 'seg-dup', label: 'S1', eventIds: ['ev-1'] },
      { id: 'seg-dup', label: 'S2', eventIds: ['ev-1'] },
    ];
    spec.events.push({
      id: 'ev-1',
      from: 'server',
      to: 'client',
      kind: 'message',
      label: 'Dup event',
    });
    spec.issues = [
      { id: 'iss-dup', kind: 'warning', source: 'srv', message: 'A' },
      { id: 'iss-dup', kind: 'warning', source: 'srv', message: 'B' },
    ];

    const res = validate(spec);
    assert.equal(res.valid, false);
    const dupPaths = res.errors.filter((e) => e.code === 'E_DUPLICATE_ID').map((e) => e.path);
    assert.ok(dupPaths.includes('/participants/2/id'));
    assert.ok(dupPaths.includes('/segments/1/id'));
    assert.ok(dupPaths.includes('/events/1/id'));
    assert.ok(dupPaths.includes('/issues/1/id'));
  });

  it('rejects unsafe URLs (javascript:, data:, file:, uppercase/whitespace, embedded credentials)', () => {
    const spec = createMinimalSpec();
    spec.header = {
      identities: [
        { label: 'Bad Link', value: 'x', href: 'javascript:alert(1)' },
        { label: 'Creds', value: 'y', relatedHref: 'https://user:pass@example.com/trace' },
      ],
      links: [
        { label: 'Data', href: 'data:text/html,<script>alert(1)</script>' },
        { label: 'Trimmed', href: ' https://example.com/space ' },
      ],
    };
    spec.events[0].thumbnails = [{ url: 'file:///etc/passwd', alt: 'bad' }];
    spec.events[0].detail = {
      links: [{ label: 'VB', href: 'vbscript:msgbox(1)' }],
    };

    const res = validate(spec);
    assert.equal(res.valid, false);
    const urlErrors = res.errors.filter((e) => e.code === 'E_URL_PROTOCOL').map((e) => e.path);
    assert.ok(urlErrors.includes('/header/identities/0/href'));
    assert.ok(urlErrors.includes('/header/identities/1/relatedHref'));
    assert.ok(urlErrors.includes('/header/links/0/href'));
    assert.ok(urlErrors.includes('/header/links/1/href'));
    assert.ok(urlErrors.includes('/events/0/thumbnails/0/url'));
    assert.ok(urlErrors.includes('/events/0/detail/links/0/href'));

    assert.equal(isSafeHttpUrl('https://example.com/docs'), true);
    assert.equal(isSafeHttpUrl('http://example.com/trace'), true);
    assert.equal(isSafeHttpUrl('HTTPS://example.com/upper'), false);
    assert.equal(isSafeHttpUrl('https://example.com\\backslash'), false);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('data:image/svg+xml;base64,abc'), false);
    assert.equal(sanitizeUrl('javascript:void(0)'), undefined);
    assert.equal(sanitizeUrl('https://example.com/ok'), 'https://example.com/ok');
  });

  it('enforces timestamp overflow cap, strict ISO-8601 parsing, and epoch-seconds warning (R1-08, R1-09)', () => {
    const overflowSpec = createMinimalSpec();
    overflowSpec.events[0].timestamp = MAX_EPOCH_MS + 1;
    const overflowRes = validate(overflowSpec);
    assert.equal(overflowRes.valid, false);
    assert.ok(
      overflowRes.errors.some(
        (e) => e.path === '/events/0/timestamp' && e.code === 'E_INVALID_FORMAT',
      ),
    );

    // Lenient non-ISO dates must be rejected
    for (const badIso of ['2026/01/15', 'Jan 15 2026', '2026-02-30T10:00:00Z', '1700000000000']) {
      const s = createMinimalSpec();
      s.events[0].timestamp = badIso;
      const r = validate(s);
      assert.equal(r.valid, false, `Expected strict ISO rejection for "${badIso}"`);
      assert.ok(r.errors.some((e) => e.path === '/events/0/timestamp' && e.code === 'E_INVALID_FORMAT'));
    }

    // Offsetless valid ISO-8601 and years 0000..0099 are accepted (R1-09, R2-13)
    for (const validIso of ['2026-04-01T12:30:00', '0050-01-01', '0000-02-29']) {
      const s = createMinimalSpec();
      s.events[0].timestamp = validIso;
      assert.equal(validate(s).valid, true, `Expected valid ISO "${validIso}"`);
    }
    const nonLeap0001 = createMinimalSpec();
    nonLeap0001.events[0].timestamp = '0001-02-29';
    assert.equal(validate(nonLeap0001).valid, false);

    // Epoch-seconds numeric timestamp emits W_EPOCH_SECONDS warning
    const epochSec = createMinimalSpec();
    epochSec.events[0].timestamp = 1_700_000_000;
    const secRes = validate(epochSec);
    assert.equal(secRes.valid, true);
    assert.ok(
      (secRes.warnings ?? []).some(
        (w) => w.code === 'W_EPOCH_SECONDS' && w.path === '/events/0/timestamp',
      ),
    );
  });

  it('rejects empty and non-contiguous segments and warns on crossing overlaps (R1-11)', () => {
    // 1. Empty segment (no eventIds, no from/to, no event.segmentId)
    const emptySeg = createMinimalSpec();
    emptySeg.segments = [{ id: 'seg-empty', label: 'No Members' }];
    const emptyRes = validate(emptySeg);
    assert.equal(emptyRes.valid, false);
    assert.ok(
      emptyRes.errors.some((e) => e.path === '/segments/0' && e.code === 'E_INVALID_FORMAT'),
    );

    // 2. Non-contiguous eventIds (skips ev-2)
    const nonContig = createMinimalSpec();
    nonContig.events.push(
      { id: 'ev-2', from: 'server', to: 'client', kind: 'message', label: 'Middle' },
      { id: 'ev-3', from: 'client', to: 'server', kind: 'call', label: 'End' },
    );
    nonContig.segments = [{ id: 'seg-gap', label: 'Gap Segment', eventIds: ['ev-1', 'ev-3'] }];
    const gapRes = validate(nonContig);
    assert.equal(gapRes.valid, false);
    assert.ok(
      gapRes.errors.some((e) => e.path === '/segments/0' && e.code === 'E_INVALID_FORMAT'),
    );

    // 3. Crossing partial overlap emits W_SEGMENT_OVERLAP warning
    const overlap = createMinimalSpec();
    overlap.events.push(
      { id: 'ev-2', from: 'server', to: 'client', kind: 'message', label: 'Middle' },
      { id: 'ev-3', from: 'client', to: 'server', kind: 'call', label: 'End' },
    );
    overlap.segments = [
      { id: 'seg-a', label: 'First', fromEventId: 'ev-1', toEventId: 'ev-2' },
      { id: 'seg-b', label: 'Second', fromEventId: 'ev-2', toEventId: 'ev-3' },
    ];
    const ovRes = validate(overlap);
    assert.equal(ovRes.valid, true);
    assert.ok((ovRes.warnings ?? []).some((w) => w.code === 'W_SEGMENT_OVERLAP'));
  });

  it('rejects specs exceeding MAX_EVENTS cleanly (R1-10)', () => {
    const spec = createMinimalSpec();
    const events = [];
    for (let i = 0; i <= MAX_EVENTS; i += 1) {
      events.push({
        id: `ev-${i}`,
        from: 'client',
        to: 'server',
        kind: 'call',
        label: `Call ${i}`,
      });
    }
    spec.events = events;
    const res = validate(spec);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.path === '/events'));
  });

  it('validates hex colors, non-primitive highlight rejection, and formats validation errors', () => {
    assert.equal(isValidHexColor('#0ea5e9'), true);
    assert.equal(isValidHexColor('#fff'), true);
    assert.equal(isValidHexColor(' #fff '), false);
    assert.equal(isValidHexColor('red'), false);
    assert.equal(isValidHexColor('#12345'), false);

    const spec = createMinimalSpec();
    spec.participants[0].color = 'not-a-color';
    spec.events[0].detail = {
      io: {
        output: { err: { nested: 1 } },
        highlights: [{ path: 'err', value: { nested: 1 } }],
      },
    };
    const res = validate(spec);
    assert.equal(res.valid, false);
    assert.ok(
      res.errors.some((e) => e.path === '/participants/0/color' && e.code === 'E_INVALID_FORMAT'),
    );
    assert.ok(
      res.errors.some(
        (e) =>
          e.path === '/events/0/detail/io/highlights/0/value' && e.code === 'E_INVALID_TYPE',
      ),
    );

    const formatted = formatValidationErrors(res.errors);
    assert.match(formatted, /E_INVALID_FORMAT/);
    assert.match(formatted, /\/participants\/0\/color/);
  });

  it('enforces 100% schema <-> validator property and enum parity (R1-17, R1-24)', () => {
    const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
    const validatorSrc = fs.readFileSync(VALIDATOR_SRC_PATH, 'utf8');

    // Parse all *_PROPS = new Set([...]) declarations from src/schema/validate.ts
    const propSets = new Map();
    const setRe = /const\s+([A-Z0-9_]+_PROPS)\s*=\s*new Set\(\[([\s\S]*?)\]\);/g;
    let m;
    while ((m = setRe.exec(validatorSrc)) !== null) {
      const keys = [...m[2].matchAll(/'([^']+)'/g)].map((k) => k[1]).sort();
      propSets.set(m[1], keys);
    }

    const schemaToValidatorMap = {
      __ROOT__: 'ROOT_PROPS',
      meta: 'META_PROPS',
      header: 'HEADER_PROPS',
      identity: 'IDENTITY_PROPS',
      headerLink: 'HEADER_LINK_PROPS',
      verdict: 'VERDICT_PROPS',
      metric: 'METRIC_PROPS',
      participant: 'PARTICIPANT_PROPS',
      segment: 'SEGMENT_PROPS',
      segmentLink: 'SEGMENT_LINK_PROPS',
      event: 'EVENT_PROPS',
      badge: 'BADGE_PROPS',
      image: 'IMAGE_PROPS',
      timelineConfig: 'TIMELINE_PROPS',
      eventDetail: 'DETAIL_PROPS',
      detailQuote: 'QUOTE_PROPS',
      detailTermination: 'TERMINATION_PROPS',
      detailField: 'FIELD_PROPS',
      detailStep: 'STEP_PROPS',
      detailStepItem: 'STEP_ITEM_PROPS',
      detailIo: 'IO_PROPS',
      ioHighlight: 'IO_HIGHLIGHT_PROPS',
      detailCallout: 'CALLOUT_PROPS',
      detailRaw: 'RAW_PROPS',
      detailLink: 'DETAIL_LINK_PROPS',
      issue: 'ISSUE_PROPS',
    };

    // Every object definition with `properties` in schema must be mapped and match 1-to-1
    const defsWithProps = Object.entries(schema.$defs)
      .filter(([, def]) => def && typeof def === 'object' && def.properties)
      .map(([name]) => name)
      .sort();
    const mappedDefs = Object.keys(schemaToValidatorMap)
      .filter((k) => k !== '__ROOT__')
      .sort();
    assert.deepEqual(defsWithProps, mappedDefs, 'Unmapped object $def in sequence.schema.json');

    // Verify exact key parity for root + every $def
    assert.deepEqual(
      Object.keys(schema.properties).sort(),
      propSets.get(schemaToValidatorMap.__ROOT__),
      'Root schema properties mismatch ROOT_PROPS',
    );
    for (const defName of defsWithProps) {
      const schemaKeys = Object.keys(schema.$defs[defName].properties).sort();
      const valKeys = propSets.get(schemaToValidatorMap[defName]);
      assert.deepEqual(
        schemaKeys,
        valKeys,
        `Property mismatch for $defs.${defName} vs ${schemaToValidatorMap[defName]}`,
      );
    }

    // Verify every schema enum (both top-level $defs enums and inline property enums) matches SCHEMA_ENUMS 1-to-1
    const schemaEnums = {
      locale: schema.$defs.locale.enum,
      theme: schema.$defs.theme.enum,
      tone: schema.$defs.tone.enum,
      headerLinkIcon: schema.$defs.headerLink.properties.icon.enum,
      eventKind: schema.$defs.event.properties.kind.enum,
      eventStyle: schema.$defs.event.properties.style.enum,
      eventDisplay: schema.$defs.event.properties.display.enum,
      eventStatus: schema.$defs.event.properties.status.enum,
      badgeIcon: schema.$defs.badge.properties.icon.enum,
      timelineRole: schema.$defs.timelineConfig.properties.role.enum,
      stepKind: schema.$defs.detailStep.properties.kind.enum,
      issueKind: schema.$defs.issue.properties.kind.enum,
    };
    assert.deepEqual(
      Object.keys(schemaEnums).sort(),
      Object.keys(SCHEMA_ENUMS).sort(),
      'Enum sets mismatch schema definitions',
    );
    for (const [enumName, values] of Object.entries(schemaEnums)) {
      assert.deepEqual(
        [...values].sort(),
        [...SCHEMA_ENUMS[enumName]].sort(),
        `Enum values mismatch for ${enumName}`,
      );
    }

    // Verify shared numeric bounds
    assert.equal(schema.properties.events.maxItems, MAX_EVENTS);
    const tsNumberBranch = schema.$defs.timestamp.oneOf.find((b) => b.type === 'number');
    assert.equal(tsNumberBranch.maximum, MAX_EPOCH_MS);
  });
});
