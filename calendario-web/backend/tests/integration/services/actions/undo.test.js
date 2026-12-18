const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const Invitation = require('../../../../src/models/Invitation');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const TaskItem = require('../../../../src/models/TaskItem');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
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
let meActor;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
  meActor = makeActor({ userId: me._id, team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function pendingTask(overrides = {}) {
  return TaskItem.create({
    title: 'Levar o lixo',
    kind: 'diaria',
    belongsTo: me._id,
    createdBy: me._id,
    team: 'principal',
    ...overrides,
  });
}

describe('desfazer "criar compromisso" e "criar tarefa"', () => {
  test('desfazer "criar compromisso" apaga o compromisso e os convites dele', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await Invitation.create({ event: event._id, inviter: me._id, invitee: partner._id });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'undone', changes: ['apaga o compromisso Dentista de 22/12'] });
    expect(await Event.findById(event._id)).toBeNull();
    expect(await Invitation.countDocuments({ event: event._id })).toBe(0);
    const saved = await BotAction.findById(botAction._id);
    expect(saved.undoneAt).not.toBeNull();
    expect(String(saved.undoneBy)).toBe(String(me._id));
  });

  test('desfazer "criar tarefa" apaga a tarefa', async () => {
    const { task, botAction } = await createTask(bot, {
      title: 'Levar o carro',
      kind: 'unica',
      belongsTo: partner._id.toString(),
    });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'undone', changes: ['apaga a tarefa Levar o carro'] });
    expect(await TaskItem.findById(task._id)).toBeNull();
  });
});

describe('desfazer "concluir tarefa" e "marcar hábito"', () => {
  test('desfazer "concluir tarefa" volta a tarefa para pendente', async () => {
    const item = await pendingTask();
    const { botAction } = await completeTask(bot, { taskId: item._id, completed: true });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'undone', changes: ['a tarefa Levar o lixo volta a ficar pendente'] });
    const after = await TaskItem.findById(item._id);
    expect(after.completed).toBe(false);
    expect(after.completedAt).toBeNull();
  });

  test('desfazer "marcar hábito" apaga a marcação', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });
    const today = todayKeyInTimezone();
    const { checkin, botAction } = await checkinHabit(bot, { habit: habit._id.toString(), day: today });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('undone');
    expect(result.changes).toEqual([`apaga a marcação do hábito Academia de ${today.slice(8, 10)}/${today.slice(5, 7)}`]);
    expect(await HabitCheckin.findById(checkin._id)).toBeNull();
  });

  test('na vez alternada, desfazer a marcação devolve a vez', async () => {
    const habit = await Habit.create({
      name: 'Louça',
      type: 'alternado',
      currentTurnUserId: me._id,
      createdBy: me._id,
      team: 'principal',
    });
    const { botAction } = await checkinHabit(bot, { habit: habit._id.toString(), day: todayKeyInTimezone() });
    expect(String((await Habit.findById(habit._id)).currentTurnUserId)).toBe(String(partner._id));

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('undone');
    expect(result.changes[1]).toBe('a vez do hábito Louça volta para Victor');
    expect(String((await Habit.findById(habit._id)).currentTurnUserId)).toBe(String(me._id));
  });
});
