// Pular uma semana da rotina (habito-tarefa, UC17).
const request = require('supertest');
const server = require('../../../../src/app');
const User = require('../../../../src/models/User');
const Routine = require('../../../../src/models/Routine');
const Event = require('../../../../src/models/Event');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const NotificationJob = require('../../../../src/models/NotificationJob');
const db = require('../../../helpers/db');
const { tokenFor } = require('../../../helpers/authToken');
const queue = require('../../../../src/services/notify/queue');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createRoutine, skipRoutineWeek, unskipRoutineWeek } = require('../../../../src/services/actions/routine');
const { undoAction } = require('../../../../src/services/actions/undoAction');
const { occursOn } = require('../../../../src/utils/recurrence');
const { zonedDateTime, todayKeyInTimezone, mondayStartKey, addDaysToKey } = require('../../../../src/utils/dayKey');

let me;
let app;
let bot;

const MONDAY = '2026-12-14';
const NOW = zonedDateTime(MONDAY, '09:00');

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', includeInHabits: true });
  app = makeActor({ userId: me._id, team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function psi() {
  const { routine } = await createRoutine(app, { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' }, { now: zonedDateTime('2026-11-30', '09:00') });
  await HabitCheckin.create({ habit: routine.habit, user: me._id, day: '2026-12-02', team: 'principal' });
  await HabitCheckin.create({ habit: routine.habit, user: me._id, day: '2026-12-09', team: 'principal' });
  return routine;
}

test('grava a semana, a quarta sai da repetição e a sequência não muda', async () => {
  const routine = await psi();

  const { routine: saved } = await skipRoutineWeek(app, { routineId: routine._id }, { now: NOW });

  expect(saved.skippedWeeks).toEqual([MONDAY]);
  const event = await Event.findById(routine.event);
  expect(event.skippedDates).toEqual(['2026-12-16']);
  expect(occursOn(event, '2026-12-16')).toBe(false);
  expect(occursOn(event, '2026-12-23')).toBe(true);
  expect((await Habit.findById(routine.habit)).currentStreak).toBe(2);
});

test('o aviso pendente da semana pulada é cancelado', async () => {
  // Criar a rotina já agenda o aviso do dia real quando hoje é quarta; o teste olha só o dia 16.
  const routine = await psi();
  await queue.planDay({ user: me, dayKey: '2026-12-16', now: zonedDateTime('2026-12-16', '00:10') });
  expect(await NotificationJob.countDocuments({ type: 'A.rotina-1h', status: 'pending', day: '2026-12-16' })).toBe(1);

  await skipRoutineWeek(app, { routineId: routine._id, day: '2026-12-16' }, { now: NOW });

  expect(await NotificationJob.countDocuments({ type: 'A.rotina-1h', status: 'pending', day: '2026-12-16' })).toBe(0);
});

test('uma semana já passada é recusada', async () => {
  const routine = await psi();
  await expect(skipRoutineWeek(app, { routineId: routine._id, day: '2026-12-09' }, { now: NOW })).rejects.toMatchObject({
    status: 400,
    message: 'Só dá para pular esta semana ou uma das próximas',
  });
});

test('desfazer o pulo pela ação devolve tudo', async () => {
  const routine = await psi();
  await skipRoutineWeek(app, { routineId: routine._id }, { now: NOW });

  await unskipRoutineWeek(app, { routineId: routine._id, week: MONDAY }, { now: NOW });

  expect((await Routine.findById(routine._id)).skippedWeeks).toEqual([]);
  expect((await Event.findById(routine.event)).skippedDates).toEqual([]);
});

test('pelo robô, o desfazer da mensagem tira o pulo', async () => {
  const routine = await psi();
  const { botAction } = await skipRoutineWeek(bot, { routineId: routine._id }, { now: NOW });

  const out = await undoAction(botAction._id, { actor: app, now: NOW });

  expect(out).toEqual({ status: 'undone', changes: ['a rotina Psicólogo volta a valer na semana de 14/12'] });
  expect((await Routine.findById(routine._id)).skippedWeeks).toEqual([]);
  expect((await Event.findById(routine.event)).skippedDates).toEqual([]);
});

test('rotas de pular e desfazer o pulo', async () => {
  const monday = mondayStartKey(todayKeyInTimezone());
  const { routine } = await createRoutine(app, { name: 'Pilates', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], time: '07:00' }, { now: zonedDateTime(addDaysToKey(monday, -7), '09:00') });
  const auth = { Authorization: `Bearer ${tokenFor(me)}` };

  const skip = await request(server).post(`/api/routines/${routine._id}/skip`).set(auth).send({});
  const back = await request(server).post(`/api/routines/${routine._id}/unskip`).set(auth).send({ week: monday });

  expect(skip.status).toBe(200);
  expect(skip.body.skippedWeeks).toEqual([monday]);
  expect(back.status).toBe(200);
  expect(back.body.skippedWeeks).toEqual([]);
});
