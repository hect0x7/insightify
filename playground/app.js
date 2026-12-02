const STORAGE_THEME_KEY = 'insightify:playground:theme';
const STORAGE_LOCALE_KEY = 'insightify:playground:locale';

const MINIMAL_STARTER = {
  schemaVersion: '1.0',
  diagramType: 'sequence',
  meta: {
    title: 'Minimal Request & Retry Trace',
    subtitle: '20-line progressive disclosure example with auto-derived KPIs and issue detection',
    locale: 'en',
    theme: 'auto',
  },
  participants: [
    { id: 'client', label: 'Client', color: '#2563eb' },
    { id: 'api', label: 'API Server', color: '#0891b2' },
    { id: 'db', label: 'Database', color: '#059669' },
  ],
  events: [
    {
      id: 'e1',
      from: 'client',
      to: 'api',
      kind: 'message',
      label: 'POST /v1/jobs',
      timestamp: '2026-04-15T12:00:00.000Z',
    },
    {
      id: 'e2',
      from: 'api',
      to: 'db',
      kind: 'call',
      label: 'INSERT INTO jobs',
      status: 'error',
      durationMs: 3010,
      timestamp: '2026-04-15T12:00:00.040Z',
      detail: {
        io: {
          output: {
            success: false,
            error: {
              code: 'LOCK_WAIT_TIMEOUT',
              message: 'Row lock wait timeout exceeded (3000ms)',
            },
          },
        },
      },
    },
    {
      id: 'e3',
      from: 'api',
      to: 'client',
      kind: 'message',
      label: '503 Service Unavailable',
      status: 'error',
      durationMs: 4,
      timestamp: '2026-04-15T12:00:03.055Z',
    },
  ],
};

const EXAMPLE_FILES = {
  'microservices-incident': '../examples/microservices-incident.json',
  'multi-agent-workflow': '../examples/multi-agent-workflow.json',
  'oauth-webhook-flow': '../examples/oauth-webhook-flow.json',
  'cicd-pipeline-failure': '../examples/cicd-pipeline-failure.json',
  'cache-fallback-zh': '../examples/cache-fallback-zh.json',
  'jmcomic-crawler-python': '../showcase/jmcomic-crawler-python.json',
  'jmcomic-apk': '../showcase/jmcomic-apk.json',
  'jm-view-server': '../showcase/jm-view-server.json',
  'jmcomic-ai': '../showcase/jmcomic-ai.json',
};

const UI_STRINGS = {
  en: {
    playgroundBadge: 'Playground',
    layoutSplit: 'Split',
    layoutPreview: 'Preview',
    openTab: 'Open Tab',
    downloadHtml: 'Download HTML',
    examplesLabel: 'Examples',
    groupBuiltIn: 'Built-in Examples',
    groupShowcase: 'Real-World Showcase',
    exMicroservices: 'Microservices Incident',
    exMultiAgent: 'Multi-Agent Workflow',
    exOauth: 'OAuth2 & Webhooks',
    exCicd: 'CI/CD Canary Rollback',
    exCacheZh: 'Cache Fallback (中文)',
    exMinimal: 'Minimal Starter',
    exJmCrawler: 'JMComic-Crawler-Python',
    exJmApk: 'JMComic-APK',
    exJmView: 'jm-view-server',
    exJmAi: 'jmcomic-ai',
    githubRepo: 'GitHub',
    specJsonTitle: 'Spec JSON',
    openJson: 'Open',
    formatJson: 'Format',
    copyJson: 'Copy',
    resetExample: 'Reset',
    dropHint: 'Drop a .json Insightify spec file to validate and render',
    previewTitle: 'Preview',
    embeddedMode: 'Embedded',
    themeAuto: 'Auto',
    themeLight: 'Light',
    themeDark: 'Dark',
    statusValid: 'Valid',
    statusInvalid: 'Invalid',
    statusLoadFailed: 'Load Failed',
    statusLoading: 'Loading',
    summaryValid: (p, e, i, ms) => `${p} participants · ${e} events · ${i} issues · ${ms} ms`,
    summaryErrors: (n) => `${n} validation ${n === 1 ? 'error' : 'errors'} found`,
    summaryLoadFailed: 'Unable to load example file',
    previewMeta: (kb) => `${kb} KB · Standalone`,
    previewMetaEmbedded: (kb) => `${kb} KB · Embedded`,
    emptyInvalidTitle: 'Fix validation errors to compile HTML',
    emptyInvalidBody: 'Review the error codes and JSON pointer paths below the editor.',
    emptyLoadTitle: 'Failed to load example spec',
    emptyLoadBody: 'Check your network connection or verify that the playground is served over HTTP.',
    emptyRuntimeTitle: 'Compiler bundle not found',
    emptyRuntimeBody: 'Run `npm run build` and serve this repository over HTTP (for example `npx serve .`) so the browser can import `../dist/index.js`.',
    toastCopied: 'JSON copied to clipboard',
    toastCopyFailed: 'Clipboard copy failed',
    toastFormatted: 'JSON formatted',
    toastFormatFailed: 'Cannot format invalid JSON',
    toastDownloaded: (name) => `Downloaded ${name}`,
    toastLoadedFile: (name) => `Loaded ${name}`,
    loadExampleError: (name) => `Failed to fetch example "${name}". Ensure the playground is served over HTTP.`,
    ariaLayoutMode: 'Layout mode',
    titleSwitchLocale: 'Switch language',
    titleCycleTheme: 'Theme',
    titleOpenTab: 'Open full standalone HTML in a new tab',
    titleDownloadHtml: 'Download standalone HTML file',
    titleGithubRepo: 'View repository on GitHub',
    titleEmbeddedToggle: 'Hide inner diagram header in preview (Download & Open Tab always export standalone HTML)',
    ariaExamplesNav: 'Built-in examples',
    ariaEditorPane: 'JSON Specification Editor',
    ariaJsonEditor: 'Sequence JSON editor',
    ariaPreviewPane: 'Interactive HTML Preview',
    titlePreviewFrame: 'Insightify Compiled Sequence Preview',
  },
  zh: {
    playgroundBadge: '演练场',
    layoutSplit: '分栏',
    layoutPreview: '仅预览',
    openTab: '新标签打开',
    downloadHtml: '下载 HTML',
    examplesLabel: '内置示例',
    groupBuiltIn: '内置示例',
    groupShowcase: '真实项目案例',
    exMicroservices: '微服务故障复盘',
    exMultiAgent: '多智能体协作',
    exOauth: 'OAuth2 与 Webhook',
    exCicd: 'CI/CD 金丝雀回滚',
    exCacheZh: '缓存回源（中文）',
    exMinimal: '极简入门模板',
    exJmCrawler: 'JMComic-Crawler-Python',
    exJmApk: 'JMComic-APK',
    exJmView: 'jm-view-server',
    exJmAi: 'jmcomic-ai',
    githubRepo: 'GitHub',
    specJsonTitle: '规范 JSON',
    openJson: '打开',
    formatJson: '格式化',
    copyJson: '复制',
    resetExample: '重置',
    dropHint: '拖放 .json 规范文件到此即可校验并渲染',
    previewTitle: '交互预览',
    embeddedMode: '嵌入模式',
    themeAuto: '自动',
    themeLight: '浅色',
    themeDark: '夜间',
    statusValid: '校验通过',
    statusInvalid: '校验失败',
    statusLoadFailed: '加载失败',
    statusLoading: '加载中',
    summaryValid: (p, e, i, ms) => `${p} 泳道 · ${e} 事件 · ${i} 问题 · ${ms} ms`,
    summaryErrors: (n) => `发现 ${n} 处规范错误`,
    summaryLoadFailed: '无法读取示例文件',
    previewMeta: (kb) => `${kb} KB · 独立预览`,
    previewMetaEmbedded: (kb) => `${kb} KB · 嵌入预览`,
    emptyInvalidTitle: '请先修复下方 JSON 校验错误',
    emptyInvalidBody: '根据错误码、路径与修复提示修正规范后，预览将自动更新。',
    emptyLoadTitle: '示例规范加载失败',
    emptyLoadBody: '请检查网络状态，或确认通过本地 HTTP 服务访问 playground。',
    emptyRuntimeTitle: '未加载到编译器 ESM 模块',
    emptyRuntimeBody: '请先在仓库根目录执行 `npm run build`，再通过本地 HTTP 服务（如 `npx serve .`）打开 playground。',
    toastCopied: '已复制 JSON 到剪贴板',
    toastCopyFailed: '复制失败',
    toastFormatted: '已完成 JSON 格式化',
    toastFormatFailed: '当前内容不是合法 JSON，无法格式化',
    toastDownloaded: (name) => `已下载 ${name}`,
    toastLoadedFile: (name) => `已载入 ${name}`,
    loadExampleError: (name) => `无法加载示例 "${name}"，请确认通过 HTTP 服务访问。`,
    ariaLayoutMode: '布局模式',
    titleSwitchLocale: '切换界面语言',
    titleCycleTheme: '主题',
    titleOpenTab: '在新标签页打开完整独立 HTML',
    titleDownloadHtml: '下载完整独立 HTML 文件',
    titleGithubRepo: '访问 GitHub 仓库',
    titleEmbeddedToggle: '预览时隐藏内嵌页头（下载与新标签打开始终导出完整独立 HTML）',
    ariaExamplesNav: '内置示例列表',
    ariaEditorPane: 'JSON 规范编辑器',
    ariaJsonEditor: '时序规范 JSON 编辑器',
    ariaPreviewPane: '交互式 HTML 预览区',
    titlePreviewFrame: 'Insightify 编译后的交互式时序预览',
  },
};

const state = {
  locale: loadStored(STORAGE_LOCALE_KEY, ['en', 'zh'], 'en'),
  theme: loadStored(STORAGE_THEME_KEY, ['auto', 'dark', 'light'], 'auto'),
  embedded: true,
  layout: 'preview',
  activeExample: 'microservices-incident',
  lastSelectedExample: 'microservices-incident',
  activeFileName: 'microservices-incident.json',
  lastValidSpec: null,
  lastValidHtml: '',
  lastTitleSlug: 'microservices-incident',
  compiler: null,
  validator: null,
  debounceTimer: null,
  resizeTimer: null,
  fitTimer: null,
  toastTimer: null,
  exampleCache: new Map(),
};

const els = {
  workspace: document.getElementById('workspace'),
  editor: document.getElementById('json-editor'),
  dropZone: document.getElementById('drop-zone'),
  dropOverlay: document.getElementById('drop-overlay'),
  fileInput: document.getElementById('file-input'),
  filePill: document.getElementById('active-file-pill'),
  statusBadge: document.getElementById('status-badge'),
  diagSummary: document.getElementById('diag-summary'),
  errorList: document.getElementById('error-list'),
  previewFrame: document.getElementById('preview-frame'),
  previewMeta: document.getElementById('preview-meta'),
  emptyState: document.getElementById('empty-state'),
  emptyTitle: document.getElementById('empty-title'),
  emptyBody: document.getElementById('empty-body'),
  exampleSelect: document.getElementById('example-select'),
  exampleCustomOption: document.getElementById('example-custom-option'),
  btnLayoutSplit: document.getElementById('btn-layout-split'),
  btnLayoutPreview: document.getElementById('btn-layout-preview'),
  btnLocale: document.getElementById('btn-locale'),
  btnTheme: document.getElementById('btn-theme'),
  themeLabel: document.getElementById('theme-label'),
  btnOpenTab: document.getElementById('btn-open-tab'),
  btnDownload: document.getElementById('btn-download'),
  btnFormat: document.getElementById('btn-format'),
  btnCopyJson: document.getElementById('btn-copy-json'),
  btnReset: document.getElementById('btn-reset'),
  chkEmbedded: document.getElementById('chk-embedded'),
  toast: document.getElementById('pg-toast'),
};

function loadStored(key, allowed, fallback) {
  try {
    const val = window.localStorage.getItem(key);
    if (val && allowed.includes(val)) return val;
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  return fallback;
}

function saveStored(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors.
  }
}

function getSafeParentOrigin() {
  try {
    const origin = window.location.origin;
    if (origin && (origin.startsWith('http://') || origin.startsWith('https://'))) {
      return origin;
    }
  } catch {
    // Ignore origin lookup errors.
  }
  return '';
}

function t() {
  return UI_STRINGS[state.locale] || UI_STRINGS.en;
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  if (state.toastTimer) window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const strings = t();
  const label =
    state.theme === 'dark'
      ? strings.themeDark
      : state.theme === 'light'
        ? strings.themeLight
        : strings.themeAuto;
  els.themeLabel.textContent = label;
  const sep = state.locale === 'zh' ? '：' : ': ';
  els.btnTheme.setAttribute('aria-label', `${strings.titleCycleTheme}${sep}${label}`);
}

function applyLocale() {
  const strings = t();
  document.documentElement.lang = state.locale === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    if (key && typeof strings[key] === 'string') {
      node.textContent = strings[key];
    }
  });
  document.querySelectorAll('[data-i18n-title]').forEach((node) => {
    const key = node.getAttribute('data-i18n-title');
    if (key && typeof strings[key] === 'string') {
      node.setAttribute('title', strings[key]);
    }
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((node) => {
    const key = node.getAttribute('data-i18n-aria');
    if (key && typeof strings[key] === 'string') {
      node.setAttribute('aria-label', strings[key]);
    }
  });
  document.querySelectorAll('[data-i18n-label]').forEach((node) => {
    const key = node.getAttribute('data-i18n-label');
    if (key && typeof strings[key] === 'string') {
      node.setAttribute('label', strings[key]);
    }
  });
  applyTheme();
}

function requestPreviewFit() {
  if (!state.embedded || !els.previewFrame.contentWindow) return;
  try {
    els.previewFrame.contentWindow.postMessage({ type: 'insightify:fit' }, '*');
  } catch {
    // Ignore detached iframe errors.
  }
}

function schedulePreviewFit() {
  if (!state.embedded) return;
  if (state.fitTimer) window.clearTimeout(state.fitTimer);
  window.requestAnimationFrame(() => {
    requestPreviewFit();
    state.fitTimer = window.setTimeout(requestPreviewFit, 60);
  });
}

function applyLayout() {
  const previewOnly = state.layout === 'preview';
  els.workspace.classList.toggle('is-preview-only', previewOnly);
  els.btnLayoutSplit.classList.toggle('is-active', !previewOnly);
  els.btnLayoutPreview.classList.toggle('is-active', previewOnly);
  schedulePreviewFit();
}

function slugifyTitle(text) {
  const slug = String(text || 'insightify-diagram')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || 'insightify-diagram';
}

function setEmptyState(title, body) {
  els.emptyTitle.textContent = title;
  els.emptyBody.textContent = body;
  els.emptyState.hidden = false;
}

function clearEmptyState() {
  els.emptyState.hidden = true;
}

function renderDiagnosticsList(items, isWarning = false) {
  els.errorList.textContent = '';
  for (const item of items) {
    const li = document.createElement('li');
    li.className = isWarning ? 'pg-error-item is-warning' : 'pg-error-item';

    const top = document.createElement('div');
    top.className = 'pg-error-top';

    const code = document.createElement('span');
    code.className = 'pg-error-code';
    code.textContent = item.code;

    const path = document.createElement('span');
    path.className = 'pg-error-path';
    path.textContent = item.path || '/';

    top.append(code, path);
    li.appendChild(top);

    const msg = document.createElement('div');
    msg.className = 'pg-error-msg';
    msg.textContent = item.message;
    li.appendChild(msg);

    if (item.hint) {
      const hint = document.createElement('div');
      hint.className = 'pg-error-hint';
      hint.textContent = item.hint;
      li.appendChild(hint);
    }

    els.errorList.appendChild(li);
  }
  els.errorList.hidden = items.length === 0;
}

function renderErrors(errors) {
  const strings = t();
  els.statusBadge.className = 'pg-status-badge is-error';
  els.statusBadge.textContent = strings.statusInvalid;
  els.diagSummary.textContent = strings.summaryErrors(errors.length);
  renderDiagnosticsList(errors, false);

  state.lastValidSpec = null;
  state.lastValidHtml = '';
  els.btnDownload.disabled = true;
  els.btnOpenTab.disabled = true;
  els.previewMeta.textContent = '';
  setEmptyState(strings.emptyInvalidTitle, strings.emptyInvalidBody);
}

function renderLoadError(message) {
  const strings = t();
  els.statusBadge.className = 'pg-status-badge is-error';
  els.statusBadge.textContent = strings.statusLoadFailed;
  els.diagSummary.textContent = strings.summaryLoadFailed;
  renderDiagnosticsList([{ code: 'E_LOAD_FAILED', path: '/', message }], false);

  state.lastValidSpec = null;
  state.lastValidHtml = '';
  els.btnDownload.disabled = true;
  els.btnOpenTab.disabled = true;
  els.previewMeta.textContent = '';
  setEmptyState(strings.emptyLoadTitle, strings.emptyLoadBody);
}

function buildStandaloneHtml() {
  if (!state.compiler || !state.lastValidSpec) return '';
  if (!state.embedded && state.lastValidHtml) {
    return state.lastValidHtml;
  }
  const standalone = state.compiler(state.lastValidSpec, {
    embedded: false,
    theme: state.theme,
    locale: state.locale,
    interactive: true,
  });
  return standalone.valid && standalone.html ? standalone.html : '';
}

function compileCurrentEditor() {
  const strings = t();
  if (!state.compiler || !state.validator) {
    setEmptyState(strings.emptyRuntimeTitle, strings.emptyRuntimeBody);
    return;
  }

  const rawText = els.editor.value;
  const t0 = performance.now();
  const checked = state.validator(rawText);

  if (!checked.valid || !checked.data) {
    renderErrors(checked.errors || []);
    return;
  }

  const parentOrigin = state.embedded ? getSafeParentOrigin() : '';
  const compileOptions = {
    embedded: state.embedded,
    theme: state.theme,
    locale: state.locale,
    interactive: true,
  };
  if (parentOrigin) {
    compileOptions.parentOrigin = parentOrigin;
  }

  const compiled = state.compiler(checked.data, compileOptions);

  if (!compiled.valid || !compiled.html || !compiled.diagram) {
    renderErrors(compiled.errors || []);
    return;
  }

  const elapsed = Math.max(1, Math.round(performance.now() - t0));
  const diagram = compiled.diagram;
  const html = compiled.html;
  const kb = (new Blob([html]).size / 1024).toFixed(1);
  const warnings = checked.warnings || compiled.warnings || [];

  els.statusBadge.className = 'pg-status-badge is-ok';
  els.statusBadge.textContent = strings.statusValid;
  els.diagSummary.textContent = strings.summaryValid(
    diagram.stats.participantCount,
    diagram.stats.eventCount,
    diagram.issues.total,
    elapsed
  );
  renderDiagnosticsList(warnings, true);

  state.lastValidSpec = checked.data;
  state.lastValidHtml = html;
  state.lastTitleSlug = slugifyTitle(diagram.meta.title);
  els.btnDownload.disabled = false;
  els.btnOpenTab.disabled = false;
  els.previewMeta.textContent = state.embedded
    ? strings.previewMetaEmbedded(kb)
    : strings.previewMeta(kb);

  clearEmptyState();
  els.previewFrame.srcdoc = html;
}

function scheduleCompile() {
  if (state.debounceTimer) window.clearTimeout(state.debounceTimer);
  state.debounceTimer = window.setTimeout(compileCurrentEditor, 180);
}

function setSelectedExample(name, customLabel = '') {
  if (name === '__custom__' && customLabel) {
    els.exampleCustomOption.textContent = customLabel;
    els.exampleCustomOption.hidden = false;
    els.exampleSelect.value = '__custom__';
    return;
  }
  els.exampleCustomOption.hidden = true;
  els.exampleCustomOption.textContent = '';
  if (name) {
    els.exampleSelect.value = name;
  }
}

async function loadExample(name) {
  const reqExample = name;
  state.activeExample = reqExample;
  state.lastSelectedExample = reqExample;
  setSelectedExample(reqExample);

  if (reqExample === '__minimal__') {
    state.activeFileName = 'minimal-starter.json';
    els.filePill.textContent = state.activeFileName;
    els.editor.value = JSON.stringify(MINIMAL_STARTER, null, 2);
    compileCurrentEditor();
    return;
  }

  const url = EXAMPLE_FILES[reqExample];
  if (!url) return;

  state.activeFileName = `${reqExample}.json`;
  els.filePill.textContent = state.activeFileName;

  if (state.exampleCache.has(reqExample)) {
    els.editor.value = state.exampleCache.get(reqExample);
    compileCurrentEditor();
    return;
  }

  try {
    const res = await fetch(url);
    if (state.activeExample !== reqExample) return;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (state.activeExample !== reqExample) return;
    state.exampleCache.set(reqExample, text);
    els.editor.value = text;
    compileCurrentEditor();
  } catch {
    if (state.activeExample !== reqExample) return;
    renderLoadError(t().loadExampleError(reqExample));
  }
}

function handleJsonFile(file) {
  if (!file) return;
  state.activeExample = '';
  const reader = new FileReader();
  reader.onload = () => {
    state.activeExample = '';
    state.activeFileName = file.name;
    els.filePill.textContent = file.name;
    els.editor.value = String(reader.result || '');
    setSelectedExample('__custom__', file.name);
    compileCurrentEditor();
    showToast(t().toastLoadedFile(file.name));
  };
  reader.readAsText(file, 'utf-8');
}

function bindEvents() {
  els.exampleSelect.addEventListener('change', () => {
    const selected = els.exampleSelect.value;
    if (!selected || selected === '__custom__') return;
    loadExample(selected);
  });

  els.previewFrame.addEventListener('load', () => {
    schedulePreviewFit();
  });

  window.addEventListener('resize', () => {
    if (!state.embedded) return;
    if (state.resizeTimer) window.clearTimeout(state.resizeTimer);
    state.resizeTimer = window.setTimeout(requestPreviewFit, 150);
  });

  els.editor.addEventListener('input', () => {
    state.activeExample = '';
    scheduleCompile();
  });

  els.btnLayoutSplit.addEventListener('click', () => {
    state.layout = 'split';
    applyLayout();
  });

  els.btnLayoutPreview.addEventListener('click', () => {
    state.layout = 'preview';
    applyLayout();
  });

  els.btnLocale.addEventListener('click', () => {
    state.locale = state.locale === 'en' ? 'zh' : 'en';
    saveStored(STORAGE_LOCALE_KEY, state.locale);
    applyLocale();
    compileCurrentEditor();
  });

  els.btnTheme.addEventListener('click', () => {
    const order = ['auto', 'dark', 'light'];
    state.theme = order[(order.indexOf(state.theme) + 1) % order.length];
    saveStored(STORAGE_THEME_KEY, state.theme);
    applyTheme();
    compileCurrentEditor();
  });

  els.chkEmbedded.addEventListener('change', () => {
    state.embedded = els.chkEmbedded.checked;
    compileCurrentEditor();
  });

  els.btnFormat.addEventListener('click', () => {
    try {
      const parsed = JSON.parse(els.editor.value);
      els.editor.value = JSON.stringify(parsed, null, 2);
      compileCurrentEditor();
      showToast(t().toastFormatted);
    } catch {
      showToast(t().toastFormatFailed);
    }
  });

  els.btnCopyJson.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(els.editor.value);
      showToast(t().toastCopied);
    } catch {
      showToast(t().toastCopyFailed);
    }
  });

  els.btnReset.addEventListener('click', () => {
    loadExample(state.activeExample || state.lastSelectedExample || 'microservices-incident');
  });

  els.fileInput.addEventListener('change', () => {
    const file = els.fileInput.files && els.fileInput.files[0];
    handleJsonFile(file);
    els.fileInput.value = '';
  });

  els.dropZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    els.dropOverlay.hidden = false;
  });

  els.dropZone.addEventListener('dragleave', (event) => {
    if (!els.dropZone.contains(event.relatedTarget)) {
      els.dropOverlay.hidden = true;
    }
  });

  els.dropZone.addEventListener('drop', (event) => {
    event.preventDefault();
    els.dropOverlay.hidden = true;
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    handleJsonFile(file);
  });

  els.btnDownload.addEventListener('click', () => {
    const html = buildStandaloneHtml();
    if (!html) return;
    const filename = `${state.lastTitleSlug}.html`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t().toastDownloaded(filename));
  });

  els.btnOpenTab.addEventListener('click', () => {
    const html = buildStandaloneHtml();
    if (!html) return;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
}

async function init() {
  els.chkEmbedded.checked = state.embedded;
  applyLocale();
  applyLayout();
  bindEvents();

  try {
    const coreMod = await import('../dist/index.js');
    state.compiler = coreMod.compile;
    state.validator = coreMod.validateJson;
  } catch {
    els.statusBadge.className = 'pg-status-badge is-error';
    els.statusBadge.textContent = t().statusInvalid;
    setEmptyState(t().emptyRuntimeTitle, t().emptyRuntimeBody);
    return;
  }

  const initialParam = new URLSearchParams(window.location.search).get('example');
  if (initialParam && (initialParam === '__minimal__' || Object.prototype.hasOwnProperty.call(EXAMPLE_FILES, initialParam))) {
    state.activeExample = initialParam;
    state.lastSelectedExample = initialParam;
  }

  await loadExample(state.activeExample);
}

init();
