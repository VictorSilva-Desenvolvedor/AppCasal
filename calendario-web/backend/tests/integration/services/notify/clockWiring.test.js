// O catálogo ligado ao relógio de verdade (catalogo-completo, UC20): os
// despertadores de `defaultJobs`, rodados como o relógio roda, com a hora do
// processo (Date) posta no dia do teste.
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const { tokenFor } = require('../../../helpers/authToken');
const { waitForPartnerFact } = require('../../../helpers/waitFor');
const User = require('../../../../src/models/User');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const NotificationJob = require('../../../../src/models/NotificationJob');
const NotifyDayPlan = require('../../../../src/models/NotifyDayPlan');
const notify = require('../../../../src/services/notify/deliver');
const { defaultJobs, createClock } = require('../../../../src/services/clock');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-17'; // quinta
const sp = (hhmm) => zonedDateTime(DAY, hhmm);

let me;
let partner;
let deliverSpy;
let logger;
let clock;

// Só o Date: os relógios internos do driver do banco precisam continuar.
function setNow(date) {
  jest.useFakeTimers({
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'queueMicrotask', 'nextTick', 'hrtime', 'performance'],
  }).setSystemTime(date);
}
const run = (name) => clock.tick(clock.jobs.find((j) => j.name === name));

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  setNow(sp('00:05'));
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
  logger = { error: jest.fn(), warn: jest.fn() };
  clock = createClock({ jobs: defaultJobs(), schedule: () => ({ stop() {} }), logger });
});
afterEach(async () => {
  jest.useRealTimers();
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const sent = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([to, n]) => ({ to: String(to), ...n }));

test('UC20: às 9h, com uma conta vencendo hoje, uma rodada gera um aviso só por pessoa', async () => {
  await FinanceEntry.create({ type: 'despesa', description: 'Internet', amount: 99, date: new Date(`${DAY}T00:00:00.000Z`), paidBy: me._id, creator: me._id, team: 'principal' });
  setNow(sp('00:10'));
  await run('planejar-o-dia');
  setNow(sp('09:00'));
  await run('fila-de-avisos');
  await run('fila-de-avisos');

  const bills = sent('D.conta-hoje');
  expect(bills.map((b) => b.to).sort()).toEqual([String(me._id), String(partner._id)].sort());
  expect(bills[0]).toMatchObject({ title: 'Vence hoje: Internet' });
  expect(deliverSpy).toHaveBeenCalledTimes(2);
  expect(logger.error).not.toHaveBeenCalled();
});

describe('o que o parceiro fez chega pelo relógio (ponto crítico: o aviso ao par não pode sumir)', () => {
  test('dia cheio: a receita lançada pela Maria sai agrupada para o Victor 30 minutos depois', async () => {
    setNow(sp('10:00'));
    await request(app).post('/api/finance-entries').set({ Authorization: `Bearer ${tokenFor(partner)}` })
      .send({ type: 'receita', description: 'Salário', amount: 3000, date: `${DAY}T12:00:00.000Z` }).expect(201);
    const { job } = await waitForPartnerFact({ recipient: me._id, kind: 'income' });
    expect(job.type).toBe('E.parceiro-fez');
    expect(job.sendAt.toISOString()).toBe(new Date(sp('10:00').getTime() + 30 * 60 * 1000).toISOString());

    setNow(sp('10:29'));
    await run('fila-de-avisos');
    expect(sent('E.parceiro-fez')).toHaveLength(0);

    setNow(sp('10:30'));
    await run('fila-de-avisos');
    const [notice] = sent('E.parceiro-fez');
    expect(notice).toMatchObject({ to: String(me._id), soundGroup: 'casal' });
    expect(notice.title).toContain('Maria');
    expect(sent('E.parceiro-fez').filter((n) => n.to === String(partner._id))).toHaveLength(0);
    expect(logger.error).not.toHaveBeenCalled();
  });

  test('dia parado (conta das 6h45): sai um por ação, 2 minutos depois', async () => {
    setNow(sp('06:45'));
    await run('contar-o-dia');
    expect((await NotifyDayPlan.findOne({ user: me._id, day: DAY })).ungroup).toBe(true);

    setNow(sp('10:00'));
    await request(app).post('/api/finance-entries').set({ Authorization: `Bearer ${tokenFor(partner)}` })
      .send({ type: 'receita', description: 'Salário', amount: 3000, date: `${DAY}T12:00:00.000Z` }).expect(201);
    await waitForPartnerFact({ recipient: me._id, kind: 'income' });

    setNow(sp('10:02'));
    await run('fila-de-avisos');
    const [notice] = sent('E.parceiro-fez');
    expect(notice).toMatchObject({ to: String(me._id) });
    expect(notice.title).toContain('Maria');
    expect(logger.error).not.toHaveBeenCalled();
  });
});

test('o placar de ontem é gravado pela virada do relógio', async () => {
  const TaskItem = require('../../../../src/models/TaskItem');
  const DailyScore = require('../../../../src/models/DailyScore');
  await TaskItem.create({ title: 'Lavar louça', kind: 'diaria', belongsTo: me._id, createdBy: me._id, team: 'principal', completed: true, completedAt: sp('00:01'), lastResetKey: '2026-12-16' });
  setNow(sp('00:05'));
  await run('virada-das-tarefas');
  expect(await DailyScore.findOne({ user: me._id, day: '2026-12-16' })).toMatchObject({ tasksDone: 1, tasksTotal: 1 });
});

test('domingo 19h: o resumo da semana vai para a conversa pelo relógio', async () => {
  const BotMessage = require('../../../../src/models/BotMessage');
  const DailyScore = require('../../../../src/models/DailyScore');
  await DailyScore.create({ team: 'principal', user: me._id, day: '2026-12-14', tasksDone: 3, tasksTotal: 4, habitsDone: 1, habitsTotal: 2 });
  setNow(zonedDateTime('2026-12-20', '19:00'));
  await run('resumo-da-semana');
  const [message] = await BotMessage.find({ team: 'principal', role: 'bot' });
  expect(message.text).toContain('Victor: 1 de 2 hábitos, 3 tarefas');
});
