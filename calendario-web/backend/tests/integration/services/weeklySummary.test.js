const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const FinanceEntry = require('../../../src/models/FinanceEntry');
const EmotionEntry = require('../../../src/models/EmotionEntry');
const TaskItem = require('../../../src/models/TaskItem');
const db = require('../../helpers/db');
const { summarizeHabits, summarizeFinance, summarizeEmotions, summarizeTasks } = require('../../../src/services/weeklySummary');

// enxugar-modulos (UC1): a tela Resumo e a rota /api/weekly-summary saíram; as
// contas da semana continuam (aviso H.semanal), sem a parte de Doces.
async function weekOf(team) {
  const [habits, finance, emotions, tasks] = await Promise.all([
    summarizeHabits(team, '2026-07-19', '2026-07-25'),
    summarizeFinance(team),
    summarizeEmotions(team, '2026-07-19', '2026-07-25'),
    summarizeTasks(team, '2026-07-19', '2026-07-25'),
  ]);
  return { habits, finance, emotions, tasks };
}

// Fake apenas o Date — ver o mesmo raciocinio em taskItemResetService.test.js:
// faker setTimeout/setInterval junto travaria os timers internos do driver
// do MongoDB.
function mockDate(iso) {
  jest.useFakeTimers({
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'clearImmediate',
      'queueMicrotask',
      'nextTick',
      'hrtime',
      'performance',
    ],
  }).setSystemTime(new Date(iso));
}

beforeAll(async () => {
  await db.connect();
});

afterEach(async () => {
  await db.clearDatabase();
  jest.useRealTimers();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function seedTeamData(team, { habitCheckinDays, financeAmounts, emotionIntensity, taskCompletedAt }) {
  const me = await User.create({ name: `Vitor-${team}`, password: 'senha123', team });
  const partner = await User.create({ name: `Maria-${team}`, password: 'senha123', team });

  const habit = await Habit.create({
    name: 'Beber água',
    type: 'individual',
    owner: me._id,
    createdBy: me._id,
    team,
  });
  for (const day of habitCheckinDays) {
    await HabitCheckin.create({ habit: habit._id, user: me._id, day, team });
  }

  await FinanceEntry.create({
    type: 'receita',
    description: 'Salário',
    amount: financeAmounts.receita,
    date: new Date('2026-07-10T12:00:00.000Z'),
    paidBy: me._id,
    creator: me._id,
    team,
  });
  await FinanceEntry.create({
    type: 'despesa',
    description: 'Mercado',
    amount: financeAmounts.despesa,
    date: new Date('2026-07-12T12:00:00.000Z'),
    paidBy: me._id,
    creator: me._id,
    team,
  });

  await EmotionEntry.create({
    day: '2026-07-20',
    period: 'noite',
    emotion: 'feliz',
    intensity: emotionIntensity,
    user: me._id,
    team,
  });

  await TaskItem.create({
    title: 'Lavar louça',
    kind: 'unica',
    belongsTo: me._id,
    createdBy: me._id,
    completed: true,
    completedAt: taskCompletedAt,
    team,
  });

  return { me, partner };
}

describe('contas da semana', () => {
  test('agrega a semana, isolada por equipe, sem a parte de Doces', async () => {
    mockDate('2026-07-25T15:00:00.000Z'); // sabado, dentro da semana 19-25/07

    await seedTeamData('principal', {
      habitCheckinDays: ['2026-07-19', '2026-07-20'],
      financeAmounts: { receita: 1000, despesa: 400 },
      emotionIntensity: 4,
      taskCompletedAt: new Date('2026-07-21T12:00:00.000Z'),
    });

    // Dados de outra equipe — não podem vazar para a resposta da equipe 'principal'.
    await seedTeamData('outro', {
      habitCheckinDays: ['2026-07-19', '2026-07-20', '2026-07-21'],
      financeAmounts: { receita: 9999, despesa: 9999 },
      emotionIntensity: 1,
      taskCompletedAt: new Date('2026-07-21T12:00:00.000Z'),
    });

    const body = await weekOf('principal');

    expect(body.habits.totalActive).toBe(1);
    expect(body.habits.items[0].completedDaysThisWeek).toBe(2);

    expect(body.finance.status).toBe('aberto');
    expect(body.finance.totalReceitas).toBe(1000);
    expect(body.finance.totalDespesas).toBe(400);
    expect(body.finance.saldo).toBe(600);

    expect(body.emotions.count).toBe(1);
    expect(body.emotions.averageIntensity).toBe(4);

    expect(body.tasks.completedThisWeek).toBe(1);
  });

});

// habito-tarefa (UC21): a ida da rotina aparece nos hábitos e não nas tarefas.
describe('rotina no resumo da semana', () => {
  const { makeActor } = require('../../../src/services/actions/actor');
  const { createRoutine } = require('../../../src/services/actions/routine');

  test('conta a rotina uma vez, pelo hábito', async () => {
    mockDate('2026-12-18T15:00:00.000Z'); // sexta
    const me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', includeInHabits: true });
    const actor = makeActor({ userId: me._id, team: 'principal' });
    const { routine } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' }, { now: new Date('2026-12-14T15:00:00Z') });
    await HabitCheckin.create({ habit: routine.habit, user: me._id, day: '2026-12-16', team: 'principal' });

    const habits = await summarizeHabits('principal', '2026-12-13', '2026-12-19');
    const tasks = await summarizeTasks('principal', '2026-12-13', '2026-12-19');

    const psi = habits.items.filter((h) => h.name === 'Psicólogo');
    expect(psi).toHaveLength(1);
    expect(psi[0].completedDaysThisWeek).toBe(1);
    expect(tasks).toEqual({ completedThisWeek: 0, totalActive: 0 });
  });
});
