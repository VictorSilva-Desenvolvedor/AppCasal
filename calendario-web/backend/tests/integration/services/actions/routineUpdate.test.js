// Mudar a rotina sem mexer no passado (habito-tarefa, UC22).
const request = require('supertest');
const server = require('../../../../src/app');
const User = require('../../../../src/models/User');
const Routine = require('../../../../src/models/Routine');
const Event = require('../../../../src/models/Event');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const db = require('../../../helpers/db');
const { tokenFor } = require('../../../helpers/authToken');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createRoutine, updateRoutine, deleteRoutine } = require('../../../../src/services/actions/routine');
const { occursOn } = require('../../../../src/utils/recurrence');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

let me;
let app;
const NOW = zonedDateTime('2026-12-18', '10:00'); // sexta

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', includeInHabits: true });
  app = makeActor({ userId: me._id, team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function psi() {
  const { routine } = await createRoutine(app, { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' }, { now: zonedDateTime('2026-11-30', '09:00') });
  await Event.updateOne({ _id: routine.event }, { color: '#00aa00' });
  return routine;
}

test('mudar para quinta às 16h: a série antiga termina ontem e a nova começa hoje', async () => {
  const routine = await psi();

  const { routine: saved } = await updateRoutine(app, { routineId: routine._id, changes: { daysOfWeek: [4], time: '16:00' } }, { now: NOW });

  const old = await Event.findById(routine.event);
  expect(old.recurrenceRule.endDate.toISOString()).toBe('2026-12-17T00:00:00.000Z');
  expect(occursOn(old, '2026-12-16')).toBe(true);
  expect(old.time).toBe('15:00');
  expect(occursOn(old, '2026-12-23')).toBe(false);

  expect(saved.pastEvents.map(String)).toEqual([String(routine.event)]);
  const current = await Event.findById(saved.event);
  expect(current).toMatchObject({ title: 'Psicólogo', time: '16:00', color: '#00aa00' });
  expect(current.reminderOffsets).toEqual([]);
  expect(occursOn(current, '2026-12-24')).toBe(true);
  expect(occursOn(current, '2026-12-17')).toBe(false);

  const habit = await Habit.findById(routine.habit);
  expect(habit.frequency.daysOfWeek).toEqual([4]);
  expect(saved).toMatchObject({ daysOfWeek: [4], time: '16:00' });
});

test('mudar o nome leva junto o hábito, a tarefa e o compromisso atual', async () => {
  const routine = await psi();

  await updateRoutine(app, { routineId: routine._id, changes: { name: 'Terapia' } }, { now: NOW });

  expect((await Habit.findById(routine.habit)).name).toBe('Terapia');
  expect((await TaskItem.findById(routine.task)).title).toBe('Terapia');
  expect((await Event.findById(routine.event)).title).toBe('Terapia');
  expect((await Routine.findById(routine._id)).pastEvents).toEqual([]);
});

test('as marcações ficam; apagar depois leva os compromissos antigos e o novo', async () => {
  const routine = await psi();
  await HabitCheckin.create({ habit: routine.habit, user: me._id, day: '2026-12-16', team: 'principal' });
  await updateRoutine(app, { routineId: routine._id, changes: { time: '16:00' } }, { now: NOW });

  expect(await HabitCheckin.countDocuments()).toBe(1);
  await deleteRoutine(app, { routineId: routine._id });
  expect(await Event.countDocuments()).toBe(0);
});

test('regra inválida é recusada', async () => {
  const routine = await psi();
  await expect(updateRoutine(app, { routineId: routine._id, changes: { time: '25:00' } }, { now: NOW })).rejects.toMatchObject({ status: 400 });
});

test('rota PUT devolve a rotina mudada', async () => {
  const routine = await psi();
  const res = await request(server)
    .put(`/api/routines/${routine._id}`)
    .set({ Authorization: `Bearer ${tokenFor(me)}` })
    .send({ name: 'Terapia' });
  expect(res.status).toBe(200);
  expect(res.body.name).toBe('Terapia');
});
