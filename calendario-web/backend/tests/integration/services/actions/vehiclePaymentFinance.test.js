// A parcela paga conversa com o Financeiro (UC8, missões 9 e 10).
const request = require('supertest');
const app = require('../../../../src/app');
const User = require('../../../../src/models/User');
const Vehicle = require('../../../../src/models/Vehicle');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceMonth = require('../../../../src/models/FinanceMonth');
const db = require('../../../helpers/db');
const { tokenFor } = require('../../../helpers/authToken');
const { makeActor } = require('../../../../src/services/actions/actor');
const { payVehiclePayment } = require('../../../../src/services/actions/payVehiclePayment');
const { undoAction } = require('../../../../src/services/actions/undoAction');

let me;
let bot;
let meActor;
let vehicle;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
  meActor = makeActor({ userId: me._id, team: 'principal' });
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

function expense(overrides = {}) {
  return FinanceEntry.create({
    type: 'despesa',
    description: 'Parcela da moto',
    amount: 480,
    date: new Date('2026-12-10T00:00:00.000Z'),
    nature: 'fixa',
    paidBy: me._id,
    creator: me._id,
    team: 'principal',
    ...overrides,
  });
}

describe('parcela paga e Financeiro (UC8)', () => {
  test('com uma despesa em aberto de mesmo valor no mês, essa é marcada como paga', async () => {
    const open = await expense();
    const p = await payment();

    await payVehiclePayment(bot, { paymentId: p._id });

    const saved = await FinanceEntry.findById(open._id);
    expect(saved.paidAmount).toBe(480);
    expect(saved.paidAt).not.toBeNull();
    expect(await FinanceEntry.countDocuments()).toBe(1);
    const paid = await VehiclePayment.findById(p._id);
    expect(String(paid.financeEntry)).toBe(String(open._id));
    expect(paid.financeLink).toBe('marcou');
  });

  test('sem despesa correspondente, lança uma nova, já paga, no mês do vencimento', async () => {
    await expense({ amount: 99 });
    await expense({ date: new Date('2026-11-10T00:00:00.000Z') });
    await expense({ type: 'receita', description: 'Salário' });
    await expense({ paidAmount: 480 });
    await expense({ team: 'outro' });
    const p = await payment();

    await payVehiclePayment(bot, { paymentId: p._id });

    const created = await FinanceEntry.findOne({ description: 'Moto: Parcela 3/12' });
    expect(created).not.toBeNull();
    expect(created.amount).toBe(480);
    expect(created.paidAmount).toBe(480);
    expect(created.date.toISOString()).toBe('2026-12-20T00:00:00.000Z');
    expect(String(created.paidBy)).toBe(String(me._id));
    expect(created.team).toBe('principal');
    expect((await VehiclePayment.findById(p._id)).financeLink).toBe('lancou');
  });

  test('com duas despesas de mesmo valor no mês, não casa: lança nova', async () => {
    const a = await expense();
    const b = await expense({ description: 'Outra' });
    const p = await payment();

    await payVehiclePayment(bot, { paymentId: p._id });

    expect((await FinanceEntry.findById(a._id)).paidAmount).toBe(0);
    expect((await FinanceEntry.findById(b._id)).paidAmount).toBe(0);
    expect(await FinanceEntry.countDocuments()).toBe(3);
  });

  test('mês fechado paga a parcela e não mexe no Financeiro', async () => {
    const open = await expense();
    await FinanceMonth.create({ month: 12, year: 2026, status: 'fechado', team: 'principal' });
    const p = await payment();

    await payVehiclePayment(bot, { paymentId: p._id });

    const paid = await VehiclePayment.findById(p._id);
    expect(paid.status).toBe('pago');
    expect(paid.financeEntry).toBeNull();
    expect((await FinanceEntry.findById(open._id)).paidAmount).toBe(0);
    expect(await FinanceEntry.countDocuments()).toBe(1);
  });

  test('pagar de novo uma parcela já paga não mexe no Financeiro', async () => {
    const p = await payment();
    await payVehiclePayment(meActor, { paymentId: p._id });
    await payVehiclePayment(meActor, { paymentId: p._id });

    expect(await FinanceEntry.countDocuments()).toBe(1);
  });

  test('o botão da tela de Veículos usa a mesma regra', async () => {
    const open = await expense();
    const p = await payment();

    const res = await request(app).post(`/api/vehicle-payments/${p._id}/pay`).set({ Authorization: `Bearer ${tokenFor(me)}` });

    expect(res.status).toBe(200);
    expect((await FinanceEntry.findById(open._id)).paidAmount).toBe(480);
  });
});

describe('desfazer a parcela desfaz o lado do Financeiro (UC8, missão 10)', () => {
  test('despesa marcada volta a ficar em aberto', async () => {
    const open = await expense();
    const p = await payment();
    const { botAction } = await payVehiclePayment(bot, { paymentId: p._id });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out.status).toBe('undone');
    expect(out.changes).toEqual([
      'a parcela Parcela 3/12 de Moto volta a ficar pendente',
      'a despesa Parcela da moto volta a ficar em aberto no Financeiro',
    ]);
    const saved = await FinanceEntry.findById(open._id);
    expect(saved.paidAmount).toBe(0);
    expect(saved.paidAt).toBeNull();
    const back = await VehiclePayment.findById(p._id);
    expect(back.status).toBe('pendente');
    expect(back.financeEntry).toBeNull();
    expect(back.financeLink).toBeNull();
  });

  test('despesa lançada é apagada', async () => {
    const p = await payment();
    const { botAction } = await payVehiclePayment(bot, { paymentId: p._id });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out.changes).toEqual([
      'a parcela Parcela 3/12 de Moto volta a ficar pendente',
      'apaga o gasto Moto: Parcela 3/12 de R$ 480,00 de 20/12 no Financeiro',
    ]);
    expect(await FinanceEntry.countDocuments()).toBe(0);
  });

  test('se alguém mexeu na despesa do Financeiro depois, não desfaz nada', async () => {
    const p = await payment();
    const { botAction } = await payVehiclePayment(bot, { paymentId: p._id });
    await FinanceEntry.updateOne({}, { description: 'Moto (editado)' });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'refused', reason: 'Alguém já mexeu no lançamento do Financeiro depois; não dá para desfazer' });
    expect((await VehiclePayment.findById(p._id)).status).toBe('pago');
  });

  test('mês fechado depois: não desfaz', async () => {
    const p = await payment();
    const { botAction } = await payVehiclePayment(bot, { paymentId: p._id });
    await FinanceMonth.create({ month: 12, year: 2026, status: 'fechado', team: 'principal' });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out.status).toBe('refused');
    expect((await VehiclePayment.findById(p._id)).status).toBe('pago');
  });
});
