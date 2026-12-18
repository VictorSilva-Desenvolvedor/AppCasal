// Recalcular a sequência da rotina ao marcar, desmarcar e na virada do dia
// (habito-tarefa, UC16).
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { makeActor } = require('../../../src/services/actions/actor');
const { createRoutine } = require('../../../src/services/actions/routine');
const { checkinHabit } = require('../../../src/services/actions/checkinHabit');
const { evaluateHabitStreaks } = require('../../../src/services/habitStreakService');
const { recalcRoutineStreak } = require('../../../src/services/routineStreakRecalc');
const { todayKeyInTimezone, mondayStartKey, addDaysToKey } = require('../../../src/utils/dayKey');

let me;
let actor;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', includeInHabits: true });
  actor = makeActor({ userId: me._id, team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// Rotina de quarta, começada na segunda 30/11/2026.
async function psi() {
  const { routine } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' }, { now: new Date('2026-11-30T15:00:00Z') });
  return routine;
}
const mark = (routine, day) => HabitCheckin.create({ habit: routine.habit, user: me._id, day, team: 'principal' });
const streakOf = async (routine) => {
  const h = await Habit.findById(routine.habit);
  return { current: h.currentStreak, best: h.bestStreak };
};

test('marcar na sexta a quarta esquecida muda a sequência na hora', async () => {
  const routine = await psi();
  await mark(routine, '2026-12-02');
  await mark(routine, '2026-12-09');

  await checkinHabit(actor, { habit: String(routine.habit), day: '2026-12-16' }, { now: new Date('2026-12-18T15:00:00Z') });

  expect(await streakOf(routine)).toEqual({ current: 3, best: 3 });
});

test('a virada do dia não quebra a rotina numa quinta sem marcação na quarta', async () => {
  const routine = await psi();
  await mark(routine, '2026-12-02');
  await mark(routine, '2026-12-09');

  await evaluateHabitStreaks({ todayKey: '2026-12-17' });

  const habit = await Habit.findById(routine.habit);
  expect(habit.currentStreak).toBe(2);
  expect(habit.streakHistory).toHaveLength(0);
  expect(habit.lastEvaluatedDay).toBe('2026-12-16');
});

test('a virada do dia quebra quando a semana fechou incompleta', async () => {
  const routine = await psi();
  await mark(routine, '2026-12-02');
  await mark(routine, '2026-12-09');

  await evaluateHabitStreaks({ todayKey: '2026-12-21' });

  expect(await streakOf(routine)).toEqual({ current: 0, best: 2 });
});

test('desmarcar pela rota desfaz a conta', async () => {
  // Rotina de segunda, com as duas segundas anteriores marcadas (dias reais).
  const monday = mondayStartKey(todayKeyInTimezone());
  const { routine } = await createRoutine(actor, { name: 'Pilates', daysOfWeek: [1], time: '07:00' }, { now: new Date(`${addDaysToKey(monday, -14)}T15:00:00Z`) });
  await mark(routine, addDaysToKey(monday, -14));
  const last = await mark(routine, addDaysToKey(monday, -7));
  await recalcRoutineStreak(routine.habit);
  const before = await streakOf(routine);

  const res = await request(app)
    .delete(`/api/habit-checkins/${last._id}`)
    .set({ Authorization: `Bearer ${tokenFor(me)}` });

  expect(res.status).toBe(204);
  expect(before.current).toBe(2);
  expect(await streakOf(routine)).toEqual({ current: 0, best: 1 });
});
