const mongoose = require('mongoose');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createEvent } = require('../../../../src/services/actions/createEvent');
const { createTask } = require('../../../../src/services/actions/createTask');
const { completeTask } = require('../../../../src/services/actions/completeTask');
const { checkinHabit } = require('../../../../src/services/actions/checkinHabit');
const { todayKeyInTimezone } = require('../../../../src/utils/dayKey');

let me;
let partner;
let bot;
let app;
const messageId = new mongoose.Types.ObjectId();

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot', botMessage: messageId });
  app = makeActor({ userId: me._id, team: 'principal', source: 'app' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

describe('registro BotAction', () => {
  test('criar compromisso pelo robô grava o registro com a foto de depois', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });

    const saved = await BotAction.findById(botAction._id);
    expect(saved.kind).toBe('createEvent');
    expect(saved.itemType).toBe('Event');
    expect(String(saved.itemId)).toBe(String(event._id));
    expect(String(saved.message)).toBe(String(messageId));
    expect(String(saved.requestedBy)).toBe(String(me._id));
    expect(saved.team).toBe('principal');
    expect(saved.before).toBeNull();
    expect(saved.after.title).toBe('Dentista');
    expect(String(saved.after.creator)).toBe(String(me._id));
    expect(saved.undoneAt).toBeNull();
    expect(saved.needsReview).toBe(false);
  });

  test('criar tarefa pelo robô grava o registro', async () => {
    const { task, botAction } = await createTask(bot, {
      title: 'Levar o carro',
      kind: 'unica',
      belongsTo: partner._id.toString(),
    });

    expect(botAction.kind).toBe('createTask');
    expect(botAction.itemType).toBe('TaskItem');
    expect(String(botAction.itemId)).toBe(String(task._id));
    expect(String(botAction.after.belongsTo)).toBe(String(partner._id));
  });

  test('concluir tarefa pelo robô grava o valor de antes', async () => {
    const item = await TaskItem.create({
      title: 'Levar o lixo',
      kind: 'diaria',
      belongsTo: me._id,
      createdBy: me._id,
      team: 'principal',
    });

    const { botAction } = await completeTask(bot, { taskId: item._id, completed: true });

    expect(botAction.kind).toBe('completeTask');
    expect(botAction.before).toEqual({ completed: false, completedAt: null, completedBy: null });
    expect(botAction.after.completed).toBe(true);
  });

  test('marcar hábito pelo robô grava o registro, com a vez de antes no alternado', async () => {
    const habit = await Habit.create({
      name: 'Louça',
      type: 'alternado',
      currentTurnUserId: me._id,
      createdBy: me._id,
      team: 'principal',
    });

    const { checkin, botAction } = await checkinHabit(bot, { habit: habit._id.toString(), day: todayKeyInTimezone() });

    expect(botAction.kind).toBe('checkinHabit');
    expect(botAction.itemType).toBe('HabitCheckin');
    expect(String(botAction.itemId)).toBe(String(checkin._id));
    expect(botAction.before).toEqual({ currentTurnUserId: String(me._id), turnPassedTo: String(partner._id) });
  });

  test('ações vindas do app não gravam registro', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });

    const event = await createEvent(app, { title: 'Dentista', date: '2026-12-22' });
    const task = await createTask(app, { title: 'Ler', kind: 'unica', belongsTo: me._id.toString() });
    const done = await completeTask(app, { taskId: task.task._id, completed: true });
    const mark = await checkinHabit(app, { habit: habit._id.toString(), day: todayKeyInTimezone() });

    expect([event.botAction, task.botAction, done.botAction, mark.botAction]).toEqual([null, null, null, null]);
    expect(await BotAction.countDocuments()).toBe(0);
  });
});
