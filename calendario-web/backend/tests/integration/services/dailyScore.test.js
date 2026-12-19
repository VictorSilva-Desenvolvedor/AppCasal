// Placar diário (catalogo-completo, UC17): gravado antes de a virada zerar as
// tarefas diárias, com feitas e totais por pessoa.
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const TaskItem = require('../../../src/models/TaskItem');
const DailyScore = require('../../../src/models/DailyScore');
const { resetTaskItems } = require('../../../src/services/taskItemResetService');
const { scoreFor } = require('../../../src/services/dailyScore');

beforeAll(db.connect);
afterAll(db.closeDatabase);
afterEach(async () => {
  jest.useRealTimers();
  await db.clearDatabase();
});

function mockDate(iso) {
  jest.useFakeTimers({
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'queueMicrotask', 'nextTick', 'hrtime', 'performance'],
  }).setSystemTime(new Date(iso));
}

const YESTERDAY = '2026-12-16';

async function seed() {
  const me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  const partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  const task = (title, belongsTo, completed, extra = {}) =>
    TaskItem.create({ title, kind: 'diaria', period: 'manha', belongsTo, createdBy: belongsTo, team: 'principal', completed, completedAt: completed ? new Date() : null, lastResetKey: YESTERDAY, ...extra });
  await task('Lavar louça', me._id, true);
  await task('Regar plantas', me._id, false);
  await task('Arrumar cama', me._id, true);
  await task('Mercado', partner._id, true);
  // Tarefa semanal não entra no placar do dia.
  await task('Trocar lençol', me._id, true, { kind: 'semanal' });
  const leitura = await Habit.create({ name: 'Leitura', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal' });
  await Habit.create({ name: 'Academia', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal' });
  await HabitCheckin.create({ habit: leitura._id, user: me._id, day: YESTERDAY, team: 'principal' });
  return { me, partner };
}

test('a virada grava o placar de ontem antes de zerar as diárias', async () => {
  const { me, partner } = await seed();
  mockDate('2026-12-17T03:05:00.000Z'); // 00:05 em São Paulo

  await resetTaskItems();

  const mine = await DailyScore.findOne({ user: me._id, day: YESTERDAY }).lean();
  expect(mine).toMatchObject({ team: 'principal', tasksDone: 2, tasksTotal: 3, habitsDone: 1, habitsTotal: 2 });
  const hers = await DailyScore.findOne({ user: partner._id, day: YESTERDAY }).lean();
  expect(hers).toMatchObject({ tasksDone: 1, tasksTotal: 1 });
  // E as diárias foram zeradas depois.
  expect(await TaskItem.countDocuments({ kind: 'diaria', completed: true })).toBe(0);
});

test('rodar a virada de novo no mesmo dia não troca o placar por zeros', async () => {
  const { me } = await seed();
  mockDate('2026-12-17T03:05:00.000Z');
  await resetTaskItems();
  await resetTaskItems();
  const scores = await DailyScore.find({ user: me._id });
  expect(scores).toHaveLength(1);
  expect(scores[0].tasksDone).toBe(2);
});

test('scoreFor conta o dia de agora, sem gravar', async () => {
  const { me } = await seed();
  const score = await scoreFor(me, YESTERDAY);
  expect(score).toMatchObject({ tasksDone: 2, tasksTotal: 3, habitsDone: 1, habitsTotal: 2 });
  expect(score.openHabits).toEqual(['Academia']);
  expect(await DailyScore.countDocuments()).toBe(0);
});
