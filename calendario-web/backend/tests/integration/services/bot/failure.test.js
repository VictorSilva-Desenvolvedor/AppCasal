// UC13: falha da IA (fora do ar, tempo esgotado, resposta inválida, sem chave):
// nada gravado, desfecho "erro", sem texto, e o reenvio da mesma mensagem é
// processado. Também: uma chamada à IA por mensagem, nunca em laço.
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const BotMessage = require('../../../../src/models/BotMessage');
const BotAction = require('../../../../src/models/BotAction');
const BotPending = require('../../../../src/models/BotPending');
const AiUsage = require('../../../../src/models/AiUsage');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, aiFails, aiSpy, action } = require('../../../helpers/fakeAi');
const { receive, AI_TIMEOUT_MS } = require('../../../../src/services/bot/receive');

let victor;

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await AiUsage.init();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  await User.create({ name: 'Maria', password: 'x', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function send(text, clientId = 'm1') {
  return receive({ team: 'principal', authorId: victor._id, text, clientId });
}

function codeError(code, extra = {}) {
  return Object.assign(new Error(code), { code, ...extra });
}

const timeout = Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' });

describe.each([
  ['fora do ar', Object.assign(new Error('fetch failed'), { status: 503, model: 'gemini-3.5-flash-lite' })],
  ['tempo esgotado', timeout],
  ['resposta inválida', codeError('AI_BAD_RESPONSE', { model: 'gemini-3.5-flash-lite' })],
  ['sem chave', codeError('AI_NOT_CONFIGURED')],
])('IA %s', (_label, error) => {
  test('nada gravado, desfecho "erro", sem texto', async () => {
    aiFails(error);

    const out = await send('oftalmo dia 22 às 9h');

    expect(out).toMatchObject({ outcome: 'error', reply: null, question: null, actions: [] });
    expect(await Event.countDocuments()).toBe(0);
    expect(await BotAction.countDocuments()).toBe(0);
    expect(await BotPending.countDocuments()).toBe(0);
    const msg = await BotMessage.findById(out.messageId);
    expect(msg.outcome).toBe('error');
    expect(msg.reason).toEqual(expect.any(String));
    expect(aiSpy()).toHaveBeenCalledTimes(1);
  });

  test('o reenvio da mesma mensagem é processado', async () => {
    aiFails(error);
    const first = await send('oftalmo dia 22 às 9h');
    aiReturns({ actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22', time: '09:00' })] });

    const second = await send('oftalmo dia 22 às 9h');

    expect(second.messageId).toBe(first.messageId);
    expect(second.outcome).toBe('done');
    expect(await Event.countDocuments()).toBe(1);
    expect(await BotMessage.countDocuments()).toBe(1);
    expect(aiSpy()).toHaveBeenCalledTimes(2);
  });
});

test('a chamada que falhou conta no uso da IA; a falta de chave, não', async () => {
  aiFails(codeError('AI_BAD_RESPONSE', { model: 'gemini-3.5-flash-lite' }));
  await send('a', 'x1');
  aiFails(codeError('AI_NOT_CONFIGURED'));
  await send('b', 'x2');
  const rows = await AiUsage.find().lean();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ calls: 1, failures: 1, model: 'gemini-3.5-flash-lite' });
});

test('a reserva usada conta duas chamadas', async () => {
  aiReturns({
    actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22' })],
    attempts: [
      { model: 'gemini-3.5-flash-lite', usage: { inputTokens: 3000, outputTokens: 10 }, error: 'AI_BAD_RESPONSE' },
      { model: 'gemini-3.8-flash', usage: { inputTokens: 3000, outputTokens: 200 }, error: null },
    ],
  });
  await send('oftalmo dia 22');
  const rows = await AiUsage.find().sort({ model: 1 }).lean();
  expect(rows.map((r) => [r.model, r.calls, r.failures])).toEqual([
    ['gemini-3.5-flash-lite', 1, 1],
    ['gemini-3.8-flash', 1, 0],
  ]);
});

test('mensagem que deu certo não é processada de novo', async () => {
  aiReturns({ actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22' })] });
  await send('oftalmo dia 22');
  await send('oftalmo dia 22');
  expect(aiSpy()).toHaveBeenCalledTimes(1);
});

test('o limite de cada tentativa na IA vai para o interpret', async () => {
  aiReturns({ decision: 'ignore' });
  await send('kkk');
  expect(aiSpy().mock.calls[0][0].timeoutMs).toBe(AI_TIMEOUT_MS);
});

test('mensagem presa "em andamento" (servidor caiu no meio) pode ser reenviada depois de 2 minutos', async () => {
  const stuck = await BotMessage.create({ team: 'principal', author: victor._id, text: 'oftalmo', clientId: 'preso' });
  aiReturns({ actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22' })] });

  const soon = await receive({ team: 'principal', authorId: victor._id, text: 'oftalmo', clientId: 'preso' });
  expect(soon.outcome).toBe('processing');
  expect(aiSpy()).not.toHaveBeenCalled();

  await BotMessage.collection.updateOne({ _id: stuck._id }, { $set: { updatedAt: new Date(Date.now() - 3 * 60 * 1000) } });
  const later = await receive({ team: 'principal', authorId: victor._id, text: 'oftalmo', clientId: 'preso' });
  expect(later.outcome).toBe('done');
  expect(await Event.countDocuments()).toBe(1);
});
