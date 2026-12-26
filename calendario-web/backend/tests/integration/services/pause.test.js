// Pausa temporária de hábito e tarefa (acoes-completas): "sem academia essa
// semana". Num dia pausado o item some do Meu dia e das listas do dia, não
// gera aviso e não conta na sequência; quando o trecho acaba, volta sozinho.
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const TaskItem = require('../../../src/models/TaskItem');
const NotificationJob = require('../../../src/models/NotificationJob');
const db = require('../../helpers/db');
const queue = require('../../../src/services/notify/queue');
const notify = require('../../../src/services/notify/deliver');
const { getToday } = require('../../../src/services/today');
const { habitsForUserOnDay } = require('../../../src/services/notify/habitDay');
const { evaluateHabitStreaks, recomputeHabitStreak } = require('../../../src/services/habitStreakService');
const { queryTasks } = require('../../../src/services/bot/queries/tasks');
const { buildMorningSummary } = require('../../../src/services/notify/summaries');
const { isPausedOn, pausedUntil, notPausedOn, hasPauseBetween } = require('../../../src/utils/pause');
const { zonedDateTime, todayKeyInTimezone } = require('../../../src/utils/dayKey');

// Quinta, 17/12/2026, 10:00 em São Paulo. A pausa vai de quinta a domingo.
const THURSDAY = '2026-12-17';
const SUNDAY = '2026-12-20';
const MONDAY = '2026-12-21';
const NOW = zonedDateTime(THURSDAY, '10:00');
const PAUSE = { from: THURSDAY, to: SUNDAY };

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'x', team: 'principal', includeInHabits: true });
  partner = await User.create({ name: 'Maria', password: 'x', team: 'principal', includeInHabits: true });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});

afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const habit = (extra = {}) =>
  Habit.create({
    name: 'Academia',
    type: 'individual',
    owner: me._id,
    reminderTime: '18:00',
    createdBy: me._id,
    team: 'principal',
    ...extra,
  });

const task = (extra = {}) =>
  TaskItem.create({
    title: 'Academia',
    kind: 'diaria',
    period: 'tarde',
    belongsTo: me._id,
    createdBy: me._id,
    lastResetKey: todayKeyInTimezone(),
    team: 'principal',
    ...extra,
  });

describe('as contas da pausa', () => {
  test('o trecho vale do primeiro ao último dia, os dois inclusive', () => {
    const doc = { pauses: [PAUSE] };
    expect(isPausedOn(doc, '2026-12-16')).toBe(false);
    expect(isPausedOn(doc, THURSDAY)).toBe(true);
    expect(isPausedOn(doc, SUNDAY)).toBe(true);
    expect(isPausedOn(doc, MONDAY)).toBe(false);
    expect(isPausedOn({}, THURSDAY)).toBe(false);
    expect(pausedUntil(doc, '2026-12-18')).toBe(SUNDAY);
    expect(pausedUntil(doc, MONDAY)).toBeNull();
    expect(hasPauseBetween(doc, '2026-12-13', '2026-12-17')).toBe(true);
    expect(hasPauseBetween(doc, MONDAY, '2026-12-27')).toBe(false);
  });

  test('o filtro do banco deixa passar o que não tem pausa e o que já voltou', async () => {
    await task({ title: 'Sem pausa' });
    await task({ title: 'Pausada', pauses: [PAUSE] });
    await task({ title: 'Já voltou', pauses: [{ from: '2026-12-01', to: '2026-12-07' }] });
    const titles = (await TaskItem.find({ team: 'principal', ...notPausedOn(THURSDAY) })).map((t) => t.title).sort();
    expect(titles).toEqual(['Já voltou', 'Sem pausa']);
  });
});

describe('Meu dia e listas', () => {
  test('hábito e tarefa pausados somem do Meu dia; o resto fica', async () => {
    await habit({ pauses: [PAUSE] });
    await habit({ name: 'Ler' });
    await task({ pauses: [PAUSE] });
    await task({ title: 'Lavar louça' });

    const out = await getToday({ team: 'principal', userId: me._id, now: NOW });

    expect(out.habits.map((h) => h.name)).toEqual(['Ler']);
    expect(out.tasks.map((t) => t.title)).toEqual(['Lavar louça']);
  });

  test('passado o trecho, voltam sozinhos', async () => {
    await habit({ pauses: [PAUSE] });
    await task({ pauses: [PAUSE] });

    const out = await getToday({ team: 'principal', userId: me._id, now: zonedDateTime(MONDAY, '10:00') });

    expect(out.habits.map((h) => h.name)).toEqual(['Academia']);
    expect(out.tasks.map((t) => t.title)).toEqual(['Academia']);
  });

  test('a consulta de tarefas do robô não lista a pausada', async () => {
    await task({ pauses: [PAUSE] });
    await task({ title: 'Lavar louça' });
    const out = await queryTasks({ team: 'principal', askerId: me._id, personId: me._id, today: THURSDAY });
    expect(out.items.map((t) => t.title)).toEqual(['Lavar louça']);
  });

  test('os hábitos do dia (avisos e resumos) deixam o pausado de fora, inclusive o semanal', async () => {
    await habit({ pauses: [PAUSE] });
    await habit({ name: 'Correr', frequency: { kind: 'vezes_por_semana', timesPerWeek: 3 }, pauses: [PAUSE] });
    await habit({ name: 'Ler' });
    const states = await habitsForUserOnDay(me, THURSDAY);
    expect(states.map((s) => s.habit.name)).toEqual(['Ler']);
  });

  test('o resumo da manhã não conta a tarefa nem o hábito pausados', async () => {
    await habit({ pauses: [PAUSE] });
    await task({ pauses: [PAUSE] });
    await task({ title: 'Lavar louça' });
    const summary = await buildMorningSummary({ user: me, dayKey: THURSDAY });
    expect(summary.counts).toMatchObject({ habits: 0, tasks: 1 });
  });
});

describe('avisos', () => {
  test('tarefa pausada não entra no aviso do período', async () => {
    await task({ pauses: [PAUSE] });
    await queue.planDay({ user: me, dayKey: THURSDAY, now: zonedDateTime(THURSDAY, '00:10') });
    expect(await NotificationJob.countDocuments({ type: 'C.abre-periodo', user: me._id })).toBe(0);
  });

  test('hábito pausado não ganha lembrete', async () => {
    const h = await habit({ pauses: [PAUSE] });
    await queue.planDay({ user: me, dayKey: THURSDAY, now: zonedDateTime(THURSDAY, '00:10') });
    expect(await NotificationJob.countDocuments({ itemType: 'Habit', itemId: h._id })).toBe(0);
  });

  test('pausado depois de planejado: o lembrete cai na hora de enviar', async () => {
    const h = await habit();
    await queue.planDay({ user: me, dayKey: THURSDAY, now: zonedDateTime(THURSDAY, '00:10') });
    expect(await NotificationJob.countDocuments({ itemType: 'Habit', itemId: h._id, status: 'pending' })).toBeGreaterThan(0);

    await Habit.updateOne({ _id: h._id }, { pauses: [PAUSE] });
    await queue.runTick({ now: zonedDateTime(THURSDAY, '18:00') });

    expect(deliverSpy.mock.calls.filter(([, n]) => n.type && n.type.startsWith('B.'))).toHaveLength(0);
  });
});

describe('sequência', () => {
  test('dia pausado não quebra nem soma', async () => {
    const h = await habit({ currentStreak: 5, bestStreak: 5, pauses: [{ from: '2026-12-16', to: '2026-12-16' }] });
    await evaluateHabitStreaks({ todayKey: THURSDAY });
    const saved = await Habit.findById(h._id);
    expect(saved.currentStreak).toBe(5);
    expect(saved.lastEvaluatedDay).toBe('2026-12-16');
  });

  test('semana com dia pausado e meta não batida não quebra a sequência semanal', async () => {
    const h = await habit({
      name: 'Correr',
      frequency: { kind: 'vezes_por_semana', timesPerWeek: 3 },
      currentStreak: 2,
      bestStreak: 2,
      pauses: [{ from: '2026-12-17', to: '2026-12-19' }],
    });
    await HabitCheckin.create({ habit: h._id, user: me._id, day: '2026-12-14', team: 'principal' });
    // Sábado 19/12 é julgado no domingo 20/12.
    await evaluateHabitStreaks({ todayKey: SUNDAY });
    const saved = await Habit.findById(h._id);
    expect(saved.currentStreak).toBe(2);
    expect(saved.lastEvaluatedDay).toBe('2026-12-19');
  });

  test('refazer a sequência também pula os dias pausados', async () => {
    const created = new Date('2026-12-14T15:00:00Z');
    const h = await habit({ createdAt: created, lastEvaluatedDay: '2026-12-16', pauses: [{ from: '2026-12-15', to: '2026-12-15' }] });
    await Habit.collection.updateOne({ _id: h._id }, { $set: { createdAt: created } });
    for (const day of ['2026-12-14', '2026-12-16']) {
      await HabitCheckin.create({ habit: h._id, user: me._id, day, team: 'principal' });
    }
    const saved = await recomputeHabitStreak(h._id);
    expect(saved.currentStreak).toBe(2);
  });
});
