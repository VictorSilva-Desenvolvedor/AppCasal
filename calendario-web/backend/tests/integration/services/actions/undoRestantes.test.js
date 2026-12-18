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
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceGoal = require('../../../../src/models/FinanceGoal');
const FinanceMonth = require('../../../../src/models/FinanceMonth');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const WatchlistRating = require('../../../../src/models/WatchlistRating');
const { saveWatchlistItem } = require('../../../../src/services/actions/saveWatchlistItem');
const Event = require('../../../../src/models/Event');
const { updateEvent } = require('../../../../src/services/actions/updateEvent');
const { createFinanceEntry, expenseFromChat } = require('../../../../src/services/actions/createFinanceEntry');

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

    expect(out.status).toBe('undone');
    expect(out.changes[0]).toBe('a parcela Parcela 3/12 de Moto volta a ficar pendente');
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

describe('desfazer "lançar gasto" (UC7)', () => {
  test('apaga o lançamento', async () => {
    const { entry, botAction } = await createFinanceEntry(bot, expenseFromChat({ description: 'Mercado', amount: 54.9, date: '2026-12-17' }));

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'undone', changes: ['apaga o gasto Mercado de R$ 54,90 de 17/12'] });
    expect(await FinanceEntry.findById(entry._id)).toBeNull();
  });

  test('devolve o objetivo ligado', async () => {
    const goal = await FinanceGoal.create({
      name: 'Moto',
      targetAmount: 1200,
      totalInstallments: 12,
      currentAmount: 200,
      paidInstallments: 2,
      creator: me._id,
      team: 'principal',
    });
    const { botAction } = await createFinanceEntry(bot, {
      ...expenseFromChat({ description: 'Parcela', amount: 100, date: '2026-12-17' }),
      linkedGoal: goal._id,
    });
    expect((await FinanceGoal.findById(goal._id)).currentAmount).toBe(300);

    await undoAction(botAction._id, { actor: meActor });

    const saved = await FinanceGoal.findById(goal._id);
    expect(saved.currentAmount).toBe(200);
    expect(saved.paidInstallments).toBe(2);
  });

  test('mês fechado depois recusa', async () => {
    const { botAction } = await createFinanceEntry(bot, expenseFromChat({ description: 'Mercado', amount: 10, date: '2026-12-17' }));
    await FinanceMonth.create({ month: 12, year: 2026, status: 'fechado', team: 'principal' });

    const out = await undoAction(botAction._id, { actor: meActor });
    expect(out.status).toBe('refused');
    expect(out.reason).toBe('O mês deste lançamento já foi fechado no Financeiro; não dá para desfazer');
  });
});

describe('desfazer "salvar filme" (UC10)', () => {
  test('apaga o item', async () => {
    const { item, botAction } = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'undone', changes: ['tira Duna da lista de filmes e séries'] });
    expect(await WatchlistItem.findById(item._id)).toBeNull();
  });

  test('item que já tem nota não se desfaz', async () => {
    const { item, botAction } = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' });
    await WatchlistRating.create({ item: item._id, user: partner._id, hearts: 4, team: 'principal' });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'refused', reason: 'Duna já tem nota; não dá para desfazer' });
    expect(await WatchlistItem.findById(item._id)).not.toBeNull();
  });

  test('item que mudou de coluna não se desfaz', async () => {
    const { item, botAction } = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' });
    await WatchlistItem.updateOne({ _id: item._id }, { status: 'em_andamento' });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'refused', reason: 'Alguém já mexeu neste item da lista depois; não dá para desfazer' });
  });
});

function dentist(overrides = {}) {
  return Event.create({
    title: 'Dentista',
    date: new Date('2026-12-22T00:00:00.000Z'),
    time: '09:00',
    color: '#ff0000',
    reminderOffsets: [7, 2],
    creator: me._id,
    team: 'principal',
    ...overrides,
  });
}

describe('desfazer a correção de compromisso (UC12)', () => {
  test('volta exatamente os valores de antes', async () => {
    const event = await dentist({ onlyFor: partner._id });
    const { botAction } = await updateEvent(bot, {
      eventId: event._id,
      changes: { date: '2026-12-23', time: '16:00', onlyFor: null },
    });

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'undone', changes: ['Dentista volta para terça, 22/12, às 9h', 'Dentista volta a ser só de Maria'] });
    const saved = await Event.findById(event._id);
    expect(saved.date.toISOString()).toBe('2026-12-22T00:00:00.000Z');
    expect(saved.time).toBe('09:00');
    expect(String(saved.onlyFor)).toBe(String(partner._id));
    expect(saved.color).toBe('#ff0000');
    expect(saved.reminderOffsets).toEqual([7, 2]);
  });

  test('se alguém mexeu depois, recusa', async () => {
    const event = await dentist();
    const { botAction } = await updateEvent(bot, { eventId: event._id, changes: { time: '16:00' } });
    await Event.updateOne({ _id: event._id }, { color: '#00ff00' });

    const out = await undoAction(botAction._id, { actor: meActor });
    expect(out).toEqual({ status: 'refused', reason: 'Alguém já mexeu neste compromisso depois; não dá para desfazer' });
  });
});
