// Rota de pagar parcela de veículo (POST /api/vehicle-payments/:id/pay): o que
// ela faz hoje, antes e depois de a regra ir para services/actions/.
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Vehicle = require('../../../src/models/Vehicle');
const VehiclePayment = require('../../../src/models/VehiclePayment');
const ActivityLog = require('../../../src/models/ActivityLog');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { waitForNotification, countNotificationsAfterWait } = require('../../helpers/waitFor');

let me;
let partner;
let stranger;
let meAuth;
let strangerAuth;
let vehicle;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'teste' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
  strangerAuth = { Authorization: `Bearer ${tokenFor(stranger)}` };
  vehicle = await Vehicle.create({ name: 'Moto', creator: me._id, team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function payment(overrides = {}) {
  return VehiclePayment.create({
    vehicle: vehicle._id,
    description: 'Parcela 3/12',
    category: 'financiamento',
    amount: 480,
    dueDate: new Date('2026-12-20T00:00:00.000Z'),
    creator: me._id,
    team: 'principal',
    ...overrides,
  });
}

describe('POST /api/vehicle-payments/:id/pay (UC1)', () => {
  test('marca como pago, grava a hora e devolve a parcela', async () => {
    const p = await payment();
    const before = Date.now();

    const res = await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set(meAuth);

    expect(res.status).toBe(200);
    expect(res.body._id).toBe(String(p._id));
    expect(res.body.status).toBe('pago');
    expect(new Date(res.body.paidAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
    const saved = await VehiclePayment.findById(p._id);
    expect(saved.status).toBe('pago');
    expect(saved.amount).toBe(480);
    expect(saved.description).toBe('Parcela 3/12');
  });

  test('registra no histórico de atividades', async () => {
    const p = await payment();
    await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set(meAuth);

    const log = await ActivityLog.findOne({ module: 'veiculo', details: 'Pagamento marcado como pago' });
    expect(log).not.toBeNull();
    expect(String(log.actor)).toBe(String(me._id));
  });

  test('parcela de outro espaço não é encontrada', async () => {
    const p = await payment();
    const res = await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set(strangerAuth);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Pagamento não encontrado');
    expect((await VehiclePayment.findById(p._id)).status).toBe('pendente');
  });

  test('o par recebe o aviso "Pagamento de veículo quitado"; quem pagou não', async () => {
    const p = await payment();
    await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set(meAuth);

    const n = await waitForNotification({ recipient: partner._id, title: 'Pagamento de veículo quitado' });
    expect(n.body).toContain('Parcela 3/12');
    expect(await countNotificationsAfterWait({ recipient: me._id })).toBe(0);
  });

  test('pagar duas vezes não quebra: segue paga', async () => {
    const p = await payment();
    await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set(meAuth);
    const res = await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set(meAuth);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('pago');
  });
});
