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
const { todayKeyInTimezone, addDaysToKey } = require('../../../../src/utils/dayKey');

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

describe('desfazer recusado', () => {
  test('quando alguém editou o compromisso depois', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await Event.updateOne({ _id: event._id }, { title: 'Dentista (remarcado)' });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'refused', reason: 'Alguém já mexeu neste compromisso depois; não dá para desfazer' });
    expect(await Event.findById(event._id)).not.toBeNull();
  });

  test('quando a tarefa criada já foi concluída', async () => {
    const { task, botAction } = await createTask(bot, { title: 'Ler', kind: 'unica', belongsTo: me._id.toString() });
    await TaskItem.updateOne({ _id: task._id }, { completed: true, completedAt: new Date() });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('refused');
    expect(result.reason).toBe('A tarefa já foi concluída; não dá para desfazer a criação');
    expect(await TaskItem.findById(task._id)).not.toBeNull();
  });

  test('quando alguém desmarcou a tarefa que o robô concluiu', async () => {
    const item = await pendingTask();
    const { botAction } = await completeTask(bot, { taskId: item._id, completed: true });
    await TaskItem.updateOne({ _id: item._id }, { title: 'Levar o lixo reciclável' });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'refused', reason: 'Alguém já mexeu nesta tarefa depois; não dá para desfazer' });
  });

  test('a virada da meia-noite, que só carimba a tarefa, não conta como "alguém mexeu"', async () => {
    const { task, botAction } = await createTask(bot, { title: 'Regar', kind: 'diaria', belongsTo: me._id.toString() });
    await TaskItem.updateOne({ _id: task._id }, { lastResetKey: '2099-01-01' });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('undone');
  });

  test('quando a marcação tem reação do par', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });
    const { checkin, botAction } = await checkinHabit(bot, { habit: habit._id.toString(), day: todayKeyInTimezone() });
    await HabitCheckin.updateOne({ _id: checkin._id }, { $push: { reactions: { user: partner._id, emoji: '🔥' } } });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'refused', reason: 'O par já reagiu a esta marcação; não dá para desfazer' });
    expect(await HabitCheckin.findById(checkin._id)).not.toBeNull();
  });

  test('quando o dia do hábito já foi julgado', async () => {
    const today = todayKeyInTimezone();
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });
    const { checkin, botAction } = await checkinHabit(bot, { habit: habit._id.toString(), day: today });
    await Habit.updateOne({ _id: habit._id }, { lastEvaluatedDay: today });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({
      status: 'refused',
      reason: 'O dia desta marcação já entrou na sequência do hábito; não dá mais para desfazer por aqui',
    });
    expect(await HabitCheckin.findById(checkin._id)).not.toBeNull();
  });

  test('quando a marcação é de ontem (o dia já virou)', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });
    const yesterday = addDaysToKey(todayKeyInTimezone(), -1);
    const { botAction } = await checkinHabit(bot, { habit: habit._id.toString(), day: yesterday });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('refused');
  });

  test('quando a ação já tinha sido desfeita', async () => {
    const { botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await undoAction(botAction._id, { actor: meActor });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'refused', reason: 'Esta ação já foi desfeita' });
  });

  test('quando a ação é de outro casal', async () => {
    const stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'teste' });
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });

    const result = await undoAction(botAction._id, { actor: makeActor({ userId: stranger._id, team: 'teste' }) });

    expect(result).toEqual({ status: 'refused', reason: 'Ação não encontrada' });
    expect(await Event.findById(event._id)).not.toBeNull();
  });

  test('qualquer um dos dois pode desfazer', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });

    const result = await undoAction(botAction._id, { actor: makeActor({ userId: partner._id, team: 'principal' }) });

    expect(result.status).toBe('undone');
    expect(await Event.findById(event._id)).toBeNull();
    expect(String((await BotAction.findById(botAction._id)).undoneBy)).toBe(String(partner._id));
  });
});

describe('prazo do desfazer', () => {
  const DAY = 24 * 60 * 60 * 1000;

  // Envelhece a ação direto na coleção: o Mongoose protege createdAt.
  async function ageAction(botAction, days) {
    await BotAction.collection.updateOne(
      { _id: botAction._id },
      { $set: { createdAt: new Date(Date.now() - days * DAY) } }
    );
  }

  test('até 3 dias depois da ação, desfaz direto', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await ageAction(botAction, 2.9);

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('undone');
    expect(await Event.findById(event._id)).toBeNull();
  });

  test('depois de 3 dias, sem confirmação não desfaz e devolve a lista do que vai mudar', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await ageAction(botAction, 4);

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'needsConfirmation', changes: ['apaga o compromisso Dentista de 22/12'] });
    expect(await Event.findById(event._id)).not.toBeNull();
    expect((await BotAction.findById(botAction._id)).undoneAt).toBeNull();
  });

  test('depois de 3 dias, com confirmação desfaz', async () => {
    const item = await pendingTask();
    const { botAction } = await completeTask(bot, { taskId: item._id, completed: true });
    await ageAction(botAction, 4);

    const result = await undoAction(botAction._id, { actor: meActor, confirm: true });

    expect(result).toEqual({ status: 'undone', changes: ['a tarefa Levar o lixo volta a ficar pendente'] });
    expect((await TaskItem.findById(item._id)).completed).toBe(false);
  });

  test('"alguém já mexeu" recusa também depois dos 3 dias, mesmo com confirmação', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await Event.updateOne({ _id: event._id }, { time: '10:00' });
    await ageAction(botAction, 4);

    const semConfirmar = await undoAction(botAction._id, { actor: meActor });
    const confirmando = await undoAction(botAction._id, { actor: meActor, confirm: true });

    expect(semConfirmar.status).toBe('refused');
    expect(confirmando.status).toBe('refused');
    expect(await Event.findById(event._id)).not.toBeNull();
  });
});
