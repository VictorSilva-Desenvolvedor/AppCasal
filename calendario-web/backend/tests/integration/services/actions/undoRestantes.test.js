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
const { deleteEvent } = require('../../../../src/services/actions/deleteEvent');
const { skipEventDate } = require('../../../../src/services/actions/skipEventDate');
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

describe('desfazer o apagar (UC13)', () => {
  test('recria o compromisso com o mesmo identificador e o mesmo onlyFor', async () => {
    const event = await dentist({ onlyFor: partner._id, attachments: [{ url: 'https://x/a.pdf', name: 'a.pdf', mimetype: 'application/pdf' }] });
    const { botAction } = await deleteEvent(bot, { eventId: event._id });
    expect(await Event.findById(event._id)).toBeNull();

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'undone', changes: ['recria o compromisso Dentista de terça, 22/12, às 9h'] });
    const back = await Event.findById(event._id);
    expect(back).not.toBeNull();
    expect(back.title).toBe('Dentista');
    expect(back.time).toBe('09:00');
    expect(String(back.onlyFor)).toBe(String(partner._id));
    expect(back.attachments).toHaveLength(1);
    expect(back.team).toBe('principal');
  });

  test('depois de 3 dias, pede confirmação antes; com ela, recria', async () => {
    const event = await dentist();
    const { botAction } = await deleteEvent(bot, { eventId: event._id });
    const later = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);

    const ask = await undoAction(botAction._id, { actor: meActor, now: later });
    expect(ask).toEqual({ status: 'needsConfirmation', changes: ['recria o compromisso Dentista de terça, 22/12, às 9h'] });
    expect(await Event.findById(event._id)).toBeNull();

    const done = await undoAction(botAction._id, { actor: meActor, now: later, confirm: true });
    expect(done.status).toBe('undone');
    expect(await Event.findById(event._id)).not.toBeNull();
  });
});

// UC14: as recusas valem nas cinco ações.
describe('recusas do desfazer nas cinco ações (UC14)', () => {
  const FIVE = {
    async payVehiclePayment() {
      const p = await payment();
      const { botAction } = await payVehiclePayment(bot, { paymentId: p._id });
      return { botAction, touch: () => VehiclePayment.updateOne({ _id: p._id }, { amount: 999 }) };
    },
    async createFinanceEntry() {
      const { entry, botAction } = await createFinanceEntry(bot, expenseFromChat({ description: 'Mercado', amount: 10, date: '2026-12-17' }));
      return { botAction, touch: () => FinanceEntry.updateOne({ _id: entry._id }, { amount: 11 }) };
    },
    async saveWatchlistItem() {
      const { item, botAction } = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' });
      return { botAction, touch: () => WatchlistItem.updateOne({ _id: item._id }, { note: 'no cinema' }) };
    },
    async updateEvent() {
      const event = await dentist();
      const { botAction } = await updateEvent(bot, { eventId: event._id, changes: { time: '16:00' } });
      return { botAction, touch: () => Event.updateOne({ _id: event._id }, { title: 'Dentista 2' }) };
    },
    async deleteEvent() {
      const event = await dentist();
      const { botAction } = await deleteEvent(bot, { eventId: event._id });
      // "Mexer" num compromisso apagado é ele voltar a existir por outro caminho.
      return { botAction, touch: () => Event.create({ _id: event._id, title: 'Dentista', date: event.date, creator: me._id, team: 'principal' }) };
    },
  };

  test.each(Object.keys(FIVE))('%s: alguém mexeu depois, recusa com mensagem clara', async (kind) => {
    const { botAction, touch } = await FIVE[kind]();
    await touch();

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out.status).toBe('refused');
    expect(out.reason).toMatch(/não dá para desfazer|já existe de novo/);
    expect((await BotAction.findById(botAction._id)).undoneAt).toBeNull();
  });

  test.each(Object.keys(FIVE))('%s: passado o prazo, pede confirmação e não muda nada', async (kind) => {
    const { botAction } = await FIVE[kind]();
    const later = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);

    const out = await undoAction(botAction._id, { actor: meActor, now: later });

    expect(out.status).toBe('needsConfirmation');
    expect(out.changes.length).toBeGreaterThan(0);
    expect((await BotAction.findById(botAction._id)).undoneAt).toBeNull();
  });

  test.each(Object.keys(FIVE))('%s: já desfeita, recusa', async (kind) => {
    const { botAction } = await FIVE[kind]();
    await undoAction(botAction._id, { actor: meActor });

    const out = await undoAction(botAction._id, { actor: meActor });
    expect(out).toEqual({ status: 'refused', reason: 'Esta ação já foi desfeita' });
  });

  test.each(Object.keys(FIVE))('%s: ação de outro casal responde como se não existisse', async (kind) => {
    const { botAction } = await FIVE[kind]();
    const stranger = makeActor({ userId: me._id, team: 'outro' });

    const out = await undoAction(botAction._id, { actor: stranger });
    expect(out).toEqual({ status: 'refused', reason: 'Ação não encontrada' });
  });
});

describe('pular um dia de compromisso que se repete e desfazer (missão 19)', () => {
  function weekly() {
    return dentist({ title: 'Psicólogo', recurring: true, recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] } });
  }

  test('pula só aquele dia; o desfazer o devolve', async () => {
    const event = await weekly();
    const { botAction } = await skipEventDate(bot, { eventId: event._id, day: '2026-12-29' });
    expect((await Event.findById(event._id)).skippedDates).toEqual(['2026-12-29']);

    const out = await undoAction(botAction._id, { actor: meActor });

    expect(out).toEqual({ status: 'undone', changes: ['Psicólogo volta a acontecer em 29/12'] });
    expect((await Event.findById(event._id)).skippedDates).toEqual([]);
  });

  test('dia em que o compromisso não acontece é recusado', async () => {
    const event = await weekly();
    await expect(skipEventDate(bot, { eventId: event._id, day: '2026-12-30' })).rejects.toMatchObject({
      status: 400,
      message: 'O compromisso não acontece nesse dia',
    });
  });
});
