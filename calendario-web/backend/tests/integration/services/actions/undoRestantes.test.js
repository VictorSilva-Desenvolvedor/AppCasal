// Desfazer as ações da Entrega 2 (acoes-restantes): UC5, UC7, UC10, UC12, UC13
// e UC14.
const User = require('../../../../src/models/User');
const Vehicle = require('../../../../src/models/Vehicle');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { makeActor } = require('../../../../src/services/actions/actor');
const { payVehiclePayment } = require('../../../../src/services/actions/payVehiclePayment');
const { undoAction } = require('../../../../src/services/actions/undoAction');

let me;
let partner;
let bot;
let meActor;
let partnerActor;
let vehicle;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
  meActor = makeActor({ userId: me._id, team: 'principal' });
  partnerActor = makeActor({ userId: partner._id, team: 'principal' });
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
    amount: 480,
    dueDate: new Date('2026-12-20T00:00:00.000Z'),
    creator: me._id,
    team: 'principal',
    ...overrides,
  });
}

describe('desfazer "pagar parcela" (UC5)', () => {
  test('a parcela volta a pendente e a hora do pagamento some', async () => {
    const p = await payment();
    const { botAction } = await payVehiclePayment(bot, { paymentId: p._id });

    const out = await undoAction(botAction._id, { actor: partnerActor });

    expect(out).toEqual({ status: 'undone', changes: ['a parcela Parcela 3/12 de Moto volta a ficar pendente'] });
    const saved = await VehiclePayment.findById(p._id);
    expect(saved.status).toBe('pendente');
    expect(saved.paidAt).toBeNull();
    expect((await BotAction.findById(botAction._id)).undoneAt).not.toBeNull();
  });

  test('pagar pelo app não grava BotAction', async () => {
    const p = await payment();
    const out = await payVehiclePayment(meActor, { paymentId: p._id });
    expect(out.botAction).toBeNull();
  });
});
