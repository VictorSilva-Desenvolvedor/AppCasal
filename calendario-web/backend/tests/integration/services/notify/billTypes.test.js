// Contas (catalogo-completo, UC5): véspera, hoje e atrasada, lendo parcela de
// veículo e despesa do Financeiro; agrupamento; pagar, apagar ou mudar a data.
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const { tokenFor } = require('../../../helpers/authToken');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const Vehicle = require('../../../../src/models/Vehicle');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

let me;
let partner;
let vehicle;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  vehicle = await Vehicle.create({ name: 'Twister', creator: me._id, team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const at = (day, hhmm) => zonedDateTime(day, hhmm);
const due = (day) => new Date(`${day}T00:00:00.000Z`);
const parcela = (day, extra = {}) =>
  VehiclePayment.create({ vehicle: vehicle._id, description: 'Parcela da moto', amount: 450, dueDate: due(day), creator: me._id, team: 'principal', ...extra });
const despesa = (day, extra = {}) =>
  FinanceEntry.create({ type: 'despesa', description: 'Internet', amount: 99, date: due(day), paidBy: me._id, creator: me._id, team: 'principal', ...extra });
const planBoth = async (dayKey) => {
  const now = at(dayKey, '00:10');
  await queue.planDay({ user: me, dayKey, now });
  await queue.planDay({ user: partner, dayKey, now });
};
const sentD = () => deliverSpy.mock.calls.filter(([, n]) => n.type.startsWith('D.'));
// Uma rodada por pessoa não passa de um aviso: roda algumas vezes, 5 minutos depois.
async function tickFrom(day, hhmm, times = 1) {
  const start = at(day, hhmm).getTime();
  for (let i = 0; i < times; i++) await queue.runTick({ now: new Date(start + i * 6 * 60 * 1000) });
}

describe('D.conta-* (UC5)', () => {
  test('uma parcela: véspera às 18h para os dois, com o valor', async () => {
    await parcela('2026-12-20');
    await planBoth('2026-12-19');
    await tickFrom('2026-12-19', '18:00');
    const calls = sentD();
    expect(calls.map(([to]) => String(to)).sort()).toEqual([String(me._id), String(partner._id)].sort());
    expect(calls[0][1]).toMatchObject({ type: 'D.conta-vespera', title: 'Amanhã vence: Parcela da moto', body: 'R$ 450,00.', soundGroup: 'atencao' });
  });

  test('parcela e despesa no mesmo dia: na véspera viram um aviso só', async () => {
    await parcela('2026-12-20');
    await despesa('2026-12-20');
    await planBoth('2026-12-19');
    await tickFrom('2026-12-19', '18:00', 2);
    const mine = sentD().filter(([to]) => String(to) === String(me._id));
    expect(mine).toHaveLength(1);
    expect(mine[0][1]).toMatchObject({ title: 'Amanhã vencem 2 contas', body: 'Internet e Parcela da moto; R$ 549,00.' });
  });

  test('vence hoje às 9h; atrasada no dia seguinte e no quinto dia às 10h', async () => {
    await despesa('2026-12-20');
    await planBoth('2026-12-20');
    await tickFrom('2026-12-20', '09:00');
    expect(sentD()[0][1]).toMatchObject({ type: 'D.conta-hoje', title: 'Vence hoje: Internet', body: 'R$ 99,00.' });

    deliverSpy.mockClear();
    await planBoth('2026-12-21');
    await tickFrom('2026-12-21', '10:00');
    expect(sentD()[0][1]).toMatchObject({ type: 'D.conta-atrasada', title: 'Venceu ontem: Internet', body: 'R$ 99,00 ainda em aberto.' });

    deliverSpy.mockClear();
    await planBoth('2026-12-25');
    await tickFrom('2026-12-25', '10:00');
    expect(sentD()[0][1]).toMatchObject({ title: 'Venceu há 5 dias: Internet' });
  });

  test('despesa parcialmente paga avisa o que falta; desejo não é conta', async () => {
    await despesa('2026-12-20', { amount: 200, paidAmount: 50 });
    await despesa('2026-12-20', { description: 'Tênis', wishType: 'desejo' });
    await planBoth('2026-12-20');
    await tickFrom('2026-12-20', '09:00');
    expect(sentD()[0][1]).toMatchObject({ title: 'Vence hoje: Internet', body: 'R$ 150,00.' });
  });

  test('quem esconde valores recebe sem o valor', async () => {
    await Settings.create({ user: me._id, hideFinanceValues: true });
    await parcela('2026-12-20');
    await planBoth('2026-12-20');
    await tickFrom('2026-12-20', '09:00');
    const mine = sentD().find(([to]) => String(to) === String(me._id));
    expect(mine[1].body).toBe('Valor escondido.');
  });

  test('três contas hoje viram um aviso só', async () => {
    await parcela('2026-12-20');
    await despesa('2026-12-20');
    await despesa('2026-12-20', { description: 'Luz', amount: 120 });
    await planBoth('2026-12-20');
    await tickFrom('2026-12-20', '09:00', 3);
    const mine = sentD().filter(([to]) => String(to) === String(me._id));
    expect(mine).toHaveLength(1);
    expect(mine[0][1].title).toBe('Vencem hoje 3 contas');
  });
});

describe('pagar, apagar ou mudar a data (UC5, missão 6)', () => {
  test('pagar a parcela pela rota cancela o aviso dos dois', async () => {
    const p = await parcela('2026-12-20');
    await planBoth('2026-12-20');
    await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set('Authorization', `Bearer ${tokenFor(partner)}`).expect(200);
    await tickFrom('2026-12-20', '09:00', 2);
    expect(sentD()).toHaveLength(0);
  });

  test('marcar a despesa como paga pela rota cancela', async () => {
    const e = await despesa('2026-12-20');
    await planBoth('2026-12-20');
    await request(app).put(`/api/finance-entries/${e._id}/pagar`).set('Authorization', `Bearer ${tokenFor(me)}`).send({ paid: true }).expect(200);
    await tickFrom('2026-12-20', '09:00', 2);
    expect(sentD()).toHaveLength(0);
  });

  test('apagar a parcela cancela', async () => {
    const p = await parcela('2026-12-20');
    await planBoth('2026-12-20');
    await request(app).delete(`/api/vehicle-payments/${p._id}`).set('Authorization', `Bearer ${tokenFor(me)}`).expect(204);
    await tickFrom('2026-12-20', '09:00', 2);
    expect(sentD()).toHaveLength(0);
  });

  test('mudar a data cancela o aviso velho; a nova data é replanejada', async () => {
    const p = await parcela('2026-12-21');
    await planBoth('2026-12-20');
    const [old] = await NotificationJob.find({ type: 'D.conta-vespera', user: me._id });
    expect(old).toBeTruthy();
    await request(app)
      .put(`/api/vehicle-payments/${p._id}`)
      .set('Authorization', `Bearer ${tokenFor(me)}`)
      .send({ dueDate: '2026-12-25T00:00:00.000Z' })
      .expect(200);
    await tickFrom('2026-12-20', '18:00', 2);
    expect(sentD()).toHaveLength(0);
    expect((await NotificationJob.findById(old._id)).status).toBe('canceled');
  });
});
