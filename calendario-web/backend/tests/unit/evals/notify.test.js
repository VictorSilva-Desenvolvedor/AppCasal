// O roteiro de avaliação da IA dos avisos (texto-por-ia, Missão 14), com a
// IA de mentira: conta as chamadas, aplica o conferente e o filtro e monta o
// placar. Nunca chama a IA de verdade nem abre o banco.
const { execFileSync } = require('child_process');
const path = require('path');
const { parseArgs, callsFor, runNotifyEval, renderPlacar, dryWriter, SAMPLE } = require('../../../evals/notify');
const prices = require('../../../src/services/bot/prices');

test('o padrão gasta 3 chamadas: um lote por tom, só no Gemini', () => {
  const opts = parseArgs([]);
  expect(opts).toMatchObject({ providers: ['gemini'], tones: ['direto', 'carinhoso', 'brincalhao'], days: 1 });
  expect(callsFor(opts)).toBe(3);
  expect(callsFor(parseArgs(['--providers', 'gemini,claude', '--days', '7']))).toBe(42);
});

test('um aviso de cada tipo que aceita IA', () => {
  const catalog = require('../../../src/services/notify/catalog');
  const aiTypes = catalog.listTypes().filter((d) => d.ai).map((d) => d.code).sort();
  expect(SAMPLE.map((s) => s.type).sort()).toEqual(aiTypes);
});

test('com a IA de mentira: descartes do conferente, repetição entre dias e o placar', async () => {
  const rows = await runNotifyEval({ providers: ['gemini'], tones: ['direto'], days: 2, writer: dryWriter, prices });
  const [row] = rows;
  expect(row.calls).toBe(2);
  expect(row.notices).toBe(SAMPLE.length * 2);
  expect(row.check).toBeGreaterThan(0);
  expect(row.repeat).toBeGreaterThan(0);
  const md = renderPlacar(rows, { days: 2, prices, at: '2026-12-19' });
  expect(md).toContain('| gemini | direto |');
  expect(md).toContain('Descartadas pelo conferente');
});

test('carregar o roteiro não carrega o banco', () => {
  const script = [
    "require('./evals/notify');",
    'const keys = Object.keys(require.cache);',
    'console.log(JSON.stringify({ mongoose: keys.some((k) => /[\\\\/]node_modules[\\\\/]mongoose[\\\\/]/.test(k)) }));',
  ].join('\n');
  const out = execFileSync(process.execPath, ['-e', script], { cwd: path.join(__dirname, '..', '..', '..') }).toString();
  expect(JSON.parse(out)).toEqual({ mongoose: false });
});
