const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const mongoose = require('mongoose');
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
  test('desfazer "criar compromisso" apaga o compromisso (convite antigo no banco não atrapalha)', async () => {
    const { event, botAction } = await createEvent(bot, { title: 'Dentista', date: '2026-12-22' });
    await mongoose.connection.collection('invitations').insertOne({ event: event._id, inviter: me._id, invitee: partner._id, status: 'pending' });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'undone', changes: ['apaga o compromisso Dentista de 22/12'] });
    expect(await Event.findById(event._id)).toBeNull();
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

  test('desfazer uma marcação antiga, gravada ainda com a vez, não mexe em nenhum campo de vez', async () => {
    const { insertedId } = await Habit.collection.insertOne({
      name: 'Louça',
      type: 'casal',
      owner: null,
      currentTurnUserId: partner._id,
      subtasks: [],
      freezeDays: [],
      createdBy: me._id,
      active: true,
      team: 'principal',
    });
    const { checkin, botAction } = await checkinHabit(bot, { habit: insertedId.toString(), day: todayKeyInTimezone() });
    // Registro do jeito que o robô gravava antes de a vez sair do app.
    await BotAction.updateOne(
      { _id: botAction._id },
      { before: { currentTurnUserId: String(me._id), turnPassedTo: String(partner._id) } }
    );

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('undone');
    expect(result.changes).toHaveLength(1);
    expect(await HabitCheckin.findById(checkin._id)).toBeNull();
    expect(String((await Habit.collection.findOne({ _id: insertedId })).currentTurnUserId)).toBe(String(partner._id));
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

// habito-tarefa (UC9): desfazer a criação de uma rotina.
describe('desfazer "criar rotina"', () => {
  const Routine = require('../../../../src/models/Routine');
  const { createRoutine } = require('../../../../src/services/actions/routine');
  const NOW = new Date('2026-12-16T13:00:00Z');
  const PSI = { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' };

  test('sem marcação, as três peças e a rotina somem', async () => {
    const { routine, botAction } = await createRoutine(bot, PSI, { now: NOW });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'undone', changes: ['apaga a rotina Psicólogo (compromisso, hábito e tarefa)'] });
    expect(await Routine.findById(routine._id)).toBeNull();
    expect(await Event.countDocuments()).toBe(0);
    expect(await Habit.countDocuments()).toBe(0);
    expect(await TaskItem.countDocuments()).toBe(0);
  });

  test('com marcação, o hábito fica arquivado com ela', async () => {
    const { routine, botAction } = await createRoutine(bot, PSI, { now: NOW });
    await HabitCheckin.create({ habit: routine.habit, user: me._id, day: '2026-12-16', team: 'principal' });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.changes).toEqual([
      'apaga o compromisso e a tarefa da rotina Psicólogo',
      'o hábito Psicólogo fica arquivado, com as marcações',
    ]);
    expect((await Habit.findById(routine.habit)).active).toBe(false);
    expect(await HabitCheckin.countDocuments()).toBe(1);
    expect(await Event.countDocuments()).toBe(0);
    expect((await Routine.findById(routine._id)).archived).toBe(true);
  });

  test('depois que alguém mexeu na rotina, é recusado', async () => {
    const { routine, botAction } = await createRoutine(bot, PSI, { now: NOW });
    await Routine.updateOne({ _id: routine._id }, { time: '16:00' });

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({ status: 'refused', reason: 'Alguém já mexeu nesta rotina depois; não dá para desfazer' });
  });

  test('rotina já apagada é recusada', async () => {
    const { routine, botAction } = await createRoutine(bot, PSI, { now: NOW });
    await Routine.updateOne({ _id: routine._id }, { archived: true });

    expect(await undoAction(botAction._id, { actor: meActor })).toEqual({ status: 'refused', reason: 'A rotina já foi apagada' });
  });
});

// habito-tarefa (UC29): desfazer a marcação de um dia já julgado refaz a
// sequência, em hábito comum e em hábito de rotina.
describe('desfazer marcação de dia já julgado (UC29)', () => {
  const { evaluateHabitStreaks } = require('../../../../src/services/habitStreakService');
  const { createRoutine } = require('../../../../src/services/actions/routine');
  const { zonedDateTime, dayOfWeekFromKey } = require('../../../../src/utils/dayKey');
  const today = () => todayKeyInTimezone();
  const daysAgo = (n) => addDaysToKey(today(), -n);

  async function commonHabit() {
    const habit = await Habit.create({
      name: 'Ler',
      type: 'individual',
      owner: me._id,
      maxMissesPerWeek: 0,
      createdBy: me._id,
      team: 'principal',
    });
    await Habit.collection.updateOne({ _id: habit._id }, { $set: { createdAt: zonedDateTime(daysAgo(4), '08:00') } });
    return habit;
  }
  const markOn = (habit, day) => checkinHabit(bot, { habit: String(habit._id), day }, { now: zonedDateTime(day, '20:00') });
  const judgeUpToToday = async () => {
    for (const n of [3, 2, 1, 0]) await evaluateHabitStreaks({ todayKey: daysAgo(n) });
  };

  test('hábito comum: a marcação de dois dias atrás some e a sequência é refeita', async () => {
    const habit = await commonHabit();
    await markOn(habit, daysAgo(3));
    const { checkin, botAction } = await markOn(habit, daysAgo(2));
    await markOn(habit, daysAgo(1));
    await judgeUpToToday();
    expect((await Habit.findById(habit._id)).currentStreak).toBe(3);

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result).toEqual({
      status: 'undone',
      changes: [`apaga a marcação do hábito Ler de ${daysAgo(2).slice(8, 10)}/${daysAgo(2).slice(5, 7)}`, 'a sequência do hábito é refeita'],
    });
    expect(await HabitCheckin.findById(checkin._id)).toBeNull();
    const saved = await Habit.findById(habit._id);
    expect([saved.currentStreak, saved.bestStreak, saved.lastEvaluatedDay]).toEqual([1, 1, daysAgo(1)]);
    expect(saved.streakHistory.map((h) => h.length)).toEqual([1]);
  });

  test('hábito de rotina: a marcação some e a sequência da semana é refeita', async () => {
    const day = daysAgo(2);
    const { routine } = await createRoutine(
      meActor,
      { name: 'Psicólogo', daysOfWeek: [dayOfWeekFromKey(day)], time: '15:00' },
      { now: zonedDateTime(daysAgo(3), '08:00') }
    );
    const { botAction } = await checkinHabit(bot, { habit: String(routine.habit), day }, { now: zonedDateTime(day, '20:00') });
    expect((await Habit.findById(routine.habit)).currentStreak).toBe(1);

    const result = await undoAction(botAction._id, { actor: meActor });

    expect(result.status).toBe('undone');
    expect(await HabitCheckin.countDocuments({ habit: routine.habit })).toBe(0);
    expect((await Habit.findById(routine.habit)).currentStreak).toBe(0);
  });

  test('com mais de 3 dias, pede confirmação antes', async () => {
    const habit = await commonHabit();
    const { checkin, botAction } = await markOn(habit, daysAgo(2));
    await judgeUpToToday();
    await BotAction.collection.updateOne({ _id: botAction._id }, { $set: { createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) } });

    const ask = await undoAction(botAction._id, { actor: meActor });
    expect(ask.status).toBe('needsConfirmation');
    expect(await HabitCheckin.findById(checkin._id)).not.toBeNull();

    const done = await undoAction(botAction._id, { actor: meActor, confirm: true });
    expect(done.status).toBe('undone');
    expect((await Habit.findById(habit._id)).currentStreak).toBe(0);
  });
});
