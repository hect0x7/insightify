import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compile, MESSAGES, normalize, renderHtml } from '../dist/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXAMPLES_DIR = path.resolve(__dirname, '..', 'examples');
const SHOWCASE_DIR = path.resolve(__dirname, '..', 'showcase');

function createXssPayloadSpec() {
  const payload = '</script><img src=x onerror="alert(1)"><script>alert(2)</script>';
  return {
    schemaVersion: '1.0',
    diagramType: 'sequence',
    meta: {
      title: `Title ${payload}`,
      subtitle: `Subtitle ${payload}`,
      source: `src ${payload}`,
      tags: ['safe', payload],
    },
    header: {
      identities: [
        {
          label: `ID ${payload}`,
          value: `val ${payload}`,
          href: 'https://example.com/safe',
          copyable: true,
        },
      ],
      links: [{ label: `Link ${payload}`, href: 'https://example.com/logs', icon: 'logs' }],
      verdict: {
        label: `Verdict ${payload}`,
        category: payload,
        status: 'ERROR',
        tone: 'error',
        summary: `Summary ${payload}`,
      },
    },
    participants: [
      { id: 'p1', label: `Actor 1 ${payload}`, sublabel: payload },
      { id: 'p2', label: `Actor 2 ${payload}` },
    ],
    events: [
      {
        id: 'ev-xss',
        from: 'p1',
        to: 'p2',
        kind: 'call',
        label: `Call ${payload}`,
        summary: `Sum ${payload}`,
        status: 'error',
        badges: [{ text: payload, tone: 'error', tooltip: payload }],
        detail: {
          heading: payload,
          description: payload,
          quote: { label: payload, text: payload },
          fields: [{ label: payload, value: payload }],
          markdown: `### Heading ${payload}\n- **bold** \`code\` ${payload}`,
          callout: { title: payload, body: payload, tone: 'warning' },
          io: {
            input: { attack: payload },
            output: { ok: false, errorMessage: payload },
          },
          raw: { label: payload, content: { html: payload } },
          links: [{ label: payload, href: 'https://example.com/detail' }],
        },
      },
    ],
  };
}

describe('Renderer, Security & i18n Integrity', () => {
  it('maintains 100% key parity between en and zh message dictionaries', () => {
    const enKeys = Object.keys(MESSAGES.en).sort();
    const zhKeys = Object.keys(MESSAGES.zh).sort();
    assert.deepEqual(enKeys, zhKeys);
    assert.ok(enKeys.length >= 90);
    for (const key of enKeys) {
      assert.equal(typeof MESSAGES.en[key], 'string');
      assert.equal(typeof MESSAGES.zh[key], 'string');
      if (key !== 'unitCount') {
        assert.ok(MESSAGES.en[key].length > 0, `Empty en message for ${key}`);
      }
      assert.ok(MESSAGES.zh[key].length > 0, `Empty zh message for ${key}`);
    }
  });

  it('neutralizes XSS payloads, preserves single <script> boundary, and avoids innerHTML', () => {
    const spec = createXssPayloadSpec();
    const compiled = compile(spec);
    assert.equal(compiled.valid, true);
    const html = compiled.html;

    const openScripts = html.match(/<script\b/gi) ?? [];
    const closeScripts = html.match(/<\/script>/gi) ?? [];
    assert.equal(openScripts.length, 1);
    assert.equal(closeScripts.length, 1);

    assert.equal(html.includes('<img src=x onerror='), false);
    assert.equal(html.includes('<script>alert(2)'), false);

    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch);
    const clientJs = scriptMatch[1];
    assert.doesNotThrow(() => new Function(clientJs));
    assert.equal(/\.innerHTML\b/.test(clientJs), false, 'Client script must not use innerHTML');
  });

  it('blocks direct-API enum class injection and color CSS beacon injection (R1-02)', () => {
    const hostileSpec = {
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Direct API Injection Probe' },
      participants: [
        { id: 'a', label: 'A', color: 'red;background-image:url(https://evil.example/p)' },
        { id: 'b', label: 'B', color: '#0ea5e9' },
      ],
      events: [
        {
          id: 'e1',
          from: 'a',
          to: 'b',
          kind: 'call',
          style: '"><img src=x onerror=alert(1)>',
          status: 'ok" onclick="alert(1)',
          label: 'Probe',
        },
      ],
    };

    // 1. Direct renderHtml(normalize(spec))
    const normalized = normalize(hostileSpec);
    const html1 = renderHtml(normalized);
    assert.equal(html1.includes('<img src=x onerror='), false);
    assert.equal(html1.includes('onclick="alert(1)"'), false);
    assert.equal(html1.includes('background-image:url('), false);

    // 2. Post-mutation NormalizedDiagram passed straight into renderHtml(diagram)
    const mutated = structuredClone(normalized);
    mutated.participants[0].color = 'blue;background-image:url(https://evil.example/mut)';
    mutated.events[0].color = 'green;background-image:url(https://evil.example/ev)';
    mutated.events[0].style = '"><svg onload=alert(1)>';
    mutated.events[0].kind = 'call" data-pwn="1';
    mutated.events[0].status = 'error" onmouseover="alert(1)';

    const html2 = renderHtml(mutated);
    assert.equal(html2.includes('<svg onload=alert(1)>'), false);
    assert.equal(html2.includes('data-pwn="1"'), false);
    assert.equal(html2.includes('onmouseover="alert(1)"'), false);
    assert.equal(html2.includes('background-image:url('), false);
  });

  it('defensively strips javascript: URLs even if normalize/renderHtml is called directly', () => {
    const spec = createXssPayloadSpec();
    spec.header.links.push({ label: 'Evil', href: 'javascript:alert(1)' });
    const diagram = normalize(spec);
    const html = renderHtml(diagram);
    assert.equal(/href\s*=\s*["']\s*javascript:/i.test(html), false);
  });

  it('captures PRISTINE_HTML snapshot and enforces strict postMessage targetOrigin/source checks (R1-04, R1-05)', () => {
    const raw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');

    // Without parentOrigin, bridge is disabled and zero '*' postMessage calls exist
    const standalone = compile(raw, { embedded: false });
    assert.equal(standalone.valid, true);
    const scriptStandalone = standalone.html.match(/<script>([\s\S]*?)<\/script>/)[1];
    assert.match(scriptStandalone, /const PRISTINE_HTML\s*=/);
    assert.equal(/postMessage\([^)]*['"]\*['"]\s*\)/.test(scriptStandalone), false);
    assert.match(scriptStandalone, /"parentOrigin":""/);

    // With embedded + valid parentOrigin, exact origin is wired and inbound checks ev.source + ev.origin
    const embeddedBridge = compile(raw, {
      embedded: true,
      parentOrigin: 'https://host.example.com/nested/path?x=1',
    });
    assert.equal(embeddedBridge.valid, true);
    const scriptBridge = embeddedBridge.html.match(/<script>([\s\S]*?)<\/script>/)[1];
    assert.match(scriptBridge, /"parentOrigin":"https:\/\/host\.example\.com"/);
    assert.match(scriptBridge, /ev\.source\s*!==\s*window\.parent/);
    assert.match(scriptBridge, /ev\.origin\s*!==\s*DATA\.parentOrigin/);
    assert.equal(/postMessage\([^)]*['"]\*['"]\s*\)/.test(scriptBridge), false);

    // Unsafe parentOrigin (javascript: or credentials) is stripped to ""
    const badOrigin = compile(raw, {
      embedded: true,
      parentOrigin: 'javascript:alert(1)',
    });
    assert.equal(badOrigin.valid, true);
    assert.match(badOrigin.html, /"parentOrigin":""/);
  });

  it('supports standalone vs embedded modes, static mode, accessible SVG role, and bilingual options', () => {
    const raw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');

    const standalone = compile(raw, { locale: 'en', theme: 'light' });
    assert.equal(standalone.valid, true);
    assert.match(standalone.html, /<html lang="en" data-theme="light" data-skin="clean">/);
    assert.match(standalone.html, /<body class="is-standalone">/);
    assert.match(standalone.html, /<header class="ins-header">/);
    assert.match(standalone.html, /<footer class="ins-footer">/);
    assert.match(standalone.html, /<meta name="color-scheme" content="only light" \/>/);
    assert.match(standalone.html, /<link rel="icon" type="image\/svg\+xml"/);
    assert.match(standalone.html, /<svg[^>]+role="group"/);
    assert.match(standalone.html, /id="ins-canvas" class="ins-canvas" style="width:\d+px"/);
    assert.ok(standalone.html.includes(MESSAGES.en.downloadHtml));

    // Embeds both en and zh UI dictionaries for live language toggling
    assert.ok(standalone.html.includes(JSON.stringify(MESSAGES.en.timelineButton)));
    assert.ok(standalone.html.includes(JSON.stringify(MESSAGES.zh.timelineButton)));

    const zhDark = compile(raw, { locale: 'zh', theme: 'dark', skin: 'studio' });
    assert.equal(zhDark.valid, true);
    assert.match(zhDark.html, /<html lang="zh-CN" data-theme="dark" data-skin="studio">/);
    assert.ok(zhDark.html.includes(MESSAGES.zh.downloadHtml));

    const embedded = compile(raw, { embedded: true });
    assert.equal(embedded.valid, true);
    assert.match(embedded.html, /<body class="is-embedded">/);
    assert.equal(embedded.html.includes('<header class="ins-header">'), false);
    assert.equal(embedded.html.includes('<footer class="ins-footer">'), false);

    const staticHtml = compile(raw, { interactive: false });
    assert.equal(staticHtml.valid, true);
    assert.equal(/<script\b/i.test(staticHtml.html), false);
    assert.equal(staticHtml.html.includes('<dialog'), false);
  });

  it('produces 100% self-contained offline HTML across all 5 bundled examples including minimal zh auto-metrics', () => {
    const files = fs.readdirSync(EXAMPLES_DIR).filter((f) => f.endsWith('.json')).sort();
    assert.equal(files.length, 5);

    for (const file of files) {
      const raw = fs.readFileSync(path.join(EXAMPLES_DIR, file), 'utf8');
      const compiled = compile(raw);
      assert.equal(compiled.valid, true, `Compile failed for ${file}`);
      const html = compiled.html;

      assert.equal(/<script[^>]+src=/i.test(html), false, `${file} has external script`);
      assert.equal(/<link[^>]+rel=["']stylesheet["']/i.test(html), false, `${file} has external stylesheet`);
      assert.equal(/@import\s+url\(/i.test(html), false, `${file} has CSS @import`);
      assert.ok(html.includes('<svg'), `${file} missing rendered SVG`);
      assert.ok(html.includes('prefers-color-scheme: dark'), `${file} missing dark mode CSS`);
    }

    // Verify new minimal Chinese epoch-ms example auto-derives zh KPI metrics cleanly
    const zhRaw = fs.readFileSync(path.join(EXAMPLES_DIR, 'cache-fallback-zh.json'), 'utf8');
    const zhCompiled = compile(zhRaw);
    assert.equal(zhCompiled.valid, true);
    assert.equal(zhCompiled.diagram.meta.locale, 'zh');
    assert.ok(zhCompiled.diagram.metrics.every((m) => m.autoDerived));
    assert.match(zhCompiled.html, /<html lang="zh-CN"/);
    // R2-01: Chinese Ctrl+滚轮 wraps cleanly in <kbd>
    assert.ok(zhCompiled.html.includes('<kbd>Ctrl+滚轮</kbd>'));
  });

  it('guards direct-API prototype keys, invalid locale/theme/badge icon, and sizes dot pills cleanly (R2-02, R2-04, R2-07)', () => {
    const raw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');
    // R2-07: hostile locale/theme/skin options fall back without throwing
    const safeOpt = compile(raw, { locale: '__proto__', theme: 'constructor', skin: 'constructor' });
    assert.equal(safeOpt.valid, true);
    assert.match(safeOpt.html, /<html lang="en" data-theme="auto" data-skin="clean">/);
    // R2-02: meta pill colon stays inside .ins-meta-key
    assert.ok(safeOpt.html.includes('class="ins-meta-key"'));
    // R2-04: dot pill renders full label without truncation
    assert.ok(safeOpt.html.includes('POST /v2/checkout accepted (client deadline 15s)'));

    // R2-07: prototype labelKey and invalid badge icon do not leak function source or "undefined"
    const diagram = structuredClone(safeOpt.diagram);
    diagram.metrics[0].labelKey = 'constructor';
    diagram.events[0].badges = [{ text: 'Custom', tone: 'info', icon: 'bogus-icon' }];
    const rendered = renderHtml(diagram);
    assert.equal(rendered.includes('function Object()'), false);
    assert.equal(rendered.includes('>undefined<'), false);
  });

  it('renders ultra-clean 2-row top chrome, context/shortcuts popovers, right-side timeline drawer, and equal-height IO panes across standalone, embedded, and minimal specs', () => {
    const raw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');
    const standalone = compile(raw, { locale: 'en', theme: 'light' });
    assert.equal(standalone.valid, true);
    const html = standalone.html;

    // Row 1: Single-line masthead with brand mark + calm tools (Timeline, Context, Settings, calm Export)
    const headerMatch = html.match(/<header class="ins-header">[\s\S]*?<\/header>/);
    assert.ok(headerMatch, 'Missing .ins-header');
    const headerHtml = headerMatch[0];
    assert.ok(headerHtml.includes('class="ins-brand-mark"'));
    assert.ok(headerHtml.includes('class="ins-header-tools"'));
    assert.ok(headerHtml.includes('id="ins-timeline-btn"'));
    assert.ok(headerHtml.includes('id="ins-context-btn"'));
    assert.ok(headerHtml.includes('id="ins-settings-btn"'));
    assert.ok(headerHtml.includes('id="ins-download-btn"'));
    assert.equal(headerHtml.includes('id="ins-lang-toggle"'), false);
    assert.equal(headerHtml.includes('id="ins-theme-toggle"'), false);
    // Decluttered: old multi-band chrome rows removed from header & summary
    assert.equal(html.includes('class="ins-meta-strip"'), false);
    assert.equal(html.includes('class="ins-context-bar"'), false);
    assert.equal(html.includes('class="ins-summary-card"'), false);

    // Row 2 + Canvas: Unified .ins-surface directly contains .ins-overview + .ins-toolbar + #ins-panel
    const surfaceMatch = html.match(/<section class="ins-surface">[\s\S]*?(?=<footer class="ins-footer">|<\/main>)/);
    assert.ok(surfaceMatch, 'Missing unified .ins-surface');
    const surfaceHtml = surfaceMatch[0];
    assert.ok(surfaceHtml.includes('class="ins-overview"'));
    assert.ok(surfaceHtml.includes('class="ins-overview-kpis"'));
    assert.ok(surfaceHtml.includes('class="ins-overview-right"'));
    assert.ok(surfaceHtml.includes('class="ins-verdict-status'));
    assert.ok(surfaceHtml.includes('id="ins-verdict-help"'));
    assert.ok(surfaceHtml.includes('id="ins-issues-btn"'));
    assert.ok(surfaceHtml.includes('class="ins-toolbar"'));
    assert.ok(surfaceHtml.includes('id="ins-search-nav" class="ins-search-nav" hidden'));
    assert.ok(surfaceHtml.includes('id="ins-shortcuts-btn"'));
    assert.ok(surfaceHtml.includes('id="ins-panel"'));

    // Context popover holds metadata, copyable identities, external links, and #tags
    const contextPopoverMatch = html.match(/<div id="ins-context-popover"[\s\S]*?<\/div>\s*<div id="ins-settings-popover"/);
    assert.ok(contextPopoverMatch, 'Missing #ins-context-popover');
    const contextHtml = contextPopoverMatch[0];
    assert.ok(contextHtml.includes('class="ins-meta-key"'));
    assert.ok(contextHtml.includes('class="ins-identity-value"'));
    assert.ok(contextHtml.includes('class="ins-ext-arrow"'));
    assert.ok(contextHtml.includes('class="ins-tag-pill">#'));

    // Unified settings popover holds Style (Clean/Studio), Theme (Auto/Light/Dark), and Language (English/简体中文)
    const settingsPopoverMatch = html.match(/<div id="ins-settings-popover"[\s\S]*?<\/div>\s*<div id="ins-shortcuts-popover"/);
    assert.ok(settingsPopoverMatch, 'Missing #ins-settings-popover');
    const settingsHtml = settingsPopoverMatch[0];
    assert.ok(settingsHtml.includes('data-set-skin="clean"'));
    assert.ok(settingsHtml.includes('data-set-skin="studio"'));
    assert.ok(settingsHtml.includes('data-set-theme="auto"'));
    assert.ok(settingsHtml.includes('data-set-theme="light"'));
    assert.ok(settingsHtml.includes('data-set-theme="dark"'));
    assert.ok(settingsHtml.includes('data-set-locale="en"'));
    assert.ok(settingsHtml.includes('data-set-locale="zh"'));

    // Shortcuts popover holds keyboard shortcuts cleanly off the toolbar
    const shortcutsPopoverMatch = html.match(/<div id="ins-shortcuts-popover"[\s\S]*?<\/div>\s*<div id="ins-verdict-popover"/);
    assert.ok(shortcutsPopoverMatch, 'Missing #ins-shortcuts-popover');
    assert.ok(shortcutsPopoverMatch[0].includes('<kbd>Ctrl+Wheel</kbd>'));

    // Single #ins-timeline-btn and #ins-context-btn across the whole document
    assert.equal((html.match(/id="ins-timeline-btn"/g) ?? []).length, 1);
    assert.equal((html.match(/id="ins-context-btn"/g) ?? []).length, 1);

    // Embedded mode omits masthead/footer, keeps .ins-overview + .ins-toolbar with single Timeline & Context buttons
    const embedded = compile(raw, { embedded: true });
    assert.equal(embedded.valid, true);
    assert.equal(embedded.html.includes('<header class="ins-header">'), false);
    assert.equal(embedded.html.includes('<footer class="ins-footer">'), false);
    assert.ok(embedded.html.includes('class="ins-overview"'));
    assert.ok(embedded.html.includes('class="ins-toolbar"'));
    assert.equal((embedded.html.match(/id="ins-timeline-btn"/g) ?? []).length, 1);
    assert.equal((embedded.html.match(/id="ins-context-btn"/g) ?? []).length, 1);
    assert.ok(embedded.html.includes('id="ins-context-popover"'));

    // Minimal spec with no metadata/identities/links/tags/timeline omits #ins-context-btn, #ins-context-popover, and #ins-timeline-btn
    const minimal = compile({
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Minimal Layout' },
      participants: [
        { id: 'a', label: 'Client' },
        { id: 'b', label: 'API' },
      ],
      events: [
        {
          id: 'e1',
          from: 'a',
          to: 'b',
          kind: 'call',
          label: 'GET /ping',
          timeline: { include: false },
        },
      ],
    });
    assert.equal(minimal.valid, true);
    assert.ok(minimal.html.includes('class="ins-overview-kpis"'));
    assert.equal(minimal.html.includes('id="ins-context-btn"'), false);
    assert.equal(minimal.html.includes('id="ins-context-popover"'), false);
    assert.equal(minimal.html.includes('id="ins-timeline-btn"'), false);

    // Right-side slide-over Timeline drawer, equal-height IO panes, static issues button & accessibility assertions
    assert.equal(html.includes('<div class="ins-util-group" role="group">'), false);
    assert.ok(html.includes('.ins-issues-btn:disabled'));
    assert.ok(html.includes('a.ins-identity-value:focus-visible'));
    assert.ok(html.includes('.detail-dialog.has-io'));
    assert.ok(html.includes('"has-io"'));
    assert.match(html, /\.detail-io\s*\{[^}]*align-items:\s*stretch;/);
    assert.match(html, /\.detail-io-pane\s*\{[^}]*flex-direction:\s*column;/);
    assert.match(html, /\.detail-io \.detail-pre\s*\{[^}]*flex:\s*1 1 auto;/);
    assert.match(html, /\.ins-timeline-dialog\s*\{[^}]*height:\s*100dvh;[^}]*margin:\s*0 0 0 auto;/);
    assert.ok(html.includes('.ins-issues-body.has-more-below .ins-scroll-fade'));
  });

  it('renders unified #ins-settings-popover with accessible radio states for skin, theme, and locale (O1-08)', () => {
    const raw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');

    const cases = [
      { locale: 'en', theme: 'auto', skin: 'clean' },
      { locale: 'en', theme: 'light', skin: 'studio' },
      { locale: 'zh', theme: 'dark', skin: 'clean' },
    ];

    for (const { locale, theme, skin } of cases) {
      const compiled = compile(raw, { locale, theme, skin });
      assert.equal(compiled.valid, true);
      assert.match(
        compiled.html,
        new RegExp(`<html lang="${locale === 'zh' ? 'zh-CN' : 'en'}" data-theme="${theme}" data-skin="${skin}">`),
      );
      const skinBtn = compiled.html.match(new RegExp(`<button[^>]+data-set-skin="${skin}"[^>]*>`));
      assert.ok(skinBtn && skinBtn[0].includes('aria-checked="true"'));
      const themeBtn = compiled.html.match(new RegExp(`<button[^>]+data-set-theme="${theme}"[^>]*>`));
      assert.ok(themeBtn && themeBtn[0].includes('aria-checked="true"'));
      const localeBtn = compiled.html.match(new RegExp(`<button[^>]+data-set-locale="${locale}"[^>]*>`));
      assert.ok(localeBtn && localeBtn[0].includes('aria-checked="true"'));
    }

    // Verify clientScript wires live skin, theme, and locale switchers with localStorage persistence
    const sample = compile(raw, { locale: 'en', theme: 'auto' });
    const clientJs = sample.html.match(/<script>([\s\S]*?)<\/script>/)[1];
    assert.match(clientJs, /function applySkin\(mode, persist\)/);
    assert.match(clientJs, /document\.documentElement\.dataset\.skin = skinMode;/);
    assert.match(clientJs, /insightify:skin/);
    assert.match(clientJs, /function syncSegmentedGroup\(selector, attrName, activeValue\)/);
    assert.match(clientJs, /openSettingsPopover\(\)/);
  });

  it('compiles all 4 real-world showcase specs into clean offline HTML with zero XSS or unsafe URLs', () => {
    const expectedFiles = [
      'jm-view-server.json',
      'jmcomic-ai.json',
      'jmcomic-apk.json',
      'jmcomic-crawler-python.json',
    ];
    const actualFiles = fs.readdirSync(SHOWCASE_DIR).filter((f) => f.endsWith('.json')).sort();
    assert.deepEqual(actualFiles, expectedFiles);

    for (const file of expectedFiles) {
      const raw = fs.readFileSync(path.join(SHOWCASE_DIR, file), 'utf8');
      const compiled = compile(raw);
      assert.equal(compiled.valid, true, `Showcase compile failed for ${file}`);
      assert.deepEqual(compiled.errors, [], `Showcase compile returned errors for ${file}`);
      assert.deepEqual(compiled.warnings ?? [], [], `Showcase compile returned warnings for ${file}`);

      const html = compiled.html;
      assert.equal(/<script[^>]+src=/i.test(html), false, `${file} has external script`);
      assert.equal(/<link[^>]+rel=["']stylesheet["']/i.test(html), false, `${file} has external stylesheet`);
      assert.equal(/@import\s+url\(/i.test(html), false, `${file} has CSS @import`);
      assert.equal(/href\s*=\s*["']\s*(?:javascript|vbscript):/i.test(html), false, `${file} has unsafe script href`);
      assert.equal(/<a\b[^>]+href\s*=\s*["']\s*data:/i.test(html), false, `${file} has unsafe data: anchor href`);

      const openScripts = html.match(/<script\b/gi) ?? [];
      const closeScripts = html.match(/<\/script>/gi) ?? [];
      assert.equal(openScripts.length, 1, `${file} must keep single <script> boundary`);
      assert.equal(closeScripts.length, 1, `${file} must keep single </script> boundary`);

      const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
      assert.ok(scriptMatch, `${file} missing inline script`);
      assert.doesNotThrow(() => new Function(scriptMatch[1]), `${file} inline script syntax invalid`);
      assert.equal(/\.innerHTML\b/.test(scriptMatch[1]), false, `${file} client script uses innerHTML`);

      assert.ok(html.includes('<svg'), `${file} missing rendered SVG`);
      assert.ok(html.includes('prefers-color-scheme: dark'), `${file} missing dark mode CSS`);
      assert.match(html, /<meta name="color-scheme" content="light dark" \/>/);
    }
  });

  it('supports both dot and bracket array notation in io.highlights[].path at runtime', () => {
    const spec = {
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'IO Highlight Path Notation Parity' },
      participants: [
        { id: 'client', label: 'Client' },
        { id: 'api', label: 'API' },
      ],
      events: [
        {
          id: 'ev-1',
          from: 'client',
          to: 'api',
          kind: 'call',
          status: 'error',
          label: 'Batch response',
          detail: {
            io: {
              output: {
                items: [
                  { status: 'degraded', code: 'WARN_CACHE' },
                  { status: 'failed', nested: [{ code: 'E_UPSTREAM' }] },
                ],
                error: { code: 'E_PARTIAL' },
              },
              highlights: [
                { path: 'items.0.status', message: 'Dot array notation' },
                { path: 'items[1].status', message: 'Bracket array notation', reason: true },
                { path: 'items[1].nested[0].code', message: 'Chained bracket notation' },
                { path: 'error.code', message: 'Nested object dot path' },
              ],
            },
          },
        },
      ],
    };

    const compiled = compile(spec);
    assert.equal(compiled.valid, true);
    assert.deepEqual(compiled.warnings ?? [], []);

    const scriptMatch = compiled.html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch);
    const clientJs = scriptMatch[1];

    // Extract actual compiled normalizeHighlightPath + renderJsonWithHighlights functions
    const fnStart = clientJs.indexOf('function normalizeHighlightPath(');
    const fnEnd = clientJs.indexOf('function appendInlineMarkdown(');
    assert.ok(fnStart > -1 && fnEnd > fnStart, 'Could not locate highlight functions in compiled client script');
    const highlightSnippet = clientJs.slice(fnStart, fnEnd);

    // Lightweight stub DOM to execute the exact generated renderer logic
    function createStubNode(tag, className = '') {
      const node = {
        tag,
        className,
        dataset: {},
        title: '',
        textContent: '',
        children: [],
        appendChild(child) {
          this.children.push(child);
          return child;
        },
        replaceChildren() {
          this.children = [];
        },
      };
      return node;
    }

    const stubDocument = {
      createElement(tag) {
        return createStubNode(tag);
      },
      createTextNode(text) {
        return { nodeType: 3, textContent: String(text) };
      },
    };
    const stubEl = (tag, className, text) => {
      const node = createStubNode(tag, className);
      if (text !== undefined) node.textContent = String(text);
      return node;
    };
    const stubT = (key) => `${key}: `;

    const { normalizeHighlightPath, renderJsonWithHighlights } = new Function(
      'document',
      'el',
      't',
      `${highlightSnippet}\nreturn { normalizeHighlightPath, renderJsonWithHighlights };`,
    )(stubDocument, stubEl, stubT);

    // Direct unit checks on path normalization
    assert.equal(normalizeHighlightPath('items.0.status'), 'items.0.status');
    assert.equal(normalizeHighlightPath('items[0].status'), 'items.0.status');
    assert.equal(normalizeHighlightPath('[0].status'), '0.status');
    assert.equal(normalizeHighlightPath('items[1].nested[0].code'), 'items.1.nested.0.code');

    // Render object payload with mixed dot + bracket highlights
    const outputEvent = compiled.diagram.events[0];
    const pre = renderJsonWithHighlights(
      outputEvent.detail.io.outputText,
      outputEvent.detail.io.highlights,
    );
    const marks = pre.children.filter((c) => c.tag === 'mark' && c.className === 'io-error-field');
    assert.deepEqual(
      marks.map((m) => m.dataset.fieldPath),
      ['items.0.status', 'items[1].status', 'items[1].nested[0].code', 'error.code'],
    );
    assert.match(marks[0].textContent, /"status": "degraded"/);
    assert.match(marks[1].textContent, /"status": "failed"/);
    assert.match(marks[2].textContent, /"code": "E_UPSTREAM"/);
    assert.match(marks[3].textContent, /"code": "E_PARTIAL"/);

    // Also verify top-level array bracket notation ([0].status and 0.status)
    const arrayPre = renderJsonWithHighlights(
      JSON.stringify([{ status: 'failed' }, { status: 'timeout' }], null, 2),
      [
        { path: '[0].status', message: 'Top-level bracket index' },
        { path: '1.status', message: 'Top-level dot index' },
      ],
    );
    const arrayMarks = arrayPre.children.filter((c) => c.tag === 'mark');
    assert.deepEqual(
      arrayMarks.map((m) => m.dataset.fieldPath),
      ['[0].status', '1.status'],
    );
  });

  it('preserves label + summary/quote on inline events and wires [data-open-detail] triggers (C-01)', () => {
    const incidentRaw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');
    const incidentCompiled = compile(incidentRaw, { locale: 'en' });
    assert.equal(incidentCompiled.valid, true);
    const incidentHtml = incidentCompiled.html;

    // ev-02 has long label + detail.quote + detail.io: full label must start with time + label and append quote
    const ev02Match = incidentHtml.match(/<div[^>]+data-event-id="ev-02"[^>]*>[\s\S]*?<\/div><\/div><\/div>/);
    assert.ok(ev02Match, 'Missing rendered ev-02 inline node');
    const ev02Html = ev02Match[0];
    assert.match(ev02Html, /data-inline-message/);
    assert.match(ev02Html, /data-has-detail="true"/);
    assert.match(ev02Html, /data-expandable="true"/);
    assert.match(
      ev02Html,
      /data-full-label="18:42:03 Forward checkout request for 2x SKU-4410[^"]*&#10;campaign=spring-flash-sale|data-full-label="18:42:03 Forward checkout request for 2x SKU-4410[^"]*\ncampaign=spring-flash-sale/,
    );
    assert.match(ev02Html, /data-open-detail/);
    assert.match(ev02Html, /data-i18n="inspectDetail"/);
    assert.match(ev02Html, /data-i18n-title="inspectDetailTitle"/);
    assert.match(ev02Html, /data-i18n-aria="inspectDetailTitle"/);

    // jmcomic-crawler-python e01 has label + summary + badge + rich detail (fields/description/links)
    const jmRaw = fs.readFileSync(path.join(SHOWCASE_DIR, 'jmcomic-crawler-python.json'), 'utf8');
    const jmCompiled = compile(jmRaw);
    assert.equal(jmCompiled.valid, true);
    const e01Match = jmCompiled.html.match(/<div[^>]+data-event-id="e01"[^>]*>[\s\S]*?<\/div><\/div><\/div>/);
    assert.ok(e01Match, 'Missing rendered e01 inline node');
    assert.match(e01Match[0], /data-has-detail="true"/);
    assert.match(e01Match[0], /data-expandable="true"/);
    assert.match(e01Match[0], /class="ins-inline-badges"/);
    assert.match(e01Match[0], /data-open-detail/);
    assert.ok(
      e01Match[0].includes('download_album(&quot;422866&quot;, option, check_exception=True)') &&
        e01Match[0].includes('进入 jm_task_context'),
    );

    // Custom spec: short label + distinct summary => data-expandable="true"; duplicate summary/quote skipped; no extra detail => no button; static => no button
    const customSpec = {
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Inline Edge Cases' },
      participants: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      events: [
        {
          id: 'in-summary',
          from: 'a',
          to: 'b',
          kind: 'message',
          display: 'inline',
          label: 'Short label',
          summary: 'Extra summary context',
        },
        {
          id: 'in-dup',
          from: 'a',
          to: 'b',
          kind: 'message',
          display: 'inline',
          label: 'Same text',
          summary: 'Same text',
          detail: { quote: { text: 'Same text' } },
        },
        {
          id: 'in-detail',
          from: 'a',
          to: 'b',
          kind: 'message',
          display: 'inline',
          label: 'With fields',
          detail: { fields: [{ label: 'Key', value: 'Val' }] },
        },
      ],
    };

    const interactiveCompiled = compile(customSpec, { interactive: true });
    assert.equal(interactiveCompiled.valid, true);
    const summaryNode = interactiveCompiled.html.match(/<div[^>]+data-event-id="in-summary"[^>]*>/)?.[0] ?? '';
    assert.match(summaryNode, /data-expandable="true"/);
    assert.equal(summaryNode.includes('data-has-detail="true"'), false);

    const dupNode = interactiveCompiled.html.match(/<div[^>]+data-event-id="in-dup"[^>]*>/)?.[0] ?? '';
    assert.match(dupNode, /data-expanded-text="Same text"/);

    // Static mode must omit [data-open-detail] buttons
    const staticCompiled = compile(customSpec, { interactive: false });
    assert.equal(staticCompiled.valid, true);
    assert.equal(staticCompiled.html.includes('data-open-detail'), false);

    // Verify clientScript never overwrites whole inline card.textContent and wires [data-open-detail]
    const scriptBody = incidentHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
    assert.equal(/card\.textContent\s*=\s*node\.dataset\.fullLabel/.test(scriptBody), false);
    assert.match(scriptBody, /querySelector\("\[data-open-detail\]"\)/);
    assert.match(scriptBody, /openDetailDialog\(node,\s*detailBtn\)/);
  });

  it('forwards locale into compile()/normalize(), emits duration data attributes, and formats durations identically on server and client (C-02)', () => {
    const zhRaw = fs.readFileSync(path.join(EXAMPLES_DIR, 'cache-fallback-zh.json'), 'utf8');
    const zhAsEn = compile(zhRaw, { locale: 'en' });
    assert.equal(zhAsEn.valid, true);
    assert.equal(zhAsEn.diagram.meta.locale, 'en');
    for (const m of zhAsEn.diagram.metrics) {
      assert.equal(/[秒次]|参与方|总耗时/.test(`${m.label}${m.value}${m.unit ?? ''}`), false, `Found leaked Chinese metric text in ${JSON.stringify(m)}`);
    }
    assert.equal(zhAsEn.html.includes('2.14秒'), false, 'Rendered English HTML leaked Chinese duration 2.14秒');
    assert.match(zhAsEn.html, /data-duration-ms="2140">2\.14s</);
    assert.match(zhAsEn.html, /data-metric-duration-ms="\d+"/);

    const incidentRaw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');
    const enAsZh = compile(incidentRaw, { locale: 'zh' });
    assert.equal(enAsZh.valid, true);
    assert.equal(enAsZh.diagram.meta.locale, 'zh');
    assert.match(enAsZh.html, /data-duration-ms="5004">5秒</);
    assert.match(enAsZh.html, /data-duration-ms="5008">5\.01秒</);
    assert.equal(/data-duration-ms="5004">5s</.test(enAsZh.html), false);
    assert.equal(enAsZh.diagram.issues.groups.some((g) => g.occurrences.some((o) => o.durationLabel === '5秒')), true);

    // Compound auto-derived KPI (>= 60s) updates both on compile() and direct renderHtml() override
    const compoundSpec = {
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Compound Duration KPI', locale: 'zh' },
      participants: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      events: [
        { id: 'e1', from: 'a', to: 'b', kind: 'call', label: 'Slow job', durationMs: 95000 },
      ],
    };
    const compZh = compile(compoundSpec, { locale: 'zh' });
    assert.match(compZh.html, /data-metric-duration-ms="95000"><span>1分35秒<\/span>/);
    const compEn = compile(compoundSpec, { locale: 'en' });
    assert.match(compEn.html, /data-metric-duration-ms="95000"><span>1m 35s<\/span>/);
    const directOverrideHtml = renderHtml(normalize(compoundSpec, { locale: 'zh' }), { locale: 'en' });
    assert.match(directOverrideHtml, /data-metric-duration-ms="95000"><span>1m 35s<\/span>/);
    assert.match(directOverrideHtml, /data-duration-ms="95000">1m 35s</);

    // Verify client-side formatDuration matches server formatDurationText across locales
    const clientJs = compEn.html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const fnStart = clientJs.indexOf('function formatDuration(');
    const fnEnd = clientJs.indexOf('/* ---------- Skin, Theme & Language Settings');
    assert.ok(fnStart > -1 && fnEnd > fnStart);
    const durSnippet = clientJs.slice(fnStart, fnEnd);
    const runClientFormat = (ms, loc) => {
      const dict = MESSAGES[loc];
      const t = (key) => dict[key];
      return new Function('locale', 't', `${durSnippet}\nreturn formatDuration(${ms});`)(loc, t);
    };
    assert.equal(runClientFormat(95000, 'zh'), '1分35秒');
    assert.equal(runClientFormat(95000, 'en'), '1m 35s');
    assert.equal(runClientFormat(5000, 'zh'), '5秒');
    assert.equal(runClientFormat(5000, 'en'), '5s');
    assert.equal(runClientFormat(2140, 'zh'), '2.14秒');
    assert.equal(runClientFormat(2140, 'en'), '2.14s');
    assert.equal(runClientFormat(90000000, 'zh'), '1天1小时');
    assert.equal(runClientFormat(90000000, 'en'), '1d 1h');
  });

  it('emits live data-i18n-title and data-i18n-aria on fallback relatedLink buttons only (C-03)', () => {
    const spec = {
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Related Link i18n Check', locale: 'en' },
      header: {
        identities: [
          {
            label: 'Fallback Link',
            value: 'id-1',
            relatedHref: 'https://example.com/fallback',
          },
          {
            label: 'Explicit Link',
            value: 'id-2',
            relatedHref: 'https://example.com/explicit',
            relatedLabel: 'Custom Tooltip',
          },
        ],
      },
      participants: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      events: [{ id: 'e1', from: 'a', to: 'b', kind: 'message', label: 'Hello' }],
    };

    const compiled = compile(spec, { locale: 'en' });
    assert.equal(compiled.valid, true);
    assert.match(
      compiled.html,
      new RegExp(
        `<a class="ins-icon-btn" href="https://example\\.com/fallback"[^>]*data-i18n-title="relatedLink" data-i18n-aria="relatedLink" title="${MESSAGES.en.relatedLink}" aria-label="${MESSAGES.en.relatedLink}">`,
      ),
    );
    const explicitAnchor = compiled.html.match(/<a class="ins-icon-btn" href="https:\/\/example\.com\/explicit"[^>]*>/)?.[0] ?? '';
    assert.ok(explicitAnchor, 'Missing explicit relatedHref anchor');
    assert.equal(explicitAnchor.includes('data-i18n-title'), false);
    assert.equal(explicitAnchor.includes('data-i18n-aria'), false);
    assert.match(explicitAnchor, /title="Custom Tooltip" aria-label="Custom Tooltip"/);
  });

  it('keeps cross-lane cards snug inside arrow spans, slims headers/arrows, and removes self-event U-loops', () => {
    const spec = {
      schemaVersion: '1.0',
      diagramType: 'sequence',
      meta: { title: 'Layout Proportion Geometry Check' },
      participants: [
        { id: 'p1', label: 'Client' },
        { id: 'p2', label: 'Gateway' },
        { id: 'p3', label: 'Cache' },
        { id: 'p4', label: 'Workflow' },
        { id: 'p5', label: 'Worker' },
        { id: 'p6', label: 'Database' },
      ],
      events: [
        {
          id: 'ev-self',
          from: 'p2',
          to: 'p2',
          kind: 'lifecycle',
          display: 'card',
          label: 'Session bootstrap',
          summary: 'Initialize request context and routing state',
          timestamp: '2026-03-14T10:00:01.000Z',
        },
        {
          id: 'ev-inline',
          from: 'p1',
          to: 'p2',
          kind: 'message',
          display: 'inline',
          label: 'Why did the total checkout price change after payment confirmation?',
          timestamp: '2026-03-14T10:00:02.000Z',
        },
        {
          id: 'ev-call-short',
          from: 'p2',
          to: 'p4',
          kind: 'call',
          label: 'load_workflow',
          durationMs: 41,
          timestamp: '2026-03-14T10:00:03.000Z',
        },
        {
          id: 'ev-call-long',
          from: 'p2',
          to: 'p5',
          kind: 'call',
          label: 'Create task: inspect invoice line items and explain price adjustment',
          durationMs: 24,
          timestamp: '2026-03-14T10:00:04.000Z',
        },
        {
          id: 'ev-adj-call',
          from: 'p5',
          to: 'p6',
          kind: 'call',
          label: 'query_order_line_items_with_tax_breakdown',
          summary: 'Fetch persisted order price details',
          durationMs: 158,
          timestamp: '2026-03-14T10:00:05.000Z',
        },
      ],
    };

    const compiled = compile(spec, { locale: 'en' });
    assert.equal(compiled.valid, true);
    const html = compiled.html;

    // 1. Participant headers are compact (<= 150px) with generous whitespace
    const laneX = new Map();
    const headerWidths = [];
    for (const m of html.matchAll(
      /data-participant-id="([^"]+)"[^>]*style="left:(\d+)px;top:\d+px;width:(\d+)px;/g,
    )) {
      const left = Number(m[2]);
      const w = Number(m[3]);
      headerWidths.push(w);
      laneX.set(m[1], left + w / 2);
    }
    assert.equal(headerWidths.length, 6);
    for (const w of headerWidths) {
      assert.ok(w >= 134 && w <= 150, `Expected compact participant width 134-150px, got ${w}`);
    }

    // 2. Arrows are unidirectional (no marker-start) and use compact 7x6 userSpaceOnUse markers
    assert.equal(html.includes('marker-start='), false, 'Arrows should be unidirectional without marker-start');
    assert.match(html, /markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto" markerUnits="userSpaceOnUse"/);

    // 3. Self-event has no U-loop <path> and puts timestamp + label together on line 1
    const selfVectorMatch = html.match(/data-event-arrow="0"[^>]*>([\s\S]*?)<\/g>/);
    assert.ok(selfVectorMatch, 'Missing self-event vector group');
    assert.equal(selfVectorMatch[1].includes('<path'), false, 'Self-event should not render a U-loop path');
    const selfNodeMatch = html.match(
      /data-event-id="ev-self"[^>]*style="left:(\d+)px;top:(\d+)px;width:(\d+)px;[^>]*>([\s\S]*?)<\/div><\/div>/,
    );
    assert.ok(selfNodeMatch, 'Missing ev-self node');
    const selfW = Number(selfNodeMatch[3]);
    assert.ok(selfW >= 160 && selfW <= 280, `Expected self-event width in [160, 280], got ${selfW}`);
    assert.match(selfNodeMatch[4], /ins-card-row-top">[^<]*<span class="ins-card-time is-self-time">/);

    // 4. Cross-lane cards NEVER overhang [min(x1, x2), max(x1, x2)] and multi-lane cards cap at <= 340px
    const crossEvents = [
      { id: 'ev-inline', from: 'p1', to: 'p2', isInline: true },
      { id: 'ev-call-short', from: 'p2', to: 'p4', isInline: false },
      { id: 'ev-call-long', from: 'p2', to: 'p5', isInline: false },
      { id: 'ev-adj-call', from: 'p5', to: 'p6', isInline: false },
    ];
    for (const ev of crossEvents) {
      const m = html.match(
        new RegExp(`data-event-id="${ev.id}"[^>]*style="left:(\\d+)px;top:(\\d+)px;width:(\\d+)px;`),
      );
      assert.ok(m, `Missing node ${ev.id}`);
      const left = Number(m[1]);
      const width = Number(m[3]);
      const right = left + width;
      const x1 = laneX.get(ev.from);
      const x2 = laneX.get(ev.to);
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      assert.ok(
        left >= minX && right <= maxX,
        `Card ${ev.id} [${left}, ${right}] overhangs lane span [${minX}, ${maxX}]`,
      );
      if (!ev.isInline) {
        assert.ok(width <= 340, `Card ${ev.id} width ${width}px exceeds 340px cap`);
      }
    }
  });

  it('emits per-theme color-scheme meta/CSS for Chrome Force Dark opt-out and auto-fits width on initial load', () => {
    const raw = fs.readFileSync(path.join(EXAMPLES_DIR, 'microservices-incident.json'), 'utf8');

    const light = compile(raw, { locale: 'zh', theme: 'light', skin: 'clean' });
    assert.equal(light.valid, true);
    assert.match(light.html, /<meta name="color-scheme" content="only light" \/>/);
    assert.match(light.html, /:root\[data-theme="light"\]\s*\{\s*color-scheme:\s*only light;/);

    const dark = compile(raw, { locale: 'en', theme: 'dark', skin: 'clean' });
    assert.equal(dark.valid, true);
    assert.match(dark.html, /<meta name="color-scheme" content="dark" \/>/);
    assert.match(dark.html, /:root\[data-theme="dark"\]\s*\{\s*color-scheme:\s*dark;/);

    const auto = compile(raw, { locale: 'en', theme: 'auto', skin: 'clean' });
    assert.equal(auto.valid, true);
    assert.match(auto.html, /<meta name="color-scheme" content="light dark" \/>/);

    // Client script updates <meta name="color-scheme"> and documentElement.style.colorScheme live on theme switch
    assert.ok(light.html.includes('document.documentElement.style.colorScheme = scheme;'));
    assert.ok(light.html.includes('colorSchemeMeta.setAttribute("content", scheme);'));

    // Initial fit-to-width runs for standalone as well as embedded (not gated by if (DATA.embedded))
    const scriptMatch = light.html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch, 'Missing inline script');
    const script = scriptMatch[1];
    assert.equal(script.includes('if (DATA.embedded) {\n    requestAnimationFrame'), false);
    assert.ok(script.includes('fitToViewport(true);'));
    assert.ok(script.includes('if (ev.key === "0") { fitToViewport(false); return; }'));
  });
});
