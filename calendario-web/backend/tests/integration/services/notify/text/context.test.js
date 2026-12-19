// Contexto do dia por pessoa (texto-por-ia, UC5): só dados do espaço do
// casal; sem valor em dinheiro, sem nota e sem motivo de humor.
const db = require('../../../../helpers/db');
const User = require('../../../../../src/models/User');
const Habit = require('../../../../../src/models/Habit');
const HabitCheckin = require('../../../../../src/models/HabitCheckin');
const TaskItem = require('../../../../../src/models/TaskItem');
const EmotionEntry = require('../../../../../src/models/EmotionEntry');
const FinanceEntry = require('../../../../../src/models/FinanceEntry');
const NotificationJob = require('../../../../../src/models/NotificationJob');
const { buildDayContext } = require('../../../../../src/services/notify/text/context');
const { zonedDateTime } = require('../../../../../src/utils/dayKey');

const DAY = '2026-12-18'; // sexta
const NOW = zonedDateTime(DAY, '15:00');

let me;
let partner;

beforeAll(db.connect);
afterAll(db.closeDatabase);
afterEach(db.clearDatabase);

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
});

async function seed() {
  const other = await User.create({ name: 'Estranho', password: 'senha123', team: 'outro' });
  await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });
  const leitura = await Habit.create({ name: 'Leitura', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal' });
  await Habit.create({ name: 'Segredo', type: 'individual', owner: other._id, createdBy: other._id, team: 'outro' });
  await HabitCheckin.create({ habit: leitura._id, user: me._id, day: DAY, team: 'principal' });
  await TaskItem.create([
    { title: 'Arrumar a cama', kind: 'diaria', period: 'manha', belongsTo: me._id, createdBy: me._id, completed: true, team: 'principal' },
    { title: 'Lavar louça', kind: 'diaria', period: 'noite', belongsTo: me._id, createdBy: me._id, team: 'principal' },
    { title: 'Regar plantas', kind: 'diaria', period: 'manha', belongsTo: partner._id, createdBy: partner._id, completed: true, team: 'principal' },
  ]);
  await EmotionEntry.create({ user: partner._id, day: DAY, period: 'tarde', emotion: 'cansado', intensity: 4, note: 'brigou com o chefe', reasons: ['trabalho'], team: 'principal' });
  await FinanceEntry.create({ team: 'principal', description: 'Mercado', amount: 1234.56, type: 'expense', date: NOW }).catch(() => {});
  await NotificationJob.create({
    team: 'principal', user: me._id, type: 'B.na-hora', key: 'k1', sendAt: NOW, expiresAt: NOW, priority: 50,
    status: 'sent', sentAt: new Date(NOW.getTime() - 60000), body: 'A Maria já foi. Falta você.', bodySource: 'ai',
  });
}

test('traz a pessoa, o par, o momento, o dia, o humor e as últimas linhas', async () => {
  await seed();
  const ctx = await buildDayContext({ user: me, now: NOW });
  expect(ctx.forAi).toEqual({
    person: 'Victor',
    partner: 'Maria',
    moment: { weekday: 'sexta', part: 'tarde' },
    today: { tasksDone: 1, tasksTotal: 2, habitsDone: ['Leitura'], habitsPending: ['Academia'] },
    partnerToday: { tasksDone: 1, habitsDone: 0 },
    mood: { mine: null, partner: 'cansado' },
    recentLines: ['A Maria já foi. Falta você.'],
  });
  expect(ctx.recent).toEqual(['A Maria já foi. Falta você.']);
  expect(ctx.people).toEqual(['Victor', 'Maria']);
});

test('nomes conhecidos são só do casal; nada de dinheiro, nota ou motivo no que vai para a IA', async () => {
  await seed();
  const ctx = await buildDayContext({ user: me, now: NOW });
  expect(ctx.knownNames).toEqual(expect.arrayContaining(['Victor', 'Maria', 'Academia', 'Leitura', 'Lavar louça']));
  expect(ctx.knownNames).not.toContain('Segredo');
  expect(ctx.knownNames).not.toContain('Estranho');
  const sent = JSON.stringify(ctx.forAi);
  for (const secret of ['Segredo', 'Estranho', 'brigou', 'trabalho', '1234', 'Mercado', 'R$']) expect(sent).not.toContain(secret);
});
