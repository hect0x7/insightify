import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CLI_PATH = path.join(ROOT_DIR, 'dist', 'cli.js');
const EXAMPLES_DIR = path.join(ROOT_DIR, 'examples');

function runCli(args, cwd = ROOT_DIR, extraNodeArgs = [], env = process.env) {
  return spawnSync(process.execPath, [...extraNodeArgs, CLI_PATH, ...args], {
    cwd,
    env,
    encoding: 'utf8',
    windowsHide: true,
  });
}

function cleanOpenEnv() {
  const env = { ...process.env };
  delete env.INSIGHTIFY_NO_OPEN;
  return env;
}

function createSpawnMockImportArg(logFile) {
  const hookSource = `
    import { EventEmitter } from 'node:events';
    import fs from 'node:fs';
    export function spawn(cmd, args, opts) {
      fs.writeFileSync(
        ${JSON.stringify(logFile)},
        JSON.stringify({
          cmd,
          args,
          shell: Boolean(opts?.shell),
          windowsVerbatimArguments: Boolean(opts?.windowsVerbatimArguments),
        }),
      );
      const child = new EventEmitter();
      child.unref = () => {};
      process.nextTick(() => {
        const err = new Error('spawn ' + cmd + ' ENOENT');
        err.code = 'ENOENT';
        child.emit('error', err);
      });
      return child;
    }
    export default { spawn };
  `;
  const loaderSource = `
    import { register } from 'node:module';
    const mockUrl = ${JSON.stringify(`data:text/javascript;base64,${Buffer.from(hookSource).toString('base64')}`)};
    const hooks = \`
      export async function resolve(specifier, context, nextResolve) {
        if (specifier === 'node:child_process') {
          return { url: \${JSON.stringify(mockUrl)}, shortCircuit: true };
        }
        return nextResolve(specifier, context);
      }
    \`;
    register('data:text/javascript;base64,' + Buffer.from(hooks).toString('base64'));
  `;
  return `data:text/javascript;base64,${Buffer.from(loaderSource).toString('base64')}`;
}

describe('CLI (validate, render, init, demo, packaging)', () => {
  let tmpDir;

  before(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'insightify-cli-test-'));
  });

  after(() => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('prints global and per-subcommand help/version with exit code 0 (R1-21)', () => {
    for (const args of [
      ['--help'],
      ['-h'],
      ['validate', '--help'],
      ['validate', '-h'],
      ['render', '--help'],
      ['render', '-h'],
      ['init', '--help'],
      ['demo', '--help'],
    ]) {
      const res = runCli(args);
      assert.equal(res.status, 0, `Expected exit 0 for ${args.join(' ')}`);
      assert.match(res.stdout, /Usage:/);
      if (args[0] === 'demo') {
        assert.match(res.stdout, /--parent-origin/);
        assert.match(res.stdout, /--no-open/);
        assert.match(res.stdout, /microservices-incident/);
        assert.match(res.stdout, /INSIGHTIFY_NO_OPEN/);
      }
      if (args[0] === 'render' || args[0] === '--help' || args[0] === '-h') {
        assert.match(res.stdout, /--no-open/);
      }
    }

    for (const args of [['--version'], ['render', '--version'], ['validate', '-v']]) {
      const ver = runCli(args);
      assert.equal(ver.status, 0);
      assert.match(ver.stdout.trim(), /^\d+\.\d+\.\d+/);
    }
  });

  it('rejects unexpected extra positional arguments on all subcommands (R1-21)', () => {
    const validFile = path.join(EXAMPLES_DIR, 'microservices-incident.json');
    for (const args of [
      ['validate', validFile, 'extra.json'],
      ['render', validFile, 'extra.json'],
      ['init', path.join(tmpDir, 'a.json'), 'extra.json'],
      ['demo', 'microservices-incident', 'extra-arg'],
    ]) {
      const res = runCli(args);
      assert.equal(res.status, 1, `Expected exit 1 for extra arg: ${args.join(' ')}`);
      assert.match(res.stderr, /unexpected/i);
    }
  });

  it('validates valid examples (exit 0) and rejects invalid JSON (exit 1)', () => {
    const validFile = path.join(EXAMPLES_DIR, 'microservices-incident.json');
    const okRes = runCli(['validate', validFile]);
    assert.equal(okRes.status, 0);
    assert.match(okRes.stdout, /^OK:/);

    const okJson = runCli(['validate', validFile, '--json']);
    assert.equal(okJson.status, 0);
    const parsedOk = JSON.parse(okJson.stdout);
    assert.equal(parsedOk.valid, true);
    assert.deepEqual(parsedOk.errors, []);
    assert.deepEqual(parsedOk.warnings, []);
    assert.deepEqual(Object.keys(parsedOk).sort(), ['errors', 'file', 'valid', 'warnings']);

    const badFile = path.join(tmpDir, 'invalid.json');
    fs.writeFileSync(badFile, JSON.stringify({ schemaVersion: '1.0', unknownKey: 1 }), 'utf8');
    const badRes = runCli(['validate', badFile]);
    assert.equal(badRes.status, 1);
    assert.match(badRes.stderr, /Invalid spec/);

    const badJson = runCli(['validate', badFile, '--json']);
    assert.equal(badJson.status, 1);
    const parsedBad = JSON.parse(badJson.stdout);
    assert.equal(parsedBad.valid, false);
    assert.ok(parsedBad.errors.some((e) => e.code === 'E_UNKNOWN_PROP'));
    assert.ok(parsedBad.errors.some((e) => e.code === 'E_REQUIRED'));
    assert.deepEqual(parsedBad.warnings, []);
    assert.deepEqual(Object.keys(parsedBad).sort(), ['errors', 'file', 'valid', 'warnings']);

    const missingPath = path.join(tmpDir, 'does-not-exist.json');
    const missing = runCli(['validate', missingPath]);
    assert.equal(missing.status, 1);

    const missingJson = runCli(['validate', missingPath, '--json']);
    assert.equal(missingJson.status, 1);
    const parsedMissing = JSON.parse(missingJson.stdout);
    assert.equal(parsedMissing.valid, false);
    assert.equal(parsedMissing.errors[0].code, 'E_IO');
    assert.deepEqual(parsedMissing.warnings, []);
    assert.deepEqual(Object.keys(parsedMissing).sort(), ['errors', 'file', 'valid', 'warnings']);

    const malformedPath = path.join(tmpDir, 'malformed.json');
    fs.writeFileSync(malformedPath, '{ "schemaVersion": "1.0", broken', 'utf8');
    const malformedJson = runCli(['validate', malformedPath, '--json']);
    assert.equal(malformedJson.status, 1);
    const parsedMalformed = JSON.parse(malformedJson.stdout);
    assert.equal(parsedMalformed.valid, false);
    assert.equal(parsedMalformed.errors[0].code, 'E_INVALID_JSON');
    assert.deepEqual(parsedMalformed.warnings, []);
    assert.deepEqual(Object.keys(parsedMalformed).sort(), ['errors', 'file', 'valid', 'warnings']);

    const warnFile = path.join(tmpDir, 'epoch-seconds-warning.json');
    fs.writeFileSync(
      warnFile,
      JSON.stringify({
        schemaVersion: '1.0',
        diagramType: 'sequence',
        meta: { title: 'Warning Contract Check' },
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
            label: 'Ping',
            timestamp: 1735689600,
          },
        ],
      }),
      'utf8',
    );
    const warnJson = runCli(['validate', warnFile, '--json']);
    assert.equal(warnJson.status, 0);
    const parsedWarn = JSON.parse(warnJson.stdout);
    assert.equal(parsedWarn.valid, true);
    assert.deepEqual(parsedWarn.errors, []);
    assert.ok(Array.isArray(parsedWarn.warnings) && parsedWarn.warnings.length >= 1);
    assert.ok(parsedWarn.warnings.some((w) => w.code === 'W_EPOCH_SECONDS'));
    assert.deepEqual(Object.keys(parsedWarn).sort(), ['errors', 'file', 'valid', 'warnings']);
  });

  it('renders standalone, embedded, --parent-origin, dark/zh, and stdout HTML via render command', () => {
    const srcFile = path.join(EXAMPLES_DIR, 'multi-agent-workflow.json');
    const outFile = path.join(tmpDir, 'rendered.html');
    const res = runCli([
      'render',
      srcFile,
      '-o',
      outFile,
      '--theme',
      'dark',
      '--locale',
      'zh',
      '--title',
      'Custom Export Title',
    ]);
    assert.equal(res.status, 0);
    assert.equal(fs.existsSync(outFile), true);
    const html = fs.readFileSync(outFile, 'utf8');
    assert.match(html, /<html lang="zh-CN" data-theme="dark" data-skin="clean">/);
    assert.match(html, /<title>Custom Export Title<\/title>/);

    const studioRes = runCli(['render', srcFile, '-o', '-', '--skin', 'studio']);
    assert.equal(studioRes.status, 0);
    assert.match(studioRes.stdout, /data-skin="studio"/);

    const badSkinRes = runCli(['render', srcFile, '-o', '-', '--skin', 'invalid']);
    assert.equal(badSkinRes.status, 1);
    assert.match(badSkinRes.stderr, /Invalid --skin/);

    const stdoutRes = runCli([
      'render',
      srcFile,
      '-o',
      '-',
      '--embedded',
      '--parent-origin',
      'https://app.example.com',
    ]);
    assert.equal(stdoutRes.status, 0);
    assert.match(stdoutRes.stdout, /<body class="is-embedded">/);
    assert.match(stdoutRes.stdout, /"parentOrigin":"https:\/\/app\.example\.com"/);

    const staticRes = runCli(['render', srcFile, '-o', '-', '--no-interactive']);
    assert.equal(staticRes.status, 0);
    assert.equal(/<script\b/i.test(staticRes.stdout), false);
  });

  it('handles --open safely without cmd.exe shell injection and survives async ENOENT spawn errors (R1-03)', () => {
    const srcFile = path.join(EXAMPLES_DIR, 'cache-fallback-zh.json');
    // Filename containing cmd.exe metacharacters (& and %) to test BatBadBut immunity
    const outFile = path.join(tmpDir, 'safe&%PATH%.html');
    const logFile = path.join(tmpDir, 'spawn-mock.json');
    const importArg = createSpawnMockImportArg(logFile);

    const res = runCli(
      ['render', srcFile, '-o', outFile, '--open'],
      ROOT_DIR,
      ['--import', importArg],
      cleanOpenEnv(),
    );
    assert.equal(res.status, 0, `CLI crashed on mocked --open ENOENT: ${res.stderr}`);
    assert.equal(fs.existsSync(logFile), true, 'Expected mocked spawn to be invoked');

    const recorded = JSON.parse(fs.readFileSync(logFile, 'utf8'));
    assert.equal(recorded.shell, false, 'Browser opener must never invoke a shell');
    assert.notEqual(recorded.cmd.toLowerCase(), 'cmd');
    assert.notEqual(recorded.cmd.toLowerCase(), 'cmd.exe');
    if (process.platform === 'win32') {
      assert.equal(recorded.cmd, 'explorer.exe');
      assert.equal(recorded.windowsVerbatimArguments, true);
      assert.deepEqual(recorded.args, [`"${path.resolve(outFile)}"`]);
    } else {
      assert.deepEqual(recorded.args, [path.resolve(outFile)]);
    }
  });

  it('generates a valid starter spec with init and enforces --force', () => {
    const starterPath = path.join(tmpDir, 'starter.json');
    const initRes = runCli(['init', starterPath]);
    assert.equal(initRes.status, 0);
    assert.equal(fs.existsSync(starterPath), true);

    const valRes = runCli(['validate', starterPath]);
    assert.equal(valRes.status, 0);

    const refuseOverwrite = runCli(['init', starterPath]);
    assert.equal(refuseOverwrite.status, 1);
    assert.match(refuseOverwrite.stderr, /already exists/);

    const forceOverwrite = runCli(['init', starterPath, '--force']);
    assert.equal(forceOverwrite.status, 0);
  });

  it('lists all 5 bundled demos and renders a named demo cleanly', () => {
    const listRes = runCli(['demo', '--list']);
    assert.equal(listRes.status, 0);
    assert.match(listRes.stdout, /cache-fallback-zh/);
    assert.match(listRes.stdout, /microservices-incident/);
    assert.match(listRes.stdout, /multi-agent-workflow/);
    assert.match(listRes.stdout, /oauth-webhook-flow/);
    assert.match(listRes.stdout, /cicd-pipeline-failure/);

    const demoOut = path.join(tmpDir, 'demo-oauth.html');
    const renderDemo = runCli(['demo', 'oauth-webhook-flow', '-o', demoOut]);
    assert.equal(renderDemo.status, 0);
    assert.equal(fs.existsSync(demoOut), true);
    assert.ok(fs.readFileSync(demoOut, 'utf8').includes('<!doctype html>'));

    const unknownDemo = runCli(['demo', 'nonexistent-demo']);
    assert.equal(unknownDemo.status, 1);
    assert.match(unknownDemo.stderr, /not found/i);
  });

  it('defaults zero-arg demo to microservices-incident and enforces smart auto-open / --no-open rules', () => {
    const demoDir = path.join(tmpDir, 'demo-defaults');
    fs.mkdirSync(demoDir, { recursive: true });

    // 1. `insightify demo --no-open` defaults to microservices-incident without opening browser
    const noOpenLog = path.join(tmpDir, 'spawn-demo-no-open.json');
    const noOpenRes = runCli(
      ['demo', '--no-open'],
      demoDir,
      ['--import', createSpawnMockImportArg(noOpenLog)],
      cleanOpenEnv(),
    );
    assert.equal(noOpenRes.status, 0, `Expected exit 0, got stderr: ${noOpenRes.stderr}`);
    const defaultHtmlPath = path.join(demoDir, 'microservices-incident.html');
    assert.equal(fs.existsSync(defaultHtmlPath), true, 'Expected microservices-incident.html to be written');
    assert.ok(fs.readFileSync(defaultHtmlPath, 'utf8').includes('<!doctype html>'));
    assert.equal(fs.existsSync(noOpenLog), false, '--no-open must suppress browser launch');

    // 2. `insightify demo -o <tmp>` defaults to microservices-incident and skips browser auto-open
    const explicitOut = path.join(tmpDir, 'demo-default-explicit.html');
    const explicitOutLog = path.join(tmpDir, 'spawn-demo-out.json');
    const explicitOutRes = runCli(
      ['demo', '-o', explicitOut],
      demoDir,
      ['--import', createSpawnMockImportArg(explicitOutLog)],
      cleanOpenEnv(),
    );
    assert.equal(explicitOutRes.status, 0, `Expected exit 0, got stderr: ${explicitOutRes.stderr}`);
    assert.equal(fs.existsSync(explicitOut), true);
    assert.match(fs.readFileSync(explicitOut, 'utf8'), /<title>Checkout Timeout &amp; Payment Retry Storm<\/title>/);
    assert.equal(fs.existsSync(explicitOutLog), false, 'Explicit -o must not auto-open browser');

    // 3. `insightify demo multi-agent-workflow --no-open` writes named demo cleanly without opening browser
    const namedLog = path.join(tmpDir, 'spawn-demo-named-no-open.json');
    const namedRes = runCli(
      ['demo', 'multi-agent-workflow', '--no-open'],
      demoDir,
      ['--import', createSpawnMockImportArg(namedLog)],
      cleanOpenEnv(),
    );
    assert.equal(namedRes.status, 0, `Expected exit 0, got stderr: ${namedRes.stderr}`);
    const namedHtmlPath = path.join(demoDir, 'multi-agent-workflow.html');
    assert.equal(fs.existsSync(namedHtmlPath), true);
    assert.ok(fs.readFileSync(namedHtmlPath, 'utf8').includes('<!doctype html>'));
    assert.equal(fs.existsSync(namedLog), false, 'Named demo with --no-open must not open browser');

    // 4. Zero-arg interactive `insightify demo` auto-opens microservices-incident.html (verified via mocked spawn)
    const autoOpenDir = path.join(tmpDir, 'demo-auto-open');
    fs.mkdirSync(autoOpenDir, { recursive: true });
    const autoOpenLog = path.join(tmpDir, 'spawn-demo-auto-open.json');
    const autoOpenRes = runCli(
      ['demo'],
      autoOpenDir,
      ['--import', createSpawnMockImportArg(autoOpenLog)],
      cleanOpenEnv(),
    );
    assert.equal(autoOpenRes.status, 0, `Expected exit 0, got stderr: ${autoOpenRes.stderr}`);
    const autoOpenHtml = path.join(autoOpenDir, 'microservices-incident.html');
    assert.equal(fs.existsSync(autoOpenHtml), true);
    assert.equal(fs.existsSync(autoOpenLog), true, 'Interactive zero-arg demo should auto-open browser');
    const recordedAutoOpen = JSON.parse(fs.readFileSync(autoOpenLog, 'utf8'));
    assert.ok(
      recordedAutoOpen.args[0].includes(path.resolve(autoOpenHtml)),
      `Expected opener arg to target ${autoOpenHtml}, got ${JSON.stringify(recordedAutoOpen.args)}`,
    );

    // 5. `INSIGHTIFY_NO_OPEN=1` suppresses browser spawn even on zero-arg `insightify demo`
    const envNoOpenLog = path.join(tmpDir, 'spawn-demo-env-no-open.json');
    const envNoOpenRes = runCli(
      ['demo'],
      autoOpenDir,
      ['--import', createSpawnMockImportArg(envNoOpenLog)],
      { ...cleanOpenEnv(), INSIGHTIFY_NO_OPEN: '1' },
    );
    assert.equal(envNoOpenRes.status, 0);
    assert.equal(fs.existsSync(envNoOpenLog), false, 'INSIGHTIFY_NO_OPEN=1 must suppress browser launch');

    // 6. Explicit `-o <tmp> --open` overrides the script-friendly default; last of --open/--no-open wins
    const outOpenLog = path.join(tmpDir, 'spawn-demo-out-open.json');
    const outOpenRes = runCli(
      ['demo', '-o', explicitOut, '--open'],
      demoDir,
      ['--import', createSpawnMockImportArg(outOpenLog)],
      cleanOpenEnv(),
    );
    assert.equal(outOpenRes.status, 0);
    assert.equal(fs.existsSync(outOpenLog), true, 'Explicit --open with -o should open browser');

    const lastNoOpenLog = path.join(tmpDir, 'spawn-demo-last-no-open.json');
    const lastNoOpenRes = runCli(
      ['demo', '--open', '--no-open'],
      demoDir,
      ['--import', createSpawnMockImportArg(lastNoOpenLog)],
      cleanOpenEnv(),
    );
    assert.equal(lastNoOpenRes.status, 0);
    assert.equal(fs.existsSync(lastNoOpenLog), false, 'Last flag (--no-open) must win over earlier --open');

    const lastOpenLog = path.join(tmpDir, 'spawn-demo-last-open.json');
    const lastOpenRes = runCli(
      ['demo', '-o', explicitOut, '--no-open', '--open'],
      demoDir,
      ['--import', createSpawnMockImportArg(lastOpenLog)],
      cleanOpenEnv(),
    );
    assert.equal(lastOpenRes.status, 0);
    assert.equal(fs.existsSync(lastOpenLog), true, 'Last flag (--open) must win over earlier --no-open');

    // 7. `--list` still rejects `--no-open` / `--open`
    const listNoOpen = runCli(['demo', '--list', '--no-open']);
    assert.equal(listNoOpen.status, 1);
    assert.match(listNoOpen.stderr, /Unexpected argument/);

    // 8. `render` still requires `--open` and respects `--no-open` & `INSIGHTIFY_NO_OPEN=1`
    const srcFile = path.join(EXAMPLES_DIR, 'cache-fallback-zh.json');
    const renderOut = path.join(tmpDir, 'render-open-rules.html');

    const renderDefaultLog = path.join(tmpDir, 'spawn-render-default.json');
    const renderDefaultRes = runCli(
      ['render', srcFile, '-o', renderOut],
      ROOT_DIR,
      ['--import', createSpawnMockImportArg(renderDefaultLog)],
      cleanOpenEnv(),
    );
    assert.equal(renderDefaultRes.status, 0);
    assert.equal(fs.existsSync(renderDefaultLog), false, 'render without --open must not open browser');

    const renderNoOpenLog = path.join(tmpDir, 'spawn-render-no-open.json');
    const renderNoOpenRes = runCli(
      ['render', srcFile, '-o', renderOut, '--open', '--no-open'],
      ROOT_DIR,
      ['--import', createSpawnMockImportArg(renderNoOpenLog)],
      cleanOpenEnv(),
    );
    assert.equal(renderNoOpenRes.status, 0);
    assert.equal(fs.existsSync(renderNoOpenLog), false, 'render --open --no-open must not open browser');

    const renderEnvNoOpenLog = path.join(tmpDir, 'spawn-render-env-no-open.json');
    const renderEnvNoOpenRes = runCli(
      ['render', srcFile, '-o', renderOut, '--open'],
      ROOT_DIR,
      ['--import', createSpawnMockImportArg(renderEnvNoOpenLog)],
      { ...cleanOpenEnv(), INSIGHTIFY_NO_OPEN: '1' },
    );
    assert.equal(renderEnvNoOpenRes.status, 0);
    assert.equal(fs.existsSync(renderEnvNoOpenLog), false, 'render --open must respect INSIGHTIFY_NO_OPEN=1');
  });

  it('parses demo -l/--list inside parseRenderFlags so flag-like option values are not misread (C-04)', () => {
    const titleDashLOut = path.join(tmpDir, 'demo-title-l.html');
    const titleDashL = runCli([
      'demo',
      'microservices-incident',
      '--title',
      '-l',
      '-o',
      titleDashLOut,
    ]);
    assert.equal(titleDashL.status, 0, `Expected exit 0, got stderr: ${titleDashL.stderr}`);
    assert.match(fs.readFileSync(titleDashLOut, 'utf8'), /<title>-l<\/title>/);

    const titleDashHOut = path.join(tmpDir, 'demo-title-h.html');
    const titleDashH = runCli([
      'demo',
      'microservices-incident',
      '--title',
      '-h',
      '-o',
      titleDashHOut,
    ]);
    assert.equal(titleDashH.status, 0, `Expected exit 0, got stderr: ${titleDashH.stderr}`);
    assert.match(fs.readFileSync(titleDashHOut, 'utf8'), /<title>-h<\/title>/);

    const outDashHDir = path.join(tmpDir, 'out-dash-h');
    fs.mkdirSync(outDashHDir, { recursive: true });
    const outDashH = runCli(['demo', 'microservices-incident', '-o', '-h'], outDashHDir);
    assert.equal(outDashH.status, 0, `Expected exit 0, got stderr: ${outDashH.stderr}`);
    assert.ok(fs.existsSync(path.join(outDashHDir, '-h')), 'Expected -o -h to write file "-h" instead of printing help');
    assert.ok(fs.readFileSync(path.join(outDashHDir, '-h'), 'utf8').includes('<!doctype html>'));

    const listShort = runCli(['demo', '-l']);
    assert.equal(listShort.status, 0);
    assert.match(listShort.stdout, /microservices-incident/);

    const listExtraPos = runCli(['demo', '--list', 'microservices-incident']);
    assert.equal(listExtraPos.status, 1);
    assert.match(listExtraPos.stderr, /Unexpected argument/);

    const listExtraFlag = runCli(['demo', '--list', '--theme', 'dark']);
    assert.equal(listExtraFlag.status, 1);
    assert.match(listExtraFlag.stderr, /Unexpected argument/);

    const renderRejectList = runCli(['render', path.join(EXAMPLES_DIR, 'cache-fallback-zh.json'), '-l']);
    assert.equal(renderRejectList.status, 1);
    assert.match(renderRejectList.stderr, /Unknown option/);
  });

  it('returns exit code 1 for unknown CLI commands', () => {
    const res = runCli(['bogus-command']);
    assert.equal(res.status, 1);
    assert.match(res.stderr, /Unknown command/);
  });

  it('produces a clean npm pack tarball with required runtime/doc files and zero assets/tests/maps (R1-23, R1-24)', () => {
    const res =
      process.platform === 'win32'
        ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm pack --dry-run --json'], {
            cwd: ROOT_DIR,
            encoding: 'utf8',
            windowsHide: true,
          })
        : spawnSync('npm', ['pack', '--dry-run', '--json'], {
            cwd: ROOT_DIR,
            encoding: 'utf8',
          });
    assert.equal(res.status, 0, `npm pack --dry-run failed: ${res.stderr}`);
    const parsed = JSON.parse(res.stdout);
    assert.ok(Array.isArray(parsed) && parsed.length === 1);
    assert.equal(parsed[0].name, '@hect0x7/insightify');

    const paths = new Set(parsed[0].files.map((f) => f.path));
    for (const required of [
      'package.json',
      'LICENSE',
      'README.md',
      'README.zh-CN.md',
      'SKILL.md',
      'dist/index.js',
      'dist/index.d.ts',
      'dist/cli.js',
      'schemas/sequence.schema.json',
      'examples/cache-fallback-zh.json',
      'examples/microservices-incident.json',
      'examples/multi-agent-workflow.json',
      'examples/oauth-webhook-flow.json',
      'examples/cicd-pipeline-failure.json',
    ]) {
      assert.equal(paths.has(required), true, `Missing required file in npm pack: ${required}`);
    }

    for (const p of paths) {
      assert.equal(p.endsWith('.map'), false, `Source/declaration map should not be packed: ${p}`);
      assert.equal(p.startsWith('assets/'), false, `assets/ should not be packed: ${p}`);
      assert.equal(p.startsWith('tests/'), false, `tests/ should not be packed: ${p}`);
      assert.equal(p.startsWith('playground/'), false, `playground/ should not be packed: ${p}`);
      assert.equal(p.startsWith('showcase/'), false, `showcase/ should not be packed: ${p}`);
    }
  });
});
