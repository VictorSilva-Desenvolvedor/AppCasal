/**
 * sync-tokens (design-tokens skill): generate design tokens from a palette + typography JSON
 * (default <projectRoot>/.atelier/brand.json, or --brand <file>).
 *
 * API:
 *   import { syncTokens } from '<skill dir>/scripts/sync-tokens.mjs';
 *   const written = await syncTokens({ projectRoot, outDir: 'dist/tokens', targets: ['css', 'dts'] });
 *
 * CLI:
 *   node sync-tokens.mjs [projectRoot] [--root <dir>] [--brand <file>] [--out <dir>] [--targets css,tailwind,dts,figma]
 */
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { emitCss } from './emitters/css.mjs';
import { emitDts } from './emitters/dts.mjs';
import { emitFigmaVariables } from './emitters/figma.mjs';
import { emitJs } from './emitters/js.mjs';
import { emitTailwind } from './emitters/tailwind.mjs';

// ---------------------------------------------------------------------------
// Self-contained helpers (upstream keeps these in lib/ and the brand-memory skill)
// ---------------------------------------------------------------------------

/** A missing or invalid token source. `fix` says how to repair it. */
export class PreflightError extends Error {
  constructor(message, { code, fix, cause, errors } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'PreflightError';
    this.code = code;
    this.fix = fix;
    if (errors) this.errors = errors;
  }
}

/** True when this module is the script Node was started with (false under node -e/-p). */
export function isMain(metaUrl, argv1 = process.argv[1], execArgv = process.execArgv) {
  if (!argv1 || !metaUrl) return false;
  if (execArgv.some((a) => /^(?:-[ep]+|--eval|--print)(?:=|$)/.test(a))) return false;
  let self;
  try {
    self = fileURLToPath(metaUrl);
  } catch {
    return false;
  }
  const same = process.platform === 'win32' ? (a, b) => a.toLowerCase() === b.toLowerCase() : (a, b) => a === b;
  for (const real of [realpathSync, realpathSync.native]) {
    try {
      if (same(real(argv1), real(self))) return true;
    } catch {
      // try the next resolver
    }
  }
  return false;
}

/** `sync-tokens: <message>` plus `\n  Fix: <fix>` when present. */
export function formatError(err) {
  const fix = err && typeof err === 'object' && typeof err.fix === 'string' && err.fix ? err.fix : null;
  const msg = err instanceof Error ? err.message || err.name : String(err?.message ?? err);
  return `sync-tokens: ${msg}${fix ? `\n  Fix: ${fix}` : ''}`;
}

/** Default token source inside a project: the same path the upstream brand file uses. */
export function brandFilePath(projectRoot) {
  return join(projectRoot, '.atelier', 'brand.json');
}

const KEY_RE = /^[a-zA-Z][a-zA-Z0-9_-]*$/;
const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
// eslint-disable-next-line no-control-regex
const FONT_RE = /^[^<>{};\\\u0000-\u001F\u007F-\u009F]*$/;
const SLOTS_ALLOWED = ['display', 'body', 'mono'];

const kindOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Validate the two sections token generation reads (palette, typography) with the
 * same rules as the upstream brand schema. Other top-level keys are ignored, so a
 * full upstream brand.json is accepted as is.
 * @returns {string[]} problems; empty when valid
 */
export function validateTokenSource(cfg) {
  if (!isObject(cfg)) return [`(root): must be a JSON object (got ${kindOf(cfg)})`];
  const errors = [];
  const { palette, typography } = cfg;
  if (!isObject(palette)) {
    errors.push(`/palette: must be an object of name -> hex color (got ${kindOf(palette)})`);
  } else {
    const keys = Object.keys(palette);
    if (keys.length === 0) errors.push('/palette: needs at least one color');
    for (const k of keys) {
      if (!KEY_RE.test(k)) errors.push(`/palette/${k}: name must start with a letter and use only letters, digits, _ or -`);
      if (typeof palette[k] !== 'string' || !HEX_RE.test(palette[k])) {
        errors.push(`/palette/${k}: must be #rgb, #rrggbb or #rrggbbaa (got ${JSON.stringify(palette[k])})`);
      }
    }
  }
  if (!isObject(typography)) {
    errors.push(`/typography: must be an object with body (and optional display, mono) (got ${kindOf(typography)})`);
  } else {
    for (const k of Object.keys(typography)) {
      if (!SLOTS_ALLOWED.includes(k)) errors.push(`/typography/${k}: unknown slot; use display, body or mono`);
    }
    if (typeof typography.body !== 'string' || typography.body.length === 0) {
      errors.push('/typography/body: required, a non-empty CSS font-family stack');
    }
    for (const k of SLOTS_ALLOWED) {
      const v = typography[k];
      if (v === undefined) continue;
      if (typeof v !== 'string') {
        errors.push(`/typography/${k}: must be a string`);
        continue;
      }
      if (v.length > 300) errors.push(`/typography/${k}: longer than 300 characters`);
      if (!FONT_RE.test(v)) errors.push(`/typography/${k}: < > { } ; backslash and control characters are not allowed`);
    }
  }
  return errors;
}

/** Read and validate a token source file. UTF-8/UTF-16 BOM tolerant; every error names the file. */
export function loadBrand(projectRoot, brandFile) {
  const filePath = brandFile ? resolve(projectRoot, brandFile) : brandFilePath(projectRoot);
  if (!existsSync(filePath)) {
    throw new PreflightError(`token source not found at ${filePath}`, {
      code: 'BRAND_NOT_FOUND',
      fix: 'Create it (see reference/token-source.md in the design-tokens skill) or pass --brand <file>.',
    });
  }
  let bytes;
  try {
    bytes = readFileSync(filePath);
  } catch (err) {
    const reason = err.code === 'EISDIR' ? 'it is a directory, not a file' : err.message;
    throw new PreflightError(`cannot read ${filePath}: ${reason}`, { code: 'BRAND_UNREADABLE', cause: err });
  }
  let text;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = bytes.subarray(2).toString('utf16le');
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) text = Buffer.from(bytes.subarray(2)).swap16().toString('utf16le');
  else text = bytes.toString('utf8').replace(/^﻿/, '');
  let cfg;
  try {
    cfg = JSON.parse(text);
  } catch (err) {
    const detail = `not valid JSON (${err.message})`;
    throw new PreflightError(`invalid ${filePath}: ${detail}`, { code: 'BRAND_INVALID', errors: [detail], cause: err });
  }
  const errors = validateTokenSource(cfg);
  if (errors.length > 0) {
    throw new PreflightError(`invalid ${filePath}: ${errors.join('; ')}`, { code: 'BRAND_INVALID', errors });
  }
  return cfg;
}

export { emitCss, emitDts, emitFigmaVariables, emitJs, emitTailwind };

/** Output groups accepted by `targets` / `--targets`. */
export const TARGETS = Object.freeze(['css', 'tailwind', 'dts', 'figma']);

/** Every file syncTokens can write, in the order of the returned paths. */
const ARTIFACTS = [
  { target: 'css', name: 'tokens.css', emit: emitCss },
  { target: 'tailwind', name: 'tailwind.config.js', emit: emitTailwind },
  { target: 'dts', name: 'tokens.d.ts', emit: emitDts },
  { target: 'figma', name: 'figma-variables.json', emit: emitFigmaVariables },
  { target: 'dts', name: 'tokens.js', emit: emitJs },
];

/**
 * Normalize a targets option (array or comma-separated string) to a Set.
 * @param {string|string[]|undefined} targets
 * @returns {Set<string>}
 */
export function parseTargets(targets) {
  if (targets === undefined) return new Set(TARGETS);
  const list = (Array.isArray(targets) ? targets : String(targets).split(','))
    .map((t) => String(t).trim())
    .filter(Boolean);
  if (list.length === 0) throw new TypeError(`targets is empty; choose from ${TARGETS.join(', ')}`);
  for (const t of list) {
    if (!TARGETS.includes(t)) throw new TypeError(`unknown target "${t}"; choose from ${TARGETS.join(', ')}`);
  }
  return new Set(list);
}

/**
 * Load the token source (`<projectRoot>/.atelier/brand.json`, or `brandFile`), render the requested token files,
 * and write them to outDir. All files are rendered before any is written, so
 * a bad value leaves the previous output untouched.
 *
 * Files by target: css -> tokens.css, tailwind -> tailwind.config.js,
 * dts -> tokens.d.ts + tokens.js, figma -> figma-variables.json.
 *
 * @param {{
 *   projectRoot?: string,
 *   outDir?: string,
 *   targets?: string[]|string,
 *   brandFile?: string,
 * }} [options]
 *   projectRoot: directory holding .atelier/brand.json (default: cwd).
 *   outDir: output directory; absolute, or relative to projectRoot (default 'dist/tokens').
 *   targets: subset of TARGETS, as an array or comma-separated string (default: all).
 *   brandFile: token source path, absolute or relative to projectRoot (default .atelier/brand.json).
 * @returns {Promise<string[]>} Absolute paths of the written files.
 */
export async function syncTokens({ projectRoot = process.cwd(), outDir = 'dist/tokens', targets, brandFile } = {}) {
  const wanted = parseTargets(targets);
  const root = resolve(projectRoot);
  const cfg = loadBrand(root, brandFile);

  const outPath = resolve(root, outDir);
  const files = ARTIFACTS
    .filter((a) => wanted.has(a.target))
    .map((a) => ({ path: join(outPath, a.name), content: a.emit(cfg) }));

  mkdirSync(outPath, { recursive: true });
  for (const { path, content } of files) writeFileSync(path, content, 'utf8');
  return files.map((f) => f.path);
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

export const USAGE = `Usage: node sync-tokens.mjs [projectRoot] [options]

Generate design tokens from <projectRoot>/.atelier/brand.json (or --brand <file>).

Options:
  --root <dir>       project root holding .atelier/brand.json (default: current directory)
  --brand <file>     token source JSON, absolute or relative to the project root
  --out <dir>        output directory, absolute or relative to the project root
                     (default: dist/tokens)
  --targets <list>   comma-separated outputs: css,tailwind,dts,figma (default: all)
  -h, --help         show this help

Targets:
  css        tokens.css               :root custom properties (--color-*, --font-*)
  tailwind   tailwind.config.js       theme.extend colors and fontFamily
  dts        tokens.js, tokens.d.ts   typed constants (colors, fonts, one const per color)
  figma      figma-variables.json     body for POST /v1/files/:file_key/variables

Prints each written file's absolute path on its own line.

Exit codes: 0 written, 2 usage error or failure.`;

const CLI_OPTIONS = {
  root: { type: 'string' },
  brand: { type: 'string' },
  out: { type: 'string' },
  targets: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
};

/**
 * Run the CLI.
 * @param {string[]} [argv] - Arguments after the script path.
 * @param {{ stdout?: { write(s: string): unknown }, stderr?: { write(s: string): unknown } }} [io]
 * @returns {Promise<number>} Exit code.
 */
export async function runCli(argv = process.argv.slice(2), { stdout = process.stdout, stderr = process.stderr } = {}) {
  const usageError = (message) => {
    stderr.write(`sync-tokens: ${message}\n\n${USAGE}\n`);
    return 2;
  };

  let values;
  let positionals;
  try {
    ({ values, positionals } = parseArgs({ args: argv, options: CLI_OPTIONS, allowPositionals: true, strict: true }));
  } catch (err) {
    if (argv.includes('--help') || argv.includes('-h')) {
      stdout.write(`${USAGE}\n`);
      return 0;
    }
    return usageError(err.message);
  }
  if (values.help) {
    stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (positionals.length > 1) return usageError(`expected at most one project root, got ${positionals.length}`);
  if (positionals.length === 1 && values.root !== undefined) {
    return usageError('give the project root as an argument or with --root, not both');
  }
  for (const flag of ['root', 'brand', 'out', 'targets']) {
    if (values[flag] !== undefined && values[flag].trim() === '') return usageError(`--${flag} needs a value`);
  }
  let targets;
  try {
    targets = values.targets === undefined ? undefined : [...parseTargets(values.targets)];
  } catch (err) {
    return usageError(err.message);
  }

  try {
    const written = await syncTokens({
      projectRoot: values.root ?? positionals[0] ?? process.cwd(),
      outDir: values.out,
      brandFile: values.brand,
      targets,
    });
    for (const file of written) stdout.write(`${file}\n`);
    return 0;
  } catch (err) {
    stderr.write(`${formatError(err)}\n`);
    return 2;
  }
}

if (isMain(import.meta.url)) {
  process.exitCode = await runCli();
}
