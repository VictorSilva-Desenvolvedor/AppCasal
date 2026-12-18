// UC12: desfazer o que uma mensagem fez, por qualquer um dos dois.
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const TaskItem = require('../../../../src/models/TaskItem');
const BotMessage = require('../../../../src/models/BotMessage');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { undo } = require('../../../../src/services/bot/undo');

let victor;
let maria;
let stranger;

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'x', team: 'teste' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function sendTwoThings() {
  aiReturns({
    actions: [
      action('createEvent', { title: 'Cinema', date: '2026-12-19', time: '20:00' }),
      action('createTask', { title: 'Comprar pipoca', taskKind: 'unica', owner: 'victor' }),
    ],
  });
  return receive({ team: 'principal', authorId: victor._id, text: 'cinema e pipoca', clientId: 'u1' });
}

test('desfaz todas as ações da mensagem, da última para a primeira, e a conversa mostra', async () => {
  const sent = await sendTwoThings();

  const out = await undo({ team: 'principal', userId: victor._id, messageId: sent.messageId });

  expect(out).toEqual({
    status: 'undone',
    changes: ['apaga a tarefa Comprar pipoca', 'apaga o compromisso Cinema de 19/12'],
    refusals: [],
  });
  expect(await Event.countDocuments()).toBe(0);
  expect(await TaskItem.countDocuments()).toBe(0);
  const msg = await BotMessage.findById(sent.messageId);
  expect(msg.undoneAt).not.toBeNull();
  expect((await BotMessage.findOne({ role: 'bot' })).text).toBe(
    'Desfeito: apaga a tarefa Comprar pipoca; apaga o compromisso Cinema de 19/12.'
  );
});

test('o par de quem mandou também desfaz', async () => {
  const sent = await sendTwoThings();
  const out = await undo({ team: 'principal', userId: maria._id, messageId: sent.messageId });
  expect(out.status).toBe('undone');
  expect(String((await BotAction.findOne()).undoneBy)).toBe(String(maria._id));
});

test('segunda tentativa diz que já foi desfeito', async () => {
  const sent = await sendTwoThings();
  await undo({ team: 'principal', userId: victor._id, messageId: sent.messageId });
  const again = await undo({ team: 'principal', userId: victor._id, messageId: sent.messageId });
  expect(again).toEqual({ status: 'refused', changes: [], refusals: ['Esta mensagem já foi desfeita'] });
});

test('recusa de uma ação aparece sem esconder as que deram certo', async () => {
  const sent = await sendTwoThings();
  await Event.updateOne({}, { title: 'Cinema com a Ana' });

  const out = await undo({ team: 'principal', userId: victor._id, messageId: sent.messageId });

  expect(out.status).toBe('undone');
  expect(out.changes).toEqual(['apaga a tarefa Comprar pipoca']);
  expect(out.refusals).toEqual(['Alguém já mexeu neste compromisso depois; não dá para desfazer']);
  expect(await Event.countDocuments()).toBe(1);
});

test('mensagem com mais de 3 dias pede confirmação com a lista e só desfaz com ela', async () => {
  const sent = await sendTwoThings();
  const old = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
  await BotAction.collection.updateMany({}, { $set: { createdAt: old } });

  const first = await undo({ team: 'principal', userId: victor._id, messageId: sent.messageId });

  expect(first.status).toBe('needsConfirmation');
  expect(first.changes).toEqual(expect.arrayContaining(['apaga a tarefa Comprar pipoca', 'apaga o compromisso Cinema de 19/12']));
  expect(await Event.countDocuments()).toBe(1);
  expect(await TaskItem.countDocuments()).toBe(1);

  const second = await undo({ team: 'principal', userId: victor._id, messageId: sent.messageId, confirm: true });

  expect(second.status).toBe('undone');
  expect(await Event.countDocuments()).toBe(0);
});

test('mensagem sem ações e mensagem de outro casal', async () => {
  aiReturns({ decision: 'ignore' });
  const chat = await receive({ team: 'principal', authorId: victor._id, text: 'kkk', clientId: 'k' });
  expect((await undo({ team: 'principal', userId: victor._id, messageId: chat.messageId })).status).toBe('refused');

  const sent = await sendTwoThings();
  expect((await undo({ team: 'teste', userId: stranger._id, messageId: sent.messageId })).status).toBe('notFound');
  expect((await undo({ team: 'principal', userId: victor._id, messageId: 'nao-e-id' })).status).toBe('notFound');
  expect(await Event.countDocuments()).toBe(1);
});
