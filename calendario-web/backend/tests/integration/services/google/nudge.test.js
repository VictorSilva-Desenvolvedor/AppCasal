// As ações de compromisso pedem uma rodada do Google logo (UC21). A rodada
// em si é testada em syncRound/syncPush; aqui só o empurrão.
const User = require('../../../../src/models/User');
const db = require('../../../helpers/db');
const sync = require('../../../../src/services/google/sync');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createEvent } = require('../../../../src/services/actions/createEvent');
const { updateEvent } = require('../../../../src/services/actions/updateEvent');
const { deleteEvent } = require('../../../../src/services/actions/deleteEvent');
const { skipEventDate } = require('../../../../src/services/actions/skipEventDate');
const { createTask } = require('../../../../src/services/actions/createTask');
const { undoAction } = require('../../../../src/services/actions/undoAction');

let me;
let bot;
let spy;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
  spy = jest.spyOn(sync, 'requestRound').mockReturnValue(true);
});

afterEach(async () => {
  spy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('UC21: criar, corrigir, pular dia, apagar e desfazer pedem uma rodada', async () => {
  const { event } = await createEvent(bot, { title: 'Dentista', date: '2027-01-06', time: '15:00', recurrenceRule: { frequency: 'weekly' } });
  expect(spy).toHaveBeenCalledTimes(1);
  await updateEvent(bot, { eventId: event._id, changes: { time: '16:00' } });
  expect(spy).toHaveBeenCalledTimes(2);
  await skipEventDate(bot, { eventId: event._id, day: '2027-01-13' });
  expect(spy).toHaveBeenCalledTimes(3);
  const { botAction } = await deleteEvent(bot, { eventId: event._id });
  expect(spy).toHaveBeenCalledTimes(4);
  await undoAction(botAction._id, { actor: bot, confirm: true });
  expect(spy).toHaveBeenCalledTimes(5);
});

test('o que não é compromisso não pede rodada', async () => {
  await createTask(bot, { title: 'Comprar pão', kind: 'unica', belongsTo: me._id.toString() });
  expect(spy).not.toHaveBeenCalled();
});
