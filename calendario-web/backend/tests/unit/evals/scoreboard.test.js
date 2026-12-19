// UC8: o placar calcula certo o preço, a mediana, o p90 e as falhas; e aplica a
// regra de escolha.
const {
  costUsd,
  priceFor,
  median,
  percentile,
  summarizeProvider,
  chooseProvider,
  renderScoreboard,
} = require('../../../evals/scoreboard');

const prices = {
  checkedAt: '2026-12-18',
  usdToBrl: 5,
  models: [
    { match: 'claude-haiku-4-5', provider: 'claude', inputPerMTok: 1, outputPerMTok: 5 },
    { match: 'gemini', provider: 'gemini', inputPerMTok: 0.3, outputPerMTok: 2.5 },
  ],
};

describe('preço', () => {
  test('tokens vezes a tabela', () => {
    const price = priceFor('claude-haiku-4-5', prices);
    expect(costUsd({ inputTokens: 2000, outputTokens: 100 }, price)).toBeCloseTo(0.002 + 0.0005, 10);
  });

  test('acha o preço pelo começo do nome do modelo', () => {
    expect(priceFor('gemini-2.5-flash-001', prices).inputPerMTok).toBe(0.3);
    expect(priceFor('outro', prices)).toBeNull();
  });

  test('sem tokens, sem custo', () => {
    expect(costUsd({ inputTokens: null, outputTokens: null }, prices.models[0])).toBe(0);
  });
});

describe('demora', () => {
  test('mediana', () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  test('p90 pelo posto mais próximo', () => {
    const ten = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect(percentile(ten, 90)).toBe(90);
    expect(percentile([...ten, 110], 90)).toBe(100);
    expect(percentile([7], 90)).toBe(7);
  });
});

const phrases = [
  { n: 1, group: 'A' },
  { n: 2, group: 'P' },
  { n: 3, group: 'A' },
];

function run(n, round, score, extra = {}) {
  return {
    provider: 'claude',
    model: 'claude-haiku-4-5',
    n,
    round,
    ms: 1000,
    usage: { inputTokens: 1000, outputTokens: 100 },
    signature: 'sig',
    score: { failed: false, decisionOk: true, fullOk: true, grave: false, errors: [], ...score },
    ...extra,
  };
}

describe('summarizeProvider', () => {
  const runs = [
    // frase 1: certa nas 3
    run(1, 1, {}), run(1, 2, {}), run(1, 3, {}),
    // frase 2: certa em 2 de 3, grave em 1 (não é maioria), resposta diferente numa
    run(2, 1, {}), run(2, 2, {}), run(2, 3, { fullOk: false, grave: true }, { signature: 'outra' }),
    // frase 3: grave em 2 de 3; uma chamada falhou por tempo
    run(3, 1, { fullOk: false, grave: true }), run(3, 2, { fullOk: false, grave: true }),
    run(3, 3, { failed: true, fullOk: false, decisionOk: false }, { ms: 30000, usage: null, timedOut: true, signature: null }),
  ];
  const s = summarizeProvider(runs, phrases, prices, { messagesPerDay: 60 });

  test('acerto por frase com 2 de 3', () => {
    expect(s.all).toMatchObject({ phrases: 3, fullOk: 2, decisionOk: 3, grave: 1 });
    expect(s.groups.A).toMatchObject({ phrases: 2, fullOk: 1, grave: 1 });
    expect(s.groups.P).toMatchObject({ phrases: 1, fullOk: 1, grave: 0 });
    expect(s.gravePhrases).toEqual([3]);
  });

  test('constância: frases com a mesma resposta nas 3 rodadas', () => {
    expect(s.consistent).toBe(1);
  });

  test('falhas e estouro de tempo', () => {
    expect(s.calls).toBe(9);
    expect(s.failures).toBe(1);
    expect(s.timeouts).toBe(1);
  });

  test('preço médio por mensagem e por mês', () => {
    // 8 chamadas com tokens: cada uma 1000 entrada + 100 saída = 0,0015 dólar
    expect(s.costPerMessageUsd).toBeCloseTo(0.0015, 10);
    expect(s.costPerMonthBrl).toBeCloseTo(0.0015 * 60 * 30 * 5, 8);
  });

  test('mediana e p90 só das chamadas que responderam', () => {
    expect(s.medianMs).toBe(1000);
    expect(s.p90Ms).toBe(1000);
  });
});

function summary(provider, { fullOk, phrases = 36, grave = 0, costPerMonthBrl = 10, p90Ms = 2000 }) {
  return { provider, all: { phrases, fullOk, grave }, costPerMonthBrl, p90Ms };
}

describe('chooseProvider (regra de escolha)', () => {
  test('1: sai quem tem erro grave ou menos de 85% de acerto total', () => {
    expect(chooseProvider([summary('gemini', { fullOk: 36, grave: 1 }), summary('claude', { fullOk: 31 })])).toMatchObject({
      winner: 'claude',
      step: 1,
    });
    expect(chooseProvider([summary('gemini', { fullOk: 30 }), summary('claude', { fullOk: 31 })])).toMatchObject({
      winner: 'claude',
      step: 1,
    });
  });

  test('2: os dois fora, ajustar as instruções', () => {
    expect(chooseProvider([summary('gemini', { fullOk: 20 }), summary('claude', { fullOk: 30 })])).toMatchObject({
      winner: null,
      step: 2,
    });
  });

  test('3: ganha quem acerta pelo menos 2 frases a mais', () => {
    expect(chooseProvider([summary('gemini', { fullOk: 32 }), summary('claude', { fullOk: 34 })])).toMatchObject({
      winner: 'claude',
      step: 3,
    });
  });

  test('4: empate no acerto, o mais barato se a diferença passar de R$ 5', () => {
    expect(
      chooseProvider([
        summary('gemini', { fullOk: 33, costPerMonthBrl: 3 }),
        summary('claude', { fullOk: 34, costPerMonthBrl: 9 }),
      ])
    ).toMatchObject({ winner: 'gemini', step: 4 });
  });

  test('5: ainda empate, o de menor p90', () => {
    expect(
      chooseProvider([
        summary('gemini', { fullOk: 34, costPerMonthBrl: 3, p90Ms: 3000 }),
        summary('claude', { fullOk: 34, costPerMonthBrl: 7, p90Ms: 1500 }),
      ])
    ).toMatchObject({ winner: 'claude', step: 5 });
  });

  test('6: ainda empate, fica o Gemini', () => {
    expect(
      chooseProvider([summary('gemini', { fullOk: 34 }), summary('claude', { fullOk: 34 })])
    ).toMatchObject({ winner: 'gemini', step: 6 });
  });

  test('só um fornecedor avaliado: escolha provisória', () => {
    expect(chooseProvider([summary('gemini', { fullOk: 34 })])).toMatchObject({
      winner: 'gemini',
      step: 1,
      provisional: true,
    });
  });
});

test('renderScoreboard traz cada fornecedor, a prova à parte e a escolha', () => {
  const s = summarizeProvider([run(1, 1, {}), run(2, 1, {})], phrases.slice(0, 2), prices, { messagesPerDay: 60 });
  const md = renderScoreboard({
    date: '2026-12-18',
    rounds: 1,
    prices,
    summaries: [s],
    choice: { winner: 'claude', step: 1, reason: 'x', provisional: true },
    phrases: phrases.slice(0, 2),
  });
  expect(md).toContain('# Placar das frases de teste');
  expect(md).toContain('claude');
  expect(md).toContain('Grupo de prova');
  expect(md).toContain('Escolhido: claude');
  expect(md).toContain('2026-12-18');
});

test('robo-no-grupo (UC18): conta as frases em que o robô falou quando devia ficar quieto', () => {
  const quiet = [
    { n: 1, group: 'A', expect: { decision: 'ignore' } },
    { n: 2, group: 'P', expect: { decision: 'ignore' } },
  ];
  const runs = [
    run(1, 1, {}), run(1, 2, {}), run(1, 3, { decisionOk: false, fullOk: false }),
    run(2, 1, { decisionOk: false, fullOk: false }), run(2, 2, { decisionOk: false, fullOk: false }), run(2, 3, {}),
  ];
  expect(summarizeProvider(runs, quiet, prices).spokeWhenQuiet).toEqual([2]);
});
