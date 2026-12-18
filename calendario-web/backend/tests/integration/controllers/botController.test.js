// UC14 e UC17 (rota): as rotas do robô, atrás do login e separadas por casal.
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Event = require('../../../src/models/Event');
const BotMessage = require('../../../src/models/BotMessage');
const BotAction = require('../../../src/models/BotAction');
const AiUsage = require('../../../src/models/AiUsage');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { useFakeAi, aiReturns, action } = require('../../helpers/fakeAi');

let victorAuth;
let mariaAuth;
let strangerAuth;

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await AiUsage.init();
});

beforeEach(async () => {
  const victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  const maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  const stranger = await User.create({ name: 'Outro', password: 'x', team: 'teste' });
  victorAuth = { Authorization: `Bearer ${tokenFor(victor)}` };
  mariaAuth = { Authorization: `Bearer ${tokenFor(maria)}` };
  strangerAuth = { Authorization: `Bearer ${tokenFor(stranger)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function post(path, auth, body = {}) {
  return request(app).post(path).set(auth).send(body);
}

function oftalmo() {
  aiReturns({ actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22', time: '09:00' })] });
}

describe('sem login', () => {
  test.each([
    ['post', '/api/bot/message'],
    ['get', '/api/bot/conversation'],
    ['post', '/api/bot/undo/abc'],
    ['post', '/api/bot/review/abc'],
    ['get', '/api/bot/usage'],
  ])('%s %s é recusado', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/bot/message', () => {
  test('envia e recebe o que foi feito', async () => {
    oftalmo();
    const res = await post('/api/bot/message', victorAuth, { text: 'oftalmo dia 22 às 9h', clientId: 'tela-1' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ outcome: 'done', reply: 'Marquei Oftalmo para terça, 22/12, às 9h.' });
    expect(await Event.countDocuments({ team: 'principal' })).toBe(1);
  });

  test('o mesmo clientId reenviado não cria em dobro', async () => {
    oftalmo();
    await post('/api/bot/message', victorAuth, { text: 'oftalmo dia 22 às 9h', clientId: 'tela-1' });
    const again = await post('/api/bot/message', victorAuth, { text: 'oftalmo dia 22 às 9h', clientId: 'tela-1' });
    expect(again.status).toBe(200);
    expect(await Event.countDocuments()).toBe(1);
  });

  test('texto vazio é 400', async () => {
    const res = await post('/api/bot/message', victorAuth, { text: ' ', clientId: 'x' });
    expect(res.status).toBe(400);
  });

  test('o espaço vem do login, não do corpo', async () => {
    oftalmo();
    await post('/api/bot/message', strangerAuth, { text: 'oftalmo', clientId: 'x', team: 'principal' });
    expect(await Event.countDocuments({ team: 'principal' })).toBe(0);
    expect(await Event.countDocuments({ team: 'teste' })).toBe(1);
  });
});

describe('GET /api/bot/conversation', () => {
  test('os dois leem a mesma conversa, com o desfecho de cada mensagem; outro casal lê vazia', async () => {
    oftalmo();
    await post('/api/bot/message', victorAuth, { text: 'oftalmo dia 22 às 9h', clientId: 'a' });
    aiReturns({ decision: 'ignore' });
    await post('/api/bot/message', mariaAuth, { text: 'kkk', clientId: 'b' });

    const asMaria = await request(app).get('/api/bot/conversation').set(mariaAuth);
    expect(asMaria.status).toBe(200);
    expect(asMaria.body.hasMore).toBe(false);
    expect(asMaria.body.messages.map((m) => [m.author.name, m.text, m.outcome, m.reply])).toEqual([
      ['Victor', 'oftalmo dia 22 às 9h', 'done', 'Marquei Oftalmo para terça, 22/12, às 9h.'],
      ['Maria', 'kkk', 'not_understood', null],
    ]);
    expect(asMaria.body.messages[0].actions).toEqual([expect.objectContaining({ kind: 'createEvent', needsReview: false })]);
    // A tela junta a fala "enviando" com a que voltou do servidor pelo clientId.
    expect(asMaria.body.messages.map((m) => m.clientId)).toEqual(['a', 'b']);

    const asVictor = await request(app).get('/api/bot/conversation').set(victorAuth);
    expect(asVictor.body.messages).toHaveLength(2);

    const asStranger = await request(app).get('/api/bot/conversation').set(strangerAuth);
    expect(asStranger.body).toEqual({ messages: [], hasMore: false });
  });

  test('em páginas, da mais nova para trás', async () => {
    aiReturns({ decision: 'ignore' });
    for (let i = 1; i <= 5; i += 1) {
      await post('/api/bot/message', victorAuth, { text: `m${i}`, clientId: `p${i}` });
    }

    const first = await request(app).get('/api/bot/conversation?limit=2').set(victorAuth);
    expect(first.body.messages.map((m) => m.text)).toEqual(['m4', 'm5']);
    expect(first.body.hasMore).toBe(true);

    const second = await request(app).get(`/api/bot/conversation?limit=2&before=${first.body.messages[0].id}`).set(victorAuth);
    expect(second.body.messages.map((m) => m.text)).toEqual(['m2', 'm3']);

    const third = await request(app).get(`/api/bot/conversation?limit=2&before=${second.body.messages[0].id}`).set(victorAuth);
    expect(third.body.messages.map((m) => m.text)).toEqual(['m1']);
    expect(third.body.hasMore).toBe(false);
  });
});

describe('POST /api/bot/undo/:messageId', () => {
  test('o par desfaz; outro casal recebe 404 e não desfaz nada', async () => {
    oftalmo();
    const sent = await post('/api/bot/message', victorAuth, { text: 'oftalmo', clientId: 'a' });

    const stranger = await post(`/api/bot/undo/${sent.body.messageId}`, strangerAuth);
    expect(stranger.status).toBe(404);
    expect(await Event.countDocuments()).toBe(1);

    const res = await post(`/api/bot/undo/${sent.body.messageId}`, mariaAuth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'undone', changes: ['apaga o compromisso Oftalmo de 22/12'], refusals: [] });
    expect(await Event.countDocuments()).toBe(0);
  });

  test('passados 3 dias, pede confirmação e desfaz com { confirm: true }', async () => {
    oftalmo();
    const sent = await post('/api/bot/message', victorAuth, { text: 'oftalmo', clientId: 'a' });
    await BotAction.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 4 * 86400000) } });

    const ask = await post(`/api/bot/undo/${sent.body.messageId}`, victorAuth);
    expect(ask.body).toMatchObject({ status: 'needsConfirmation', changes: ['apaga o compromisso Oftalmo de 22/12'] });
    expect(await Event.countDocuments()).toBe(1);

    const done = await post(`/api/bot/undo/${sent.body.messageId}`, victorAuth, { confirm: true });
    expect(done.body.status).toBe('undone');
    expect(await Event.countDocuments()).toBe(0);
  });
});

describe('POST /api/bot/review/:actionId', () => {
  test('confirma um item "confira"; outro casal recebe 404', async () => {
    oftalmo();
    await post('/api/bot/message', victorAuth, { text: 'oftalmo', clientId: 'a' });
    const botAction = await BotAction.findOne();
    await BotAction.updateOne({ _id: botAction._id }, { needsReview: true });

    expect((await post(`/api/bot/review/${botAction._id}`, strangerAuth)).status).toBe(404);
    expect((await BotAction.findById(botAction._id)).needsReview).toBe(true);

    const res = await post(`/api/bot/review/${botAction._id}`, mariaAuth);
    expect(res.status).toBe(200);
    expect(res.body.needsReview).toBe(false);
    const saved = await BotAction.findById(botAction._id);
    expect(saved.reviewedAt).not.toBeNull();
  });
});

describe('GET /api/bot/usage', () => {
  test('devolve os dias e o mês só do próprio casal, com o preço estimado', async () => {
    oftalmo();
    await post('/api/bot/message', victorAuth, { text: 'oftalmo', clientId: 'a' });
    await post('/api/bot/message', strangerAuth, { text: 'oftalmo', clientId: 'b' });
    const { day } = await AiUsage.findOne({ team: 'principal' });

    const res = await request(app).get(`/api/bot/usage?month=${day.slice(0, 7)}`).set(mariaAuth);

    expect(res.status).toBe(200);
    expect(res.body.days).toEqual([expect.objectContaining({ day, calls: 1, inputTokens: 3000, outputTokens: 200 })]);
    expect(res.body.total.calls).toBe(1);
    expect(res.body.total.costUsd).toBeCloseTo((3000 * 0.3 + 200 * 2.5) / 1e6, 9);
  });

  test('"sim" resolvido pelo código não soma', async () => {
    aiReturns({ actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-18', category: 'aniversario' })] });
    await post('/api/bot/message', victorAuth, { text: 'aniversário da Ana amanhã', clientId: 'a' });
    await post('/api/bot/message', victorAuth, { text: 'sim', clientId: 'b' });

    const res = await request(app).get('/api/bot/usage').set(victorAuth);

    expect(res.body.total.calls).toBe(1);
    expect(await Event.countDocuments()).toBe(1);
  });
});
