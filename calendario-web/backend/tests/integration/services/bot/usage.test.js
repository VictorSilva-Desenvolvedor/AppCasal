// UC17 (parte do serviço): cada chamada soma no contador do dia de São Paulo,
// inclusive a que falhou; a leitura devolve os dias e o mês só do casal, com
// o preço estimado pela tabela.
const AiUsage = require('../../../../src/models/AiUsage');
const db = require('../../../helpers/db');
const { recordUsage, readUsage, priceFor } = require('../../../../src/services/bot/usage');

beforeAll(async () => {
  await db.connect();
  await AiUsage.init();
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// 23:30 de 17/12 em São Paulo = 02:30 de 18/12 em horário universal.
const LATE = new Date('2026-12-18T02:30:00Z');

test('soma as chamadas no dia de São Paulo, por modelo', async () => {
  await recordUsage({
    team: 'principal',
    provider: 'gemini',
    attempts: [{ model: 'gemini-3.5-flash-lite', usage: { inputTokens: 3000, outputTokens: 200 } }],
    now: LATE,
  });
  await recordUsage({
    team: 'principal',
    provider: 'gemini',
    attempts: [
      { model: 'gemini-3.5-flash-lite', usage: { inputTokens: 3100, outputTokens: 250 } },
      { model: 'gemini-3.8-flash', usage: { inputTokens: 3100, outputTokens: 240 } },
    ],
    now: LATE,
  });

  const rows = await AiUsage.find().sort({ model: 1 }).lean();
  expect(rows.map((r) => [r.day, r.model, r.calls, r.inputTokens, r.outputTokens])).toEqual([
    ['2026-12-17', 'gemini-3.5-flash-lite', 2, 6100, 450],
    ['2026-12-17', 'gemini-3.8-flash', 1, 3100, 240],
  ]);
});

test('chamada que falhou também conta, como erro', async () => {
  await recordUsage({ team: 'principal', provider: 'gemini', attempts: [{ model: 'gemini-3.5-flash-lite', usage: null, error: 'timeout' }], now: LATE });
  const row = await AiUsage.findOne().lean();
  expect(row).toMatchObject({ calls: 1, failures: 1, inputTokens: 0, outputTokens: 0, purpose: 'bot' });
});

test('sem tentativas registradas, conta uma chamada do modelo padrão', async () => {
  await recordUsage({ team: 'principal', provider: 'gemini', attempts: [], model: 'gemini-3.5-flash-lite', failed: true, now: LATE });
  expect(await AiUsage.findOne().lean()).toMatchObject({ calls: 1, failures: 1 });
});

test('preço pela tabela: o primeiro modelo que casa vale', () => {
  expect(priceFor('gemini-3.5-flash-lite')).toMatchObject({ inputPerMTok: 0.3, outputPerMTok: 2.5 });
  expect(priceFor('modelo-desconhecido')).toBeNull();
});

test('leitura do mês: dias e total, só do casal, com custo estimado', async () => {
  const attempt = (input, output) => [{ model: 'gemini-3.5-flash-lite', usage: { inputTokens: input, outputTokens: output } }];
  await recordUsage({ team: 'principal', provider: 'gemini', attempts: attempt(1_000_000, 0), now: new Date('2026-12-10T15:00:00Z') });
  await recordUsage({ team: 'principal', provider: 'gemini', attempts: attempt(0, 1_000_000), now: new Date('2026-12-11T15:00:00Z') });
  await recordUsage({ team: 'principal', provider: 'gemini', attempts: attempt(5, 5), now: new Date('2026-11-30T15:00:00Z') });
  await recordUsage({ team: 'teste', provider: 'gemini', attempts: attempt(9, 9), now: new Date('2026-12-10T15:00:00Z') });

  const out = await readUsage({ team: 'principal', month: '2026-12' });

  expect(out.month).toBe('2026-12');
  expect(out.days).toEqual([
    expect.objectContaining({ day: '2026-12-10', calls: 1, inputTokens: 1_000_000, outputTokens: 0, costUsd: 0.3 }),
    expect.objectContaining({ day: '2026-12-11', calls: 1, inputTokens: 0, outputTokens: 1_000_000, costUsd: 2.5 }),
  ]);
  expect(out.total).toMatchObject({ calls: 2, inputTokens: 1_000_000, outputTokens: 1_000_000, costUsd: 2.8 });
  expect(out.total.costBrl).toBeCloseTo(2.8 * out.usdToBrl, 6);
  expect(out.pricesCheckedAt).toEqual(expect.any(String));
});

test('as chamadas da IA dos avisos (texto-por-ia) contam no total e aparecem separadas', async () => {
  const attempt = [{ model: 'gemini-3.5-flash-lite', usage: { inputTokens: 10, outputTokens: 10 } }];
  const now = new Date('2026-12-10T15:00:00Z');
  await recordUsage({ team: 'principal', provider: 'gemini', attempts: attempt, now });
  await recordUsage({ team: 'principal', purpose: 'notify', provider: 'gemini', attempts: attempt, now });
  await recordUsage({ team: 'principal', purpose: 'notify', provider: 'gemini', attempts: attempt, now });
  const out = await readUsage({ team: 'principal', month: '2026-12' });
  expect(out.days[0]).toMatchObject({ calls: 3, notifyCalls: 2 });
  expect(out.total).toMatchObject({ calls: 3, notifyCalls: 2 });
});

test('as transcrições de áudio do grupo (robo-no-grupo) contam no total e aparecem separadas', async () => {
  const attempt = [{ model: 'gemini-3.5-flash-lite', usage: { inputTokens: 10, outputTokens: 10 } }];
  const now = new Date('2026-12-10T15:00:00Z');
  await recordUsage({ team: 'principal', provider: 'gemini', attempts: attempt, now });
  await recordUsage({ team: 'principal', purpose: 'audio', provider: 'gemini', attempts: attempt, now });
  const out = await readUsage({ team: 'principal', month: '2026-12' });
  expect(out.days[0]).toMatchObject({ calls: 2, audioCalls: 1, notifyCalls: 0 });
  expect(out.total).toMatchObject({ calls: 2, audioCalls: 1 });
});
