// Trava de segurança da IA dos avisos (texto-por-ia, UC11): chave de
// desligar, teto diário de chamadas por casal, parada quando a cota dividida
// com o robô está perto do fim e pausa depois de três falhas seguidas.
const db = require('../../../../helpers/db');
const AiUsage = require('../../../../../src/models/AiUsage');
const guard = require('../../../../../src/services/notify/text/guard');
const { zonedDateTime, addDaysToKey } = require('../../../../../src/utils/dayKey');

const DAY = '2026-12-18';
const NOW = zonedDateTime(DAY, '10:00');
const env = { GEMINI_API_KEY: 'teste' };

beforeAll(db.connect);
afterAll(db.closeDatabase);
afterEach(async () => {
  guard.resetFailures();
  await db.clearDatabase();
});

const usage = (fields) => AiUsage.create({ team: 'principal', day: DAY, provider: 'gemini', model: 'gemini-3.5-flash-lite', ...fields });

test('ligada por padrão quando há chave; a chave de desligar e a falta de chave desligam', () => {
  expect(guard.isEnabled(env)).toBe(true);
  expect(guard.isEnabled({ ...env, NOTIFY_AI_ENABLED: 'false' })).toBe(false);
  expect(guard.isEnabled({})).toBe(false);
  expect(guard.isEnabled({ BOT_AI_PROVIDER: 'claude', ANTHROPIC_API_KEY: 'x' })).toBe(true);
});

test('chave desligada: nenhuma chamada', async () => {
  expect(await guard.canCall({ team: 'principal', now: NOW, env: { ...env, NOTIFY_AI_ENABLED: 'false' } })).toEqual({ ok: false, reason: 'off' });
});

test('teto do dia do casal: 40 chamadas dos avisos; as do robô não contam no teto', async () => {
  expect(guard.limits(env).dailyCalls).toBe(40);
  await usage({ purpose: 'bot', calls: 30 });
  await usage({ purpose: 'notify', calls: 39 });
  expect(await guard.canCall({ team: 'principal', now: NOW, env })).toEqual({ ok: true });
  await AiUsage.updateOne({ purpose: 'notify' }, { $inc: { calls: 1 } });
  expect(await guard.canCall({ team: 'principal', now: NOW, env })).toEqual({ ok: false, reason: 'cap' });
  // No dia seguinte volta.
  const tomorrow = zonedDateTime(addDaysToKey(DAY, 1), '06:30');
  expect(await guard.canCall({ team: 'principal', now: tomorrow, env })).toEqual({ ok: true });
});

test('o teto é ajustável pela variável', async () => {
  await usage({ purpose: 'notify', calls: 5 });
  expect(await guard.canCall({ team: 'principal', now: NOW, env: { ...env, NOTIFY_AI_DAILY_CALLS: '5' } })).toEqual({ ok: false, reason: 'cap' });
});

test('o robô tem prioridade: com a cota do Gemini perto do fim (somando todos), os avisos param', async () => {
  await AiUsage.create({ team: 'outro', day: DAY, purpose: 'bot', provider: 'gemini', model: 'gemini-3.5-flash-lite', calls: 200 });
  await usage({ purpose: 'bot', calls: 45 });
  await usage({ purpose: 'notify', calls: 4 });
  expect(await guard.canCall({ team: 'principal', now: NOW, env })).toEqual({ ok: true });
  await usage({ purpose: 'bot', model: 'gemini-3.8-flash', calls: 1 });
  expect(await guard.canCall({ team: 'principal', now: NOW, env })).toEqual({ ok: false, reason: 'shared-quota' });
});

test('três falhas seguidas: nada até o dia seguinte; um acerto no meio zera a conta', async () => {
  guard.noteResult({ team: 'principal', now: NOW, ok: false });
  guard.noteResult({ team: 'principal', now: NOW, ok: false });
  guard.noteResult({ team: 'principal', now: NOW, ok: true });
  guard.noteResult({ team: 'principal', now: NOW, ok: false });
  guard.noteResult({ team: 'principal', now: NOW, ok: false });
  expect(await guard.canCall({ team: 'principal', now: NOW, env })).toEqual({ ok: true });
  guard.noteResult({ team: 'principal', now: NOW, ok: false });
  expect(await guard.canCall({ team: 'principal', now: NOW, env })).toEqual({ ok: false, reason: 'failing' });
  expect(await guard.canCall({ team: 'outro', now: NOW, env })).toEqual({ ok: true });
  const tomorrow = zonedDateTime(addDaysToKey(DAY, 1), '06:30');
  expect(await guard.canCall({ team: 'principal', now: tomorrow, env })).toEqual({ ok: true });
});
