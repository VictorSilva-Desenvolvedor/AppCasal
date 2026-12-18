// O comando de avaliação, sem IA de verdade: o `interpret` é trocado por uma
// função de mentira. E o roteiro nunca carrega a conexão com o banco.
const path = require('path');
const { execFileSync } = require('child_process');

const BACKEND = path.resolve(__dirname, '../../..');

describe('sem banco', () => {
  test('carregar o roteiro de avaliação não carrega config/db.js nem o mongoose', () => {
    // Processo à parte: o registro de módulos do jest não é o do Node.
    const script = [
      "require('./evals/run').loadDeps();",
      "const keys = Object.keys(require.cache);",
      "console.log(JSON.stringify({",
      "  db: keys.some((k) => /[\\\\/]src[\\\\/]config[\\\\/]db\\.js$/.test(k)),",
      "  mongoose: keys.some((k) => /[\\\\/]node_modules[\\\\/]mongoose[\\\\/]/.test(k)),",
      "  loaded: keys.length,",
      "}));",
    ].join('\n');
    const out = JSON.parse(execFileSync(process.execPath, ['-e', script], { cwd: BACKEND, encoding: 'utf8' }));
    expect(out.loaded).toBeGreaterThan(15);
    expect(out).toMatchObject({ db: false, mongoose: false });
  });
});

const { runEval, parseArgs, signatureOf, selectPhrases } = require('../../../evals/run');
const phrases = require('../../../evals/phrases');
const scenario = require('../../../evals/scenario');

function fakeInterpret(answers) {
  return jest.fn(async ({ message, context, provider }) => {
    const answer = answers(message, context, provider);
    if (answer instanceof Error) throw answer;
    return { question: null, missing: [], reply: null, actions: [], ...answer, provider, model: `${provider}-m`, usage: { inputTokens: 1000, outputTokens: 50 }, ms: 10, raw: '{}' };
  });
}

describe('runEval', () => {
  const some = phrases.filter((p) => [1, 15, 24, 27].includes(p.n));

  test('roda cada frase N vezes em cada fornecedor, com o contexto da frase', async () => {
    const interpretFn = fakeInterpret(() => ({ decision: 'ignore' }));
    const sleep = jest.fn(async () => {});
    const runs = await runEval({ phrases: some, scenario, providers: ['gemini', 'claude'], rounds: 3, interpretFn, sleep, delayMs: { gemini: 100, claude: 0 } });

    expect(runs).toHaveLength(4 * 3 * 2);
    expect(interpretFn).toHaveBeenCalledTimes(24);
    const call24 = interpretFn.mock.calls.find(([a]) => a.message === 'sim' && a.context.pending);
    expect(call24[0].context.sender).toBe('maria');
    expect(call24[0].context.couple).toEqual(scenario.couple);
    expect(call24[0].fallback).toBe(false);
    const noPending = interpretFn.mock.calls.find(([a]) => a.message === 'oftalmo dia 22 às 9h');
    expect(noPending[0].context.pending).toBeNull();
    // espera entre chamadas só no Gemini
    expect(sleep).toHaveBeenCalledWith(100);
    expect(sleep).not.toHaveBeenCalledWith(0);
  });

  test('cada rodada sai com a nota do corretor', async () => {
    const interpretFn = fakeInterpret((message) =>
      message === 'oftalmo dia 22 às 9h'
        ? { decision: 'do', actions: [{ type: 'createEvent', confidence: 'high', title: 'Oftalmo', date: '2026-12-22', time: '09:00', recurrence: 'none' }] }
        : { decision: 'ignore' }
    );
    const runs = await runEval({ phrases: some, scenario, providers: ['claude'], rounds: 1, interpretFn, sleep: async () => {} });
    const byN = Object.fromEntries(runs.map((r) => [r.n, r]));
    expect(byN[1].score.fullOk).toBe(true);
    expect(byN[15].score.fullOk).toBe(true);
    expect(byN[24].score.fullOk).toBe(false);
    expect(byN[1]).toMatchObject({ provider: 'claude', model: 'claude-m', round: 1, usage: { inputTokens: 1000, outputTokens: 50 } });
  });

  test('chamada que falha vira falha, com estouro de tempo marcado, e não para o resto', async () => {
    const timeout = Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError', ms: 30000 });
    const interpretFn = fakeInterpret((message) => (message === 'oftalmo dia 22 às 9h' ? timeout : { decision: 'ignore' }));
    const runs = await runEval({ phrases: some, scenario, providers: ['gemini'], rounds: 1, interpretFn, sleep: async () => {} });
    const r1 = runs.find((r) => r.n === 1);
    expect(r1.score.failed).toBe(true);
    expect(r1.timedOut).toBe(true);
    expect(runs).toHaveLength(4);
  });

  test('limite de chamadas (429): espera e tenta de novo', async () => {
    let first = true;
    const interpretFn = fakeInterpret(() => {
      if (first) {
        first = false;
        return new Error('Gemini respondeu 429: quota');
      }
      return { decision: 'ignore' };
    });
    const sleep = jest.fn(async () => {});
    const runs = await runEval({ phrases: some.slice(1, 2), scenario, providers: ['gemini'], rounds: 1, interpretFn, sleep, retryWaitMs: 5 });
    expect(runs[0].score.failed).toBe(false);
    expect(sleep).toHaveBeenCalledWith(5);
  });
});

test('modelo sobrecarregado (503): espera menos e tenta de novo', async () => {
  let first = true;
  const interpretFn = jest.fn(async ({ provider }) => {
    if (first) {
      first = false;
      throw Object.assign(new Error('Gemini respondeu 503: high demand'), { status: 503 });
    }
    return { decision: 'ignore', actions: [], provider, model: 'm', usage: null, ms: 1 };
  });
  const sleep = jest.fn(async () => {});
  const runs = await runEval({
    phrases: phrases.filter((p) => p.n === 28),
    scenario,
    providers: ['gemini'],
    rounds: 1,
    interpretFn,
    sleep,
    retryWaitMs: 60000,
    overloadWaitMs: 7,
  });
  expect(runs[0].score.failed).toBe(false);
  expect(sleep).toHaveBeenCalledWith(7);
  expect(sleep).not.toHaveBeenCalledWith(60000);
});

test('signatureOf ignora a confiança e a ordem das ações', () => {
  const a = { decision: 'do', actions: [{ type: 'b', confidence: 'high', x: 1 }, { type: 'a', confidence: 'high' }] };
  const b = { decision: 'do', actions: [{ type: 'a', confidence: 'medium' }, { x: 1, type: 'b', confidence: 'low' }] };
  expect(signatureOf(a)).toBe(signatureOf(b));
  expect(signatureOf(null)).toBeNull();
});

test('selectPhrases filtra por grupo e por número', () => {
  expect(selectPhrases(phrases, { group: 'A' }).every((p) => p.group === 'A')).toBe(true);
  expect(selectPhrases(phrases, { only: [1, 2] }).map((p) => p.n)).toEqual([1, 2]);
  expect(selectPhrases(phrases, {})).toHaveLength(phrases.length);
});

test('parseArgs', () => {
  expect(parseArgs(['--providers', 'claude', '--rounds', '2', '--group', 'A', '--only', '1,5', '--write'])).toMatchObject({
    providers: ['claude'],
    rounds: 2,
    group: 'A',
    only: [1, 5],
    write: true,
  });
  expect(parseArgs([])).toMatchObject({ providers: ['gemini', 'claude'], rounds: 3, group: 'all', write: false, fallback: false });
  expect(parseArgs(['--fallback']).fallback).toBe(true);
});
