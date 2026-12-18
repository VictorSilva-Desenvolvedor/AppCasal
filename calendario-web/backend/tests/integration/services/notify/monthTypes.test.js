// Mês do Financeiro e pulso (catalogo-completo, UC8).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceMonth = require('../../../../src/models/FinanceMonth');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

let me;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const at = (day, hhmm) => zonedDateTime(day, hhmm);
const entry = (extra) =>
  FinanceEntry.create({ type: 'despesa', description: 'Internet', amount: 99, date: new Date('2026-12-05T00:00:00.000Z'), paidBy: me._id, creator: me._id, team: 'principal', ...extra });
const planAndSend = async (day, hhmm) => {
  await queue.planDay({ user: me, dayKey: day, now: at(day, '00:10') });
  await queue.runTick({ now: at(day, hhmm) });
  return deliverSpy.mock.calls.map(([, n]) => n).filter((n) => n.type.startsWith('D.'));
};

describe('D.mes-aberto (UC8)', () => {
  test('mês anterior aberto avisa nos dias 3 e 10; fechado, some', async () => {
    await FinanceMonth.create({ month: 11, year: 2026, team: 'principal' });
    await entry({ date: new Date('2026-11-20T00:00:00.000Z') });
    expect(await planAndSend('2026-12-02', '19:00')).toHaveLength(0);
    const [sent] = await planAndSend('2026-12-03', '19:00');
    expect(sent).toMatchObject({ type: 'D.mes-aberto', title: 'Novembro ainda está aberto', body: '1 conta sem pagar.' });

    await queue.planDay({ user: me, dayKey: '2026-12-10', now: at('2026-12-10', '00:10') });
    await FinanceMonth.updateOne({ month: 11, year: 2026 }, { status: 'fechado' });
    deliverSpy.mockClear();
    await queue.runTick({ now: at('2026-12-10', '19:00') });
    expect(deliverSpy).not.toHaveBeenCalled();
  });
});

describe('D.contas-mes e D.contas-semana (UC8)', () => {
  test('dia 1: as fixas do mês com o total e a primeira', async () => {
    await entry({ nature: 'fixa', date: new Date('2026-12-05T00:00:00.000Z') });
    await entry({ nature: 'fixa', description: 'Aluguel', amount: 1500, date: new Date('2026-12-10T00:00:00.000Z') });
    const [sent] = await planAndSend('2026-12-01', '09:15');
    expect(sent).toMatchObject({ title: 'Dezembro abriu com 2 contas fixas', body: 'R$ 1.599,00; a primeira vence dia 5.' });
  });

  test('segunda: as contas dos próximos 7 dias', async () => {
    await entry({ date: new Date('2026-12-16T00:00:00.000Z') });
    await entry({ description: 'Luz', amount: 120, date: new Date('2026-12-20T00:00:00.000Z') });
    await entry({ description: 'Longe', date: new Date('2026-12-28T00:00:00.000Z') });
    const [sent] = await planAndSend('2026-12-14', '09:00');
    expect(sent).toMatchObject({ type: 'D.contas-semana', title: 'Esta semana: 2 contas', body: 'R$ 219,00; a primeira vence quarta.' });
  });
});

describe('D.pulso (UC8)', () => {
  const income = () => entry({ type: 'receita', description: 'Salário', amount: 1000, date: new Date('2026-12-02T00:00:00.000Z') });

  test('com lançamento novo ontem, sai às 13h30 com o gasto e a porcentagem', async () => {
    await income();
    const e = await entry({ amount: 250 });
    await FinanceEntry.collection.updateOne({ _id: e._id }, { $set: { createdAt: at('2026-12-16', '15:00') } });
    await FinanceEntry.collection.updateMany({ _id: { $ne: e._id } }, { $set: { createdAt: at('2026-12-01', '15:00') } });
    const [sent] = await planAndSend('2026-12-17', '13:30');
    expect(sent).toMatchObject({ type: 'D.pulso', title: 'Dezembro: R$ 250,00 gastos', body: '25% do que entrou; ontem, 1 lançamento.' });
  });

  test('sem lançamento ontem e fora da segunda, não sai; quem esconde valores recebe só a porcentagem', async () => {
    await income();
    await entry({ amount: 250 });
    await FinanceEntry.collection.updateMany({}, { $set: { createdAt: at('2026-12-01', '15:00') } });
    expect(await planAndSend('2026-12-17', '13:30')).toHaveLength(0);

    await Settings.create({ user: me._id, hideFinanceValues: true });
    const [sent] = await planAndSend('2026-12-14', '13:30');
    expect(sent).toMatchObject({ title: 'Dezembro: 25% do que entrou', body: 'Nenhum lançamento ontem.' });
  });
});
