// Medição do lote de textos de aviso, com resposta de mentira.
const { measureNotices, renderNotices, SAMPLE_NOTICES } = require('../../../evals/notices');

const prices = {
  usdToBrl: 5,
  models: [{ match: 'claude-haiku-4-5', inputPerMTok: 1, outputPerMTok: 5 }],
};

test('mede preço por texto, por mês, demora e falhas', async () => {
  let i = 0;
  const completeFn = jest.fn(async () => {
    i += 1;
    if (i === 1) throw new Error('falhou');
    return { text: '{"line":"Amanhã tem Dentista às 14h"}', usage: { inputTokens: 200, outputTokens: 20 }, model: 'claude-haiku-4-5' };
  });
  const out = await measureNotices({ providers: ['claude'], prices, completeFn, textsPerDay: 40 });
  const r = out.results[0];

  expect(completeFn).toHaveBeenCalledTimes(SAMPLE_NOTICES.length);
  expect(completeFn.mock.calls[0][1].user).toContain('Tipo do aviso: A.vespera');
  expect(r).toMatchObject({ provider: 'claude', calls: SAMPLE_NOTICES.length, failures: 1 });
  expect(r.costPerTextUsd).toBeCloseTo(0.0003, 10);
  expect(r.costPerMonthBrl).toBeCloseTo(0.0003 * 40 * 30 * 5, 8);
  expect(renderNotices(out)).toContain('| claude | claude-haiku-4-5 |');
});
