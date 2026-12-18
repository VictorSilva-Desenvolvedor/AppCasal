const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const db = require('../../helpers/db');
const { evaluateHabitStreaks } = require('../../../src/services/habitStreakService');

// Rede de segurança do julgamento da meia-noite como ele é hoje (habito-tarefa,
// UC1). "Hoje" é passado à função; o dia julgado é a véspera.
let me;
let partner;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', includeInHabits: true });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal', includeInHabits: true });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// 2026-12-17 é quinta; a véspera julgada é quarta (3).
const TODAY = '2026-12-17';
const WEDNESDAY = '2026-12-16';

function weekdayHabit(overrides = {}) {
  return Habit.create({
    name: 'Psicólogo',
    type: 'individual',
    owner: me._id,
    frequency: { kind: 'dias_semana', daysOfWeek: [3] },
    createdBy: me._id,
    team: 'principal',
    ...overrides,
  });
}

async function judge() {
  await evaluateHabitStreaks({ todayKey: TODAY });
}

describe('julgamento da meia-noite (dias marcados)', () => {
  test('dia esperado e completo soma na sequência', async () => {
    const habit = await weekdayHabit({ currentStreak: 2, bestStreak: 2 });
    await HabitCheckin.create({ habit: habit._id, user: me._id, day: WEDNESDAY, team: 'principal' });

    await judge();

    const saved = await Habit.findById(habit._id);
    expect(saved.currentStreak).toBe(3);
    expect(saved.bestStreak).toBe(3);
    expect(saved.lastEvaluatedDay).toBe(WEDNESDAY);
  });

  test('falta tolerada não soma nem quebra', async () => {
    const habit = await weekdayHabit({ currentStreak: 4, bestStreak: 4, maxMissesPerWeek: 1 });

    await judge();

    const saved = await Habit.findById(habit._id);
    expect(saved.currentStreak).toBe(4);
    expect(saved.missesThisWeek).toBe(1);
  });

  test('falta além da tolerância quebra e guarda o pedaço no histórico', async () => {
    const habit = await weekdayHabit({ currentStreak: 4, bestStreak: 4 });

    await judge();

    const saved = await Habit.findById(habit._id);
    expect(saved.currentStreak).toBe(0);
    expect(saved.bestStreak).toBe(4);
    expect(saved.streakHistory).toHaveLength(1);
    expect(saved.streakHistory[0]).toMatchObject({ endDay: '2026-12-15', length: 4, unit: 'dias' });
  });

  test('dia não esperado é ignorado', async () => {
    const habit = await weekdayHabit({ frequency: { kind: 'dias_semana', daysOfWeek: [1] }, currentStreak: 2 });

    await judge();

    const saved = await Habit.findById(habit._id);
    expect(saved.currentStreak).toBe(2);
    expect(saved.lastEvaluatedDay).toBe(WEDNESDAY);
  });

  test('rodar duas vezes no mesmo dia não soma duas vezes', async () => {
    const habit = await weekdayHabit();
    await HabitCheckin.create({ habit: habit._id, user: me._id, day: WEDNESDAY, team: 'principal' });

    await judge();
    await judge();

    expect((await Habit.findById(habit._id)).currentStreak).toBe(1);
  });

  test('o hábito do casal só soma quando os dois marcaram', async () => {
    const habit = await Habit.create({
      name: 'Caminhar',
      type: 'casal',
      frequency: { kind: 'diario' },
      createdBy: me._id,
      team: 'principal',
    });
    await HabitCheckin.create({ habit: habit._id, user: me._id, day: WEDNESDAY, team: 'principal' });

    await judge();

    expect((await Habit.findById(habit._id)).currentStreak).toBe(0);
    expect(partner).toBeTruthy();
  });
});

describe('hábito quinzenal', () => {
  test('é julgado sem falhar, de 14 em 14 dias a partir da criação', async () => {
    const habit = await Habit.create({
      name: 'Faxina',
      type: 'individual',
      owner: me._id,
      frequency: { kind: 'quinzenal' },
      createdBy: me._id,
      team: 'principal',
      createdAt: new Date('2026-12-02T15:00:00Z'),
    });
    await HabitCheckin.create({ habit: habit._id, user: me._id, day: WEDNESDAY, team: 'principal' });

    await judge();

    const saved = await Habit.findById(habit._id);
    expect(saved.lastEvaluatedDay).toBe(WEDNESDAY);
    expect(saved.currentStreak).toBe(1);
  });
});
