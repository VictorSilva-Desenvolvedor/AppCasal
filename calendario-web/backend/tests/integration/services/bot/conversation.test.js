// UC7 (fala do robô) e o que fica para as próximas tarefas: `announce`, a
// lista "confira" e a pergunta em aberto de uma pessoa. A varredura é a mesma
// que o relógio de minuto chama.
const User = require('../../../../src/models/User');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, aiSpy, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { announce, listConversation, toReview, openPendingFor } = require('../../../../src/services/bot/conversation');
const { defaultJobs } = require('../../../../src/services/clock');

let victor;

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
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

test('o robô fala na conversa sem mensagem antes; outro casal não vê', async () => {
  await announce({ team: 'principal', text: 'Resumo da semana: tudo em dia.' });

  const page = await listConversation({ team: 'principal' });
  expect(page.messages).toEqual([
    expect.objectContaining({ role: 'bot', author: null, text: 'Resumo da semana: tudo em dia.', outcome: 'done', actions: [] }),
  ]);
  expect((await listConversation({ team: 'teste' })).messages).toEqual([]);
});

test('lista "confira" e pergunta em aberto de uma pessoa', async () => {
  aiReturns({
    decision: 'ask',
    question: 'Qual sexta?',
    actions: [
      { ...action('createEvent', { title: 'Barbeiro', date: '2026-12-18', time: '18:00' }), confidence: 'medium' },
      { ...action('createEvent', { title: 'Manicure', date: '2026-12-18', time: '10:00' }), confidence: 'medium' },
    ],
  });
  const sent = await receive({ team: 'principal', authorId: victor._id, text: 'barbeiro e manicure', clientId: 'a' });

  const review = await toReview({ team: 'principal' });
  expect(review.count).toBe(1);
  expect(review.items[0]).toMatchObject({ kind: 'createEvent', needsReview: true });
  // A lista "confira" da tela inicial mostra o nome do item e desfaz pela mensagem.
  expect(review.items[0]).toMatchObject({ kind: 'createEvent', needsReview: true, title: 'Manicure' });
  expect(review.items[0].messageId).toMatch(/^[0-9a-f]{24}$/);
  expect(await toReview({ team: 'teste' })).toEqual({ count: 0, items: [] });

  expect(await openPendingFor({ team: 'principal', userId: victor._id })).toMatchObject({
    id: sent.question.id,
    question: 'Qual sexta?',
  });
  const page = await listConversation({ team: 'principal' });
  expect(page.messages[0]).toMatchObject({ outcome: 'asked', question: 'Qual sexta?', questionOpen: true });
});

test('o relógio de minuto chama a varredura, que fecha as vencidas sem chamar a IA', async () => {
  aiReturns({
    decision: 'ask',
    question: 'Qual sexta?',
    actions: [{ ...action('createEvent', { title: 'Barbeiro', date: '2026-12-18', time: '18:00' }), confidence: 'medium' }],
  });
  await receive({ team: 'principal', authorId: victor._id, text: 'barbeiro', clientId: 'a' });
  await BotPending.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
  aiSpy().mockClear();

  const job = defaultJobs().find((j) => j.name === 'perguntas-vencidas');
  await job.run();

  expect(aiSpy()).not.toHaveBeenCalled();
  expect(await BotPending.countDocuments()).toBe(0);
  expect(await BotAction.countDocuments({ needsReview: true })).toBe(1);
});

test('a lista marcável da consulta volta na conversa com o estado de agora', async () => {
  const TaskItem = require('../../../../src/models/TaskItem');
  const pao = await TaskItem.create({ team: 'principal', createdBy: victor._id, belongsTo: victor._id, kind: 'unica', title: 'Comprar pão' });
  const luz = await TaskItem.create({ team: 'principal', createdBy: victor._id, belongsTo: victor._id, kind: 'unica', title: 'Pagar luz' });
  aiReturns({ actions: [action('query', { subject: 'tasks' })] });
  await receive({ team: 'principal', authorId: victor._id, text: 'o que falta fazer?', clientId: 'lista1' });

  // Feita pela tela depois da resposta; a outra apagada.
  await TaskItem.updateOne({ _id: pao._id }, { completed: true, completedAt: new Date() });
  await TaskItem.deleteOne({ _id: luz._id });

  const { messages } = await listConversation({ team: 'principal' });
  const [list] = messages[0].checklists;
  expect(list).toEqual(expect.objectContaining({ list: 'tasks', title: 'Tarefas abertas na sua lista:' }));
  expect(list.items).toEqual([expect.objectContaining({ id: String(pao._id), done: true })]);
});
