// Tests that need no browser: report helpers, CLI parsing and input errors.
// Run: node --test test_a11y_audit.mjs  (from this folder, or pass the path)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  USAGE, buildMarkdownReport, formatTarget, groupByImpact, mdCodeSpan, runCli, formatError, PreflightError,
} from './a11y-audit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, 'a11y-audit.mjs');

function io() {
  const out = { stdout: '', stderr: '' };
  return { out, sinks: { stdout: { write: (s) => { out.stdout += s; } }, stderr: { write: (s) => { out.stderr += s; } } } };
}

test('mdCodeSpan fence is longer than any backtick run inside', () => {
  assert.equal(mdCodeSpan('a'), '`a`');
  assert.equal(mdCodeSpan('a`b'), '``a`b``');
  assert.equal(mdCodeSpan('`x'), '`` `x ``');
  assert.equal(mdCodeSpan('line1\nline2'), '`line1 line2`');
  assert.equal(mdCodeSpan(''), '`  `');
});

test('formatTarget: plain, shadow, frame, missing', () => {
  assert.deepEqual(formatTarget(['#a']), { selector: '#a', where: [] });
  assert.deepEqual(formatTarget([['host', 'inner']]), { selector: 'host >>> inner', where: ['shadow DOM'] });
  assert.deepEqual(formatTarget(['iframe', '#b']), { selector: 'iframe >>frame>> #b', where: ['iframe'] });
  assert.deepEqual(formatTarget([]), { selector: '(unknown)', where: [] });
  assert.deepEqual(formatTarget(undefined), { selector: '(unknown)', where: [] });
});

test('groupByImpact keeps unrated only in all', () => {
  const g = groupByImpact([{ impact: 'critical' }, { impact: 'minor' }, { impact: null }]);
  assert.equal(g.critical.length, 1);
  assert.equal(g.minor.length, 1);
  assert.equal(g.all.length, 3);
});

test('buildMarkdownReport escapes page text, caps selectors at 5, lists unrated', () => {
  const nodes = Array.from({ length: 7 }, (_, i) => ({ target: [`#n${i}`] }));
  const violations = groupByImpact([
    { id: 'image-alt', impact: 'critical', help: 'Images need <alt>', description: '*bold* | pipe', helpUrl: 'https://x.test/r', nodes },
    { id: 'odd', impact: undefined, description: 'no impact', helpUrl: 'javascript:alert(1)', nodes: [] },
  ]);
  const md = buildMarkdownReport({ url: 'file:///p.html', timestamp: 't', violations, axeVersion: '4.x', incompleteCount: 2 });
  assert.match(md, /## Critical Violations \(1\)/);
  assert.match(md, /## Unrated Violations \(1\)/);
  assert.ok(md.includes(String.raw`Images need \<alt\>`));
  assert.ok(md.includes(String.raw`\*bold\* \| pipe`));
  assert.match(md, /Affected elements \(7, first 5 shown\)/);
  assert.ok(!md.includes('#n5'));
  assert.match(md, /<https:\/\/x\.test\/r>/);
  assert.match(md, /`javascript:alert\(1\)`/);
  assert.match(md, /Needs manual review:\*\* 2 rules/);
});

test('clean report says no violations', () => {
  const md = buildMarkdownReport({ url: 'u', timestamp: 't', violations: groupByImpact([]) });
  assert.match(md, /No violations found\./);
});

test('runCli --help returns 0 and prints usage', async () => {
  const { out, sinks } = io();
  assert.equal(await runCli(['--help'], sinks), 0);
  assert.equal(out.stdout, `${USAGE}\n`);
});

test('runCli usage errors return 2 with usage on stderr', async () => {
  for (const argv of [[], ['a', 'b', 'c'], ['a', 'b', '--out', 'c'], ['a', '--timeout', '0'], ['a', '--timeout', '1.5'], ['a', '--tags', ','], ['a', '--wait-for', ' '], ['a', '--nope']]) {
    const { out, sinks } = io();
    assert.equal(await runCli(argv, sinks), 2, argv.join(' '));
    assert.match(out.stderr, /^a11y-audit: /);
    assert.ok(out.stderr.includes('Usage:'));
  }
});

test('runCli missing file returns 2 with a hint for bare hosts, no stack trace', async () => {
  const { out, sinks } = io();
  assert.equal(await runCli(['example.com'], sinks), 2);
  assert.match(out.stderr, /no such file: .*For a website, pass a full URL such as https:\/\/example\.com/);
  assert.ok(!out.stderr.includes('    at '));
});

test('runCli rejects a directory and an unsupported scheme', async () => {
  let r = io();
  assert.equal(await runCli([here], r.sinks), 2);
  assert.match(r.out.stderr, /is a directory/);
  r = io();
  assert.equal(await runCli(['ftp://x.test/a'], r.sinks), 2);
  assert.match(r.out.stderr, /unsupported URL scheme "ftp:"/);
});

test('every flag in USAGE is accepted by the parser', async () => {
  const flags = [...USAGE.matchAll(/(--[a-z-]+)/g)].map((m) => m[1]).filter((f) => f !== '--help');
  for (const flag of new Set(flags)) {
    const takesValue = new RegExp(`${flag} <`).test(USAGE);
    const argv = ['./does-not-exist.html', flag, ...(takesValue ? ['5'] : [])];
    const { out, sinks } = io();
    await runCli(argv, sinks);
    assert.ok(!/Unknown option/.test(out.stderr), `${flag}: ${out.stderr}`);
  }
});

test('formatError appends Fix line', () => {
  assert.equal(formatError(new PreflightError('x', { fix: 'do y' })), 'a11y-audit: x\n  Fix: do y');
  assert.equal(formatError('plain'), 'a11y-audit: plain');
});

test('importing under node -e with the path as argv[1] does not start the CLI', () => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e',
    "const { pathToFileURL } = await import('node:url'); const m = await import(pathToFileURL(process.argv[1]).href); console.log(typeof m.auditPage);", script], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'function');
});

test('spawned --help exits 0; no args exits 2', () => {
  let r = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  r = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});
