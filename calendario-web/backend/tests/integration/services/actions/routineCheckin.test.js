// A tarefa da rotina lê a marcação do hábito, e alternar a tarefa marca ou
// desmarca o hábito (habito-tarefa, UC7).
const request = require('supertest');
const appServer = require('../../../../src/app');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const db = require('../../../helpers/db');
const { tokenFor } = require('../../../helpers/authToken');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createRoutine } = require('../../../../src/services/actions/routine');
const { checkinHabit } = require('../../../../src/services/actions/checkinHabit');
const { completeTask } = require('../../../../src/services/actions/completeTask');
const { resetTaskItems } = require('../../../../src/services/taskItemResetService');
const { todayKeyInTimezone, dayOfWeekFromKey } = require('../../../../src/utils/dayKey');

let me;
let partner;
let actor;
let auth;
let today;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  actor = makeActor({ userId: me._id, team: 'principal' });
  auth = { Authorization: `Bearer ${tokenFor(me)}` };
  today = todayKeyInTimezone();
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// Rotina de um dia só, que vale hoje.
async function todaysRoutine(days) {
  const { routine } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: days || [dayOfWeekFromKey(today)], time: '15:00' });
  return routine;
}

async function listedTask(routine) {
  const res = await request(appServer).get('/api/task-items').set(auth);
  return res.body.find((t) => t._id === String(routine.task));
}

test('sem marcação, a tarefa aparece pendente, com 0 de 1', async () => {
  const routine = await todaysRoutine();
  const task = await listedTask(routine);
  expect(task.completed).toBe(false);
  expect(task.routineWeek).toMatchObject({ done: 0, expected: 1, skipped: false, doneToday: false });
});

test('marcar o hábito faz a tarefa aparecer feita', async () => {
  const routine = await todaysRoutine();
  await checkinHabit(actor, { habit: String(routine.habit), day: today });

  const task = await listedTask(routine);
  expect(task.completed).toBe(true);
  expect(task.routineWeek).toMatchObject({ done: 1, expected: 1, doneToday: true });
});

test('rotina de dois dias com uma marcação fica pendente, 1 de 2', async () => {
  const dow = dayOfWeekFromKey(today);
  const routine = await todaysRoutine([dow, (dow + 3) % 7]);
  await checkinHabit(actor, { habit: String(routine.habit), day: today });

  const task = await listedTask(routine);
  expect(task.completed).toBe(false);
  expect(task.routineWeek).toMatchObject({ done: 1, expected: 2 });
});

test('alternar a tarefa pela rota cria a marcação de hoje e alternar de novo tira', async () => {
  const routine = await todaysRoutine();

  const on = await request(appServer).patch(`/api/task-items/${routine.task}/toggle`).set(auth);
  expect(on.status).toBe(200);
  expect(on.body.completed).toBe(true);
  expect(await HabitCheckin.countDocuments({ habit: routine.habit, day: today, user: me._id })).toBe(1);
  expect((await TaskItem.findById(routine.task)).completed).toBe(false); // o "feita" não é gravado na tarefa

  const off = await request(appServer).patch(`/api/task-items/${routine.task}/toggle`).set(auth);
  expect(off.body.completed).toBe(false);
  expect(await HabitCheckin.countDocuments({ habit: routine.habit })).toBe(0);
});

test('concluir a tarefa da rotina já marcada não marca duas vezes', async () => {
  const routine = await todaysRoutine();
  await checkinHabit(actor, { habit: String(routine.habit), day: today });

  const { changed, task } = await completeTask(actor, { taskId: routine.task, completed: true });

  expect(changed).toBe(false);
  expect(task.completed).toBe(true);
  expect(await HabitCheckin.countDocuments({ habit: routine.habit })).toBe(1);
});

test('o par não marca a rotina do outro pela tarefa', async () => {
  const routine = await todaysRoutine();
  const partnerActor = makeActor({ userId: partner._id, team: 'principal' });

  await expect(completeTask(partnerActor, { taskId: routine.task, completed: true })).rejects.toMatchObject({ status: 403 });
});

test('a virada da semana não muda o estado lido', async () => {
  const routine = await todaysRoutine();
  await checkinHabit(actor, { habit: String(routine.habit), day: today });
  await TaskItem.updateOne({ _id: routine.task }, { lastResetKey: '2000-01-03' });

  await resetTaskItems();

  expect((await listedTask(routine)).completed).toBe(true);
});
