#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  compile,
  formatValidationErrors,
  validateJson,
} from './index.js';
import type {
  InsightSpec,
  Locale,
  RenderOptions,
  SkinMode,
  ThemeMode,
  ValidationWarning,
} from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const EXAMPLES_DIR = path.join(PKG_ROOT, 'examples');
const DEFAULT_DEMO_NAME = 'microservices-incident';

function readPackageVersion(): string {
  try {
    const pkgPath = path.join(PKG_ROOT, 'package.json');
    const raw = fs.readFileSync(pkgPath, 'utf8');
    const parsed = JSON.parse(raw) as { version?: string };
    return parsed.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function printHelp(subcommand?: string): void {
  const version = readPackageVersion();
  if (subcommand === 'validate') {
    process.stdout.write(`Usage: insightify validate <file.json | -> [--json]

Validate a Sequence Insight JSON specification against schema v1.0.

Options:
  --json           Emit machine-readable JSON validation output
  -h, --help       Show this help message
  -v, --version    Show CLI version
`);
    return;
  }
  if (subcommand === 'render') {
    process.stdout.write(`Usage: insightify render <file.json | -> [-o <out.html | ->] [options]

Compile a Sequence Insight JSON specification into standalone interactive HTML.

Options:
  -o, --out <file>         Output HTML file path (use "-" for stdout)
  --skin <style>           Initial visual skin: clean | studio (default: clean)
  --theme <mode>           Initial theme: light | dark | auto
  --locale <lang>          Initial UI language: en | zh
  --embedded               Omit standalone outer header/footer for iframe embedding
  --parent-origin <url>    Trusted parent origin for embedded postMessage bridge
  --no-interactive         Render static HTML without client-side scripts
  --title <text>           Override HTML document <title>
  --open                   Open generated HTML in the default browser
  --no-open                Do not open the default browser (last of --open/--no-open wins)
  -h, --help               Show this help message
  -v, --version            Show CLI version
`);
    return;
  }
  if (subcommand === 'init') {
    process.stdout.write(`Usage: insightify init [out.json] [--force]

Generate a minimal, schema-valid starter JSON specification (default: insightify.json).

Options:
  -f, --force      Overwrite target file if it already exists
  -h, --help       Show this help message
  -v, --version    Show CLI version
`);
    return;
  }
  if (subcommand === 'demo') {
    process.stdout.write(`Usage: insightify demo [--list | [name] [-o <out.html>] [render options]]

Open the flagship example (${DEFAULT_DEMO_NAME}) or any bundled diagram from examples/.
Opens in the default browser automatically unless -o/--out or --no-open is specified.

Options:
  -l, --list               List bundled example diagrams
  -o, --out <file>         Output HTML file path (use "-" for stdout; disables auto-open unless --open is set)
  --skin <style>           Initial visual skin: clean | studio (default: clean)
  --theme <mode>           Initial theme: light | dark | auto
  --locale <lang>          Initial UI language: en | zh
  --embedded               Omit standalone outer header/footer for iframe embedding
  --parent-origin <url>    Trusted parent origin for embedded postMessage bridge
  --no-interactive         Render static HTML without client-side scripts
  --title <text>           Override HTML document <title>
  --open                   Open generated HTML in the default browser (last of --open/--no-open wins)
  --no-open                Do not open the default browser (or set INSIGHTIFY_NO_OPEN=1)
  -h, --help               Show this help message
  -v, --version            Show CLI version
`);
    return;
  }

  process.stdout.write(`insightify v${version} — JSON-to-Interactive-HTML sequence insight compiler

Usage:
  insightify validate <file.json> [--json]
  insightify render <file.json> [-o <out.html>] [options]
  insightify init [out.json] [--force]
  insightify demo [--list | [name] [-o <out.html>] [options]]
  insightify --help | --version

Render Options:
  -o, --out <file>         Output HTML file path (use "-" for stdout)
  --skin <style>           Initial visual skin: clean | studio (default: clean)
  --theme <mode>           Initial theme: light | dark | auto (default: spec or auto)
  --locale <lang>          Initial UI language: en | zh (default: spec or en)
  --embedded               Omit standalone outer header/footer for iframe embedding
  --parent-origin <url>    Trusted parent origin for embedded postMessage bridge
  --no-interactive         Render static HTML without client-side scripts
  --title <text>           Override HTML document <title>
  --open                   Open generated HTML in the default browser
  --no-open                Do not open the default browser (last of --open/--no-open wins)

Validate Options:
  --json                   Emit machine-readable JSON validation output

Init Options:
  -f, --force              Overwrite target file if it already exists

Demo Options:
  -l, --list               List bundled example diagrams from examples/
  (default: renders ${DEFAULT_DEMO_NAME} and opens in browser unless -o/--out or --no-open is set)
`);
}

function readInputText(fileArg: string): string {
  if (fileArg === '-') {
    return fs.readFileSync(0, 'utf8');
  }
  return fs.readFileSync(fileArg, 'utf8');
}

function printWarnings(warnings?: ValidationWarning[]): void {
  if (!warnings || warnings.length === 0) return;
  for (const w of warnings) {
    process.stderr.write(`Warning [${w.code}] at ${w.path}: ${w.message}\n`);
  }
}

/**
 * Opens a generated HTML file in the user's default browser without invoking a shell
 * (avoiding cmd.exe argument injection on Windows) and handles async spawn errors safely.
 * Skipped when INSIGHTIFY_NO_OPEN=1 is set in the environment.
 */
function openInBrowser(targetPath: string): void {
  if (process.env.INSIGHTIFY_NO_OPEN === '1') {
    return;
  }
  const absPath = path.resolve(targetPath);
  if (/[\0\r\n"]/.test(absPath)) {
    return;
  }
  const platform = process.platform;
  try {
    let child;
    if (platform === 'win32') {
      child = spawn('explorer.exe', [`"${absPath}"`], {
        windowsVerbatimArguments: true,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
    } else if (platform === 'darwin') {
      child = spawn('open', [absPath], { detached: true, stdio: 'ignore' });
    } else {
      child = spawn('xdg-open', [absPath], { detached: true, stdio: 'ignore' });
    }
    child.on('error', () => {
      // Ignore missing opener binary in headless environments.
    });
    child.unref();
  } catch {
    // Best-effort browser launch; ignore headless environments.
  }
}

function parseRenderFlags(
  args: string[],
  config: { allowList?: boolean } = {},
): {
  help: boolean;
  version: boolean;
  list: boolean;
  firstRenderFlag?: string;
  positionals: string[];
  outPath?: string;
  open?: boolean;
  options: RenderOptions;
} {
  let help = false;
  let version = false;
  let list = false;
  let firstRenderFlag: string | undefined;
  const positionals: string[] = [];
  let outPath: string | undefined;
  let open: boolean | undefined;
  const options: RenderOptions = {};
  const markRenderFlag = (flag: string) => {
    if (!firstRenderFlag) firstRenderFlag = flag;
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '-v' || arg === '--version') {
      version = true;
    } else if (config.allowList && (arg === '-l' || arg === '--list')) {
      list = true;
    } else if (arg === '-o' || arg === '--out') {
      const next = args[i + 1];
      if (!next) throw new Error(`Missing value for ${arg}`);
      markRenderFlag(arg);
      outPath = next;
      i += 1;
    } else if (arg === '--skin') {
      const next = args[i + 1];
      if (next !== 'clean' && next !== 'studio') {
        throw new Error(`Invalid --skin "${next ?? ''}". Expected: clean | studio`);
      }
      markRenderFlag(arg);
      options.skin = next as SkinMode;
      i += 1;
    } else if (arg === '--theme') {
      const next = args[i + 1];
      if (next !== 'light' && next !== 'dark' && next !== 'auto') {
        throw new Error(`Invalid --theme "${next ?? ''}". Expected: light | dark | auto`);
      }
      markRenderFlag(arg);
      options.theme = next as ThemeMode;
      i += 1;
    } else if (arg === '--locale') {
      const next = args[i + 1];
      if (next !== 'en' && next !== 'zh') {
        throw new Error(`Invalid --locale "${next ?? ''}". Expected: en | zh`);
      }
      markRenderFlag(arg);
      options.locale = next as Locale;
      i += 1;
    } else if (arg === '--title') {
      const next = args[i + 1];
      if (!next) throw new Error('Missing value for --title');
      markRenderFlag(arg);
      options.title = next;
      i += 1;
    } else if (arg === '--parent-origin') {
      const next = args[i + 1];
      if (!next) throw new Error('Missing value for --parent-origin');
      markRenderFlag(arg);
      options.parentOrigin = next;
      i += 1;
    } else if (arg === '--embedded') {
      markRenderFlag(arg);
      options.embedded = true;
    } else if (arg === '--no-interactive') {
      markRenderFlag(arg);
      options.interactive = false;
    } else if (arg === '--open') {
      markRenderFlag(arg);
      open = true;
    } else if (arg === '--no-open') {
      markRenderFlag(arg);
      open = false;
    } else if (arg.startsWith('-') && arg !== '-') {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }

  return { help, version, list, firstRenderFlag, positionals, outPath, open, options };
}

function cmdValidate(args: string[]): number {
  let asJson = false;
  const positionals: string[] = [];

  for (const arg of args) {
    if (arg === '-h' || arg === '--help') {
      printHelp('validate');
      return 0;
    }
    if (arg === '-v' || arg === '--version') {
      process.stdout.write(`${readPackageVersion()}\n`);
      return 0;
    }
    if (arg === '--json') asJson = true;
    else if (arg.startsWith('-') && arg !== '-') {
      process.stderr.write(`Error: Unknown option "${arg}"\n`);
      return 1;
    } else {
      positionals.push(arg);
    }
  }

  if (positionals.length === 0) {
    process.stderr.write('Error: Missing input file. Usage: insightify validate <file.json> [--json]\n');
    return 1;
  }
  if (positionals.length > 1) {
    process.stderr.write(`Error: Unexpected extra argument "${positionals[1]}". Expected exactly 1 input file.\n`);
    return 1;
  }

  const fileArg = positionals[0];
  let raw: string;
  try {
    raw = readInputText(fileArg);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (asJson) {
      process.stdout.write(
        `${JSON.stringify({ valid: false, file: fileArg, errors: [{ code: 'E_IO', path: '$', message: msg }], warnings: [] }, null, 2)}\n`,
      );
    } else {
      process.stderr.write(`Error reading "${fileArg}": ${msg}\n`);
    }
    return 1;
  }

  const result = validateJson(raw);
  if (asJson) {
    process.stdout.write(
      `${JSON.stringify(
        {
          valid: result.valid,
          file: fileArg,
          errors: result.errors,
          warnings: result.warnings ?? [],
        },
        null,
        2,
      )}\n`,
    );
    return result.valid ? 0 : 1;
  }

  if (result.valid && result.data) {
    printWarnings(result.warnings);
    process.stdout.write(
      `OK: ${fileArg} is valid (${result.data.participants.length} participants, ${result.data.events.length} events)\n`,
    );
    return 0;
  }

  process.stderr.write(
    `Invalid spec "${fileArg}" (${result.errors.length} error${result.errors.length === 1 ? '' : 's'}):\n${formatValidationErrors(result.errors)}\n`,
  );
  return 1;
}

function renderFileToOutput(
  fileArg: string,
  outPath: string | undefined,
  options: RenderOptions,
  open: boolean,
): number {
  let raw: string;
  try {
    raw = readInputText(fileArg);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Error reading "${fileArg}": ${msg}\n`);
    return 1;
  }

  const compiled = compile(raw, options);
  if (!compiled.valid || !compiled.html || !compiled.diagram) {
    process.stderr.write(
      `Validation failed for "${fileArg}" (${compiled.errors.length} error${compiled.errors.length === 1 ? '' : 's'}):\n${formatValidationErrors(compiled.errors)}\n`,
    );
    return 1;
  }

  printWarnings(compiled.warnings);

  const targetOut =
    outPath ??
    (fileArg === '-'
      ? '-'
      : path.join(path.dirname(fileArg), `${path.basename(fileArg, path.extname(fileArg))}.html`));

  if (targetOut === '-') {
    process.stdout.write(compiled.html);
    return 0;
  }

  try {
    fs.mkdirSync(path.dirname(path.resolve(targetOut)), { recursive: true });
    fs.writeFileSync(targetOut, compiled.html, 'utf8');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Error writing "${targetOut}": ${msg}\n`);
    return 1;
  }

  const kb = (Buffer.byteLength(compiled.html, 'utf8') / 1024).toFixed(1);
  const { stats } = compiled.diagram;
  process.stdout.write(
    `Rendered ${targetOut} (${kb} KB · ${stats.participantCount} participants · ${stats.eventCount} events · ${stats.issueCount} issues)\n`,
  );

  if (open) {
    openInBrowser(targetOut);
  }
  return 0;
}

function cmdRender(args: string[]): number {
  let parsed: ReturnType<typeof parseRenderFlags>;
  try {
    parsed = parseRenderFlags(args);
  } catch (err) {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    return 1;
  }

  if (parsed.help) {
    printHelp('render');
    return 0;
  }
  if (parsed.version) {
    process.stdout.write(`${readPackageVersion()}\n`);
    return 0;
  }

  if (parsed.positionals.length === 0) {
    process.stderr.write('Error: Missing input file. Usage: insightify render <file.json> [-o <out.html>]\n');
    return 1;
  }
  if (parsed.positionals.length > 1) {
    process.stderr.write(
      `Error: Unexpected extra argument "${parsed.positionals[1]}". Expected exactly 1 input file.\n`,
    );
    return 1;
  }

  return renderFileToOutput(parsed.positionals[0], parsed.outPath, parsed.options, parsed.open === true);
}

function createStarterSpec(): InsightSpec {
  return {
    schemaVersion: '1.0',
    diagramType: 'sequence',
    meta: {
      title: 'API Request Sequence',
      subtitle: 'Starter sequence diagram generated by insightify init',
      locale: 'en',
      theme: 'auto',
      source: 'starter-template',
      tags: ['api', 'starter'],
    },
    header: {
      identities: [
        { label: 'Trace ID', value: 'trc_9f42b810c1a4', copyable: true },
        { label: 'Region', value: 'us-east-1', copyable: true },
      ],
      verdict: {
        label: 'Outcome',
        category: 'Completed',
        status: '200 OK',
        tone: 'success',
        summary: 'Authentication succeeded and the upstream service returned a cached response within SLA.',
      },
    },
    participants: [
      { id: 'client', label: 'Web Client', sublabel: 'Browser', color: '#0ea5e9' },
      { id: 'gateway', label: 'API Gateway', sublabel: 'Edge Proxy', color: '#6366f1' },
      { id: 'auth', label: 'Auth Service', sublabel: 'JWT Verify', color: '#10b981' },
      { id: 'orders', label: 'Orders API', sublabel: 'v2.4', color: '#f59e0b' },
    ],
    segments: [
      {
        id: 'seg-req',
        label: 'GET /v2/orders/ord_1042',
        owner: 'gateway',
        fromEventId: 'ev-1',
        toEventId: 'ev-4',
      },
    ],
    events: [
      {
        id: 'ev-1',
        from: 'client',
        to: 'gateway',
        kind: 'message',
        display: 'inline',
        label: 'GET /v2/orders/ord_1042 with Bearer token',
        timestamp: '2026-01-15T10:00:00.000Z',
        timeline: { include: true, role: 'left', speaker: 'Web Client' },
      },
      {
        id: 'ev-2',
        from: 'gateway',
        to: 'auth',
        kind: 'call',
        style: 'tool',
        label: 'verify_jwt',
        summary: 'Token signature and scope validated',
        timestamp: '2026-01-15T10:00:00.012Z',
        durationMs: 14,
        status: 'ok',
        detail: {
          description: 'Validates RS256 token signature against rotating JWKS and verifies orders:read scope.',
          io: {
            input: { issuer: 'https://auth.example.com', requiredScope: 'orders:read' },
            output: { valid: true, subject: 'usr_7841', expiresInSec: 1840 },
          },
        },
      },
      {
        id: 'ev-3',
        from: 'gateway',
        to: 'orders',
        kind: 'call',
        style: 'tool',
        label: 'fetch_order',
        summary: 'Loaded order summary from read replica',
        timestamp: '2026-01-15T10:00:00.030Z',
        durationMs: 42,
        status: 'ok',
        badges: [{ text: 'cache miss', tone: 'info', icon: 'info' }],
        detail: {
          fields: [
            { label: 'Order ID', value: 'ord_1042' },
            { label: 'Replica', value: 'pg-read-02' },
          ],
          io: {
            input: { orderId: 'ord_1042', includeItems: true },
            output: { ok: true, status: 'CONFIRMED', itemCount: 3, totalCents: 14900 },
          },
        },
      },
      {
        id: 'ev-4',
        from: 'gateway',
        to: 'client',
        kind: 'message',
        style: 'emphasis',
        label: '200 OK · Order ord_1042 payload',
        timestamp: '2026-01-15T10:00:00.082Z',
        durationMs: 82,
        status: 'ok',
        timeline: { include: true, role: 'right', speaker: 'API Gateway' },
      },
    ],
  };
}

function cmdInit(args: string[]): number {
  let force = false;
  const positionals: string[] = [];

  for (const arg of args) {
    if (arg === '-h' || arg === '--help') {
      printHelp('init');
      return 0;
    }
    if (arg === '-v' || arg === '--version') {
      process.stdout.write(`${readPackageVersion()}\n`);
      return 0;
    }
    if (arg === '--force' || arg === '-f') force = true;
    else if (arg.startsWith('-')) {
      process.stderr.write(`Error: Unknown option "${arg}"\n`);
      return 1;
    } else {
      positionals.push(arg);
    }
  }

  if (positionals.length > 1) {
    process.stderr.write(
      `Error: Unexpected extra argument "${positionals[1]}". Expected at most 1 output path.\n`,
    );
    return 1;
  }

  const outFile = positionals[0] || 'insightify.json';
  if (fs.existsSync(outFile) && !force) {
    process.stderr.write(`Error: "${outFile}" already exists. Pass --force to overwrite.\n`);
    return 1;
  }

  const spec = createStarterSpec();
  try {
    fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
    fs.writeFileSync(outFile, `${JSON.stringify(spec, null, 2)}\n`, 'utf8');
  } catch (err) {
    process.stderr.write(`Error writing "${outFile}": ${err instanceof Error ? err.message : String(err)}\n`);
    return 1;
  }

  process.stdout.write(`Created starter spec at ${outFile}\n`);
  process.stdout.write(`Next: insightify render ${outFile}\n`);
  return 0;
}

interface DemoEntry {
  name: string;
  filePath: string;
  title: string;
  participants: number;
  events: number;
}

function listBundledDemos(): DemoEntry[] {
  if (!fs.existsSync(EXAMPLES_DIR)) return [];
  const entries = fs
    .readdirSync(EXAMPLES_DIR)
    .filter((f) => f.toLowerCase().endsWith('.json'))
    .sort();
  const demos: DemoEntry[] = [];
  for (const file of entries) {
    const filePath = path.join(EXAMPLES_DIR, file);
    const name = path.basename(file, '.json');
    let title = name;
    let participants = 0;
    let events = 0;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<InsightSpec>;
      if (parsed.meta?.title) title = parsed.meta.title;
      if (Array.isArray(parsed.participants)) participants = parsed.participants.length;
      if (Array.isArray(parsed.events)) events = parsed.events.length;
    } catch {
      // Skip metadata inspection failure; render/validate will surface schema errors if chosen.
    }
    demos.push({ name, filePath, title, participants, events });
  }
  return demos;
}

function cmdDemo(args: string[]): number {
  let parsed: ReturnType<typeof parseRenderFlags>;
  try {
    parsed = parseRenderFlags(args, { allowList: true });
  } catch (err) {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    return 1;
  }

  if (parsed.help) {
    printHelp('demo');
    return 0;
  }
  if (parsed.version) {
    process.stdout.write(`${readPackageVersion()}\n`);
    return 0;
  }

  const demos = listBundledDemos();

  if (parsed.list) {
    const unexpected = parsed.positionals[0] ?? parsed.firstRenderFlag;
    if (unexpected) {
      process.stderr.write(`Error: Unexpected argument "${unexpected}" with --list.\n`);
      return 1;
    }
    if (demos.length === 0) {
      process.stdout.write('No bundled examples found in examples/.\n');
      return 0;
    }
    process.stdout.write('Bundled Insightify demos:\n');
    for (const demo of demos) {
      process.stdout.write(
        `  - ${demo.name}  —  ${demo.title} (${demo.participants} participants, ${demo.events} events)\n`,
      );
    }
    process.stdout.write(
      `\nOpen a demo:\n  insightify demo [name]        (defaults to ${DEFAULT_DEMO_NAME})\n  insightify demo <name> -o demo.html\n`,
    );
    return 0;
  }

  if (parsed.positionals.length > 1) {
    process.stderr.write(
      `Error: Unexpected extra argument "${parsed.positionals[1]}". Expected at most 1 demo name.\n`,
    );
    return 1;
  }

  const query = parsed.positionals[0] ?? DEFAULT_DEMO_NAME;
  const normalizedQuery = query.replace(/\.json$/i, '').toLowerCase();
  const match = demos.find((d) => d.name.toLowerCase() === normalizedQuery);
  if (!match) {
    const names = demos.map((d) => d.name).join(', ') || '(none)';
    process.stderr.write(`Error: Demo "${query}" not found. Available demos: ${names}\n`);
    return 1;
  }

  const defaultOut = path.join(process.cwd(), `${match.name}.html`);
  const shouldOpen = parsed.open !== undefined ? parsed.open : parsed.outPath === undefined;
  return renderFileToOutput(match.filePath, parsed.outPath ?? defaultOut, parsed.options, shouldOpen);
}

function main(argv: string[]): number {
  const [command, ...rest] = argv;

  if (!command || command === '--help' || command === '-h' || command === 'help') {
    printHelp(rest[0]);
    return 0;
  }

  if (command === '--version' || command === '-v') {
    process.stdout.write(`${readPackageVersion()}\n`);
    return 0;
  }

  switch (command) {
    case 'validate':
      return cmdValidate(rest);
    case 'render':
      return cmdRender(rest);
    case 'init':
      return cmdInit(rest);
    case 'demo':
      return cmdDemo(rest);
    default:
      process.stderr.write(`Error: Unknown command "${command}". Run "insightify --help" for usage.\n`);
      return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
