// Contrato do "item mudou": o que as ações anunciam à fila de avisos.
// A tarefa fila-de-avisos preenche queue.itemChanged e usa este arquivo como
// referência do que chega até ela.
const request = require('supertest');
const expressApp = require('../../../../src/app');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const db = require('../../../helpers/db');
const queue = require('../../../../src/services/notify/queue');
const { tokenFor } = require('../../../helpers/authToken');
const { waitForPartnerFact, countPartnerFactsAfterWait } = require('../../../helpers/waitFor');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createEvent } = require('../../../../src/services/actions/createEvent');
const { createTask } = require('../../../../src/services/actions/createTask');
const { completeTask } = require('../../../../src/services/actions/completeTask');
const { checkinHabit } = require('../../../../src/services/actions/checkinHabit');
const { undoAction } = require('../../../../src/services/actions/undoAction');
const { todayKeyInTimezone } = require('../../../../src/utils/dayKey');

let me;
let partner;
let bot;
let app;
let spy;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
  app = makeActor({ userId: me._id, team: 'principal', source: 'app' });
  spy = jest.spyOn(queue, 'itemChanged');
});

afterEach(async () => {
  spy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function announced() {
  return spy.mock.calls.map(([payload]) => ({ ...payload, itemId: String(payload.itemId) }));
}

describe('avisos de ações do robô', () => {
  test('criar compromisso pelo robô entra uma vez no agrupado do par', async () => {
    await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });

    expect(await countPartnerFactsAfterWait({ recipient: partner._id, kind: 'event-created' })).toBe(1);
  });

  test('criar compromisso pelo app entra no agrupado do par', async () => {
    await createEvent(app, { title: 'Dentista', date: '2026-12-22' });

    await waitForPartnerFact({ recipient: partner._id, kind: 'event-created' });
  });

  test('marcar hábito pelo robô manda o empurrãozinho ao par, igual ao app', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });

    await checkinHabit(bot, { habit: habit._id.toString(), day: todayKeyInTimezone() });

    const { job } = await waitForPartnerFact({ recipient: partner._id, kind: 'habit-nudge' });
    expect(job.type).toBe('E.empurrao');
  });

  test('criar tarefa na lista do par pelo robô avisa "Nova tarefa" na hora', async () => {
    await createTask(bot, { title: 'Levar o carro', kind: 'unica', belongsTo: partner._id.toString() });

    const { job } = await waitForPartnerFact({ recipient: partner._id, kind: 'task-for-you' });
    expect(job.type).toBe('E.tarefa-para-voce');
  });
});

describe('"item mudou"', () => {
  test('cada ação anuncia o tipo e o identificador certos', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });

    const { event } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    const { task } = await createTask(app, { title: 'Ler', kind: 'unica', belongsTo: me._id.toString() });
    await completeTask(bot, { taskId: task._id, completed: true });
    const { checkin } = await checkinHabit(app, { habit: habit._id.toString(), day: todayKeyInTimezone() });

    expect(announced()).toEqual([
      { team: 'principal', itemType: 'Event', itemId: String(event._id), change: 'created', source: 'bot' },
      { team: 'principal', itemType: 'TaskItem', itemId: String(task._id), change: 'created', source: 'app' },
      { team: 'principal', itemType: 'TaskItem', itemId: String(task._id), change: 'updated', source: 'bot' },
      { team: 'principal', itemType: 'HabitCheckin', itemId: String(checkin._id), change: 'created', source: 'app' },
    ]);
  });

  test('a rota do app também anuncia, porque passa pela ação', async () => {
    const item = await TaskItem.create({
      title: 'Levar o lixo',
      kind: 'diaria',
      belongsTo: me._id,
      createdBy: me._id,
      team: 'principal',
    });
    await request(expressApp)
      .patch(`/api/task-items/${item._id}/toggle`)
      .set('Authorization', `Bearer ${tokenFor(me)}`);

    expect(announced()).toEqual([
      { team: 'principal', itemType: 'TaskItem', itemId: String(item._id), change: 'updated', source: 'app' },
    ]);
  });

  test('cada desfazer anuncia o tipo e o identificador certos', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });
    const pending = await TaskItem.create({
      title: 'Levar o lixo',
      kind: 'diaria',
      belongsTo: me._id,
      createdBy: me._id,
      team: 'principal',
    });
    const created = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    const newTask = await createTask(bot, { title: 'Ler', kind: 'unica', belongsTo: me._id.toString() });
    const done = await completeTask(bot, { taskId: pending._id, completed: true });
    const mark = await checkinHabit(bot, { habit: habit._id.toString(), day: todayKeyInTimezone() });
    spy.mockClear();

    for (const { botAction } of [created, newTask, done, mark]) {
      const result = await undoAction(botAction._id, { actor: app });
      expect(result.status).toBe('undone');
    }

    expect(announced()).toEqual([
      { team: 'principal', itemType: 'Event', itemId: String(created.event._id), change: 'deleted', source: 'app' },
      { team: 'principal', itemType: 'TaskItem', itemId: String(newTask.task._id), change: 'deleted', source: 'app' },
      { team: 'principal', itemType: 'TaskItem', itemId: String(pending._id), change: 'updated', source: 'app' },
      { team: 'principal', itemType: 'HabitCheckin', itemId: String(mark.checkin._id), change: 'deleted', source: 'app' },
    ]);
  });

  test('desfazer recusado não anuncia nada', async () => {
    const { botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await undoAction(botAction._id, { actor: app });
    spy.mockClear();

    await undoAction(botAction._id, { actor: app });

    expect(spy).not.toHaveBeenCalled();
  });
});
