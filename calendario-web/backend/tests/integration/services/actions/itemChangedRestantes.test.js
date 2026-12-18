// UC19: cada ação nova avisa a fila uma vez, com o tipo e o identificador
// certos; pelo app sai um aviso ao par, não dois; pelo robô, nenhum envio
// direto (quem avisa é a fila).
const User = require('../../../../src/models/User');
const Vehicle = require('../../../../src/models/Vehicle');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const Event = require('../../../../src/models/Event');
const NotificationJob = require('../../../../src/models/NotificationJob');
const db = require('../../../helpers/db');
const queue = require('../../../../src/services/notify/queue');
const posterSearch = require('../../../../src/services/posterSearch');
const { waitForPartnerFact, countPartnerFactsAfterWait } = require('../../../helpers/waitFor');
const { makeActor } = require('../../../../src/services/actions/actor');
const { payVehiclePayment } = require('../../../../src/services/actions/payVehiclePayment');
const { createFinanceEntry, expenseFromChat } = require('../../../../src/services/actions/createFinanceEntry');
const { saveWatchlistItem } = require('../../../../src/services/actions/saveWatchlistItem');
const { updateEvent } = require('../../../../src/services/actions/updateEvent');
const { deleteEvent } = require('../../../../src/services/actions/deleteEvent');
const { skipEventDate } = require('../../../../src/services/actions/skipEventDate');
const { createRecurringBill, payFinanceEntry } = require('../../../../src/services/actions/recurringBill');

let me;
let partner;
let spy;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  spy = jest.spyOn(queue, 'itemChanged');
  jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([]);
});

afterEach(async () => {
  jest.restoreAllMocks();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function announced() {
  return spy.mock.calls.map(([p]) => ({ ...p, itemId: String(p.itemId) }));
}

async function payment() {
  const vehicle = await Vehicle.create({ name: 'Moto', creator: me._id, team: 'principal' });
  return VehiclePayment.create({
    vehicle: vehicle._id,
    description: 'Parcela 3/12',
    amount: 480,
    dueDate: new Date('2026-12-20T00:00:00.000Z'),
    creator: me._id,
    team: 'principal',
  });
}

function weekly() {
  return Event.create({
    title: 'Psicólogo',
    date: new Date('2026-12-01T00:00:00.000Z'),
    time: '15:00',
    recurring: true,
    recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
    creator: me._id,
    team: 'principal',
  });
}

// Cada ação: como rodar e o que deve chegar à fila. `partnerKind`: o aviso
// direto que o app manda ao par (null quando a ação não tem rota no app).
const ACTIONS = {
  payVehiclePayment: {
    partnerKind: 'bill-paid',
    async run(actor) {
      const p = await payment();
      await payVehiclePayment(actor, { paymentId: p._id });
      return { itemType: 'VehiclePayment', itemId: String(p._id), change: 'updated' };
    },
  },
  createFinanceEntry: {
    partnerKind: 'expense',
    async run(actor) {
      const { entry } = await createFinanceEntry(actor, expenseFromChat({ description: 'Mercado', amount: 10, date: '2026-12-17' }));
      return { itemType: 'FinanceEntry', itemId: String(entry._id), change: 'created' };
    },
  },
  saveWatchlistItem: {
    partnerKind: 'watchlist-added',
    async run(actor) {
      const { item } = await saveWatchlistItem(actor, { title: 'Duna', type: 'filme' });
      return { itemType: 'WatchlistItem', itemId: String(item._id), change: 'created' };
    },
  },
  updateEvent: {
    partnerKind: 'event-updated',
    async run(actor) {
      const event = await weekly();
      await updateEvent(actor, { eventId: event._id, changes: { time: '16:00' } });
      return { itemType: 'Event', itemId: String(event._id), change: 'updated' };
    },
  },
  deleteEvent: {
    partnerKind: 'event-deleted',
    async run(actor) {
      const event = await weekly();
      await deleteEvent(actor, { eventId: event._id });
      return { itemType: 'Event', itemId: String(event._id), change: 'deleted' };
    },
  },
  skipEventDate: {
    partnerKind: null,
    async run(actor) {
      const event = await weekly();
      await skipEventDate(actor, { eventId: event._id, day: '2026-12-22' });
      return { itemType: 'Event', itemId: String(event._id), change: 'updated' };
    },
  },
  createRecurringBill: {
    partnerKind: 'bill-created',
    async run(actor) {
      const { root } = await createRecurringBill(actor, { description: 'VPS', amount: 25, firstDay: '2026-12-18', months: 3 });
      return { itemType: 'FinanceEntry', itemId: String(root._id), change: 'created' };
    },
  },
  payFinanceEntry: {
    partnerKind: 'bill-paid',
    async run(actor) {
      const { root } = await createRecurringBill(makeActor({ userId: me._id, team: 'principal', source: 'bot' }), {
        description: 'VPS',
        amount: 25,
        firstDay: '2026-12-18',
        months: 1,
      });
      spy.mockClear();
      // O lançamento da conta (pelo robô) já entrou no agrupado: conta só o pagamento.
      await NotificationJob.deleteMany({});
      await payFinanceEntry(actor, { entryId: root._id });
      return { itemType: 'FinanceEntry', itemId: String(root._id), change: 'updated' };
    },
  },
};

describe('itemChanged e aviso ao par nas ações novas (UC19)', () => {
  test.each(Object.keys(ACTIONS))('%s pelo robô: avisa a fila uma vez, com origem "robô", e entra uma vez no agrupado', async (kind) => {
    const bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
    const expected = await ACTIONS[kind].run(bot);

    expect(announced()).toEqual([{ team: 'principal', source: 'bot', ...expected }]);
    expect(await countPartnerFactsAfterWait({ recipient: partner._id })).toBe(ACTIONS[kind].partnerKind ? 1 : 0);
  });

  test.each(Object.keys(ACTIONS))('%s pelo app: avisa a fila uma vez e o par recebe um aviso só', async (kind) => {
    const app = makeActor({ userId: me._id, team: 'principal', source: 'app' });
    const expected = await ACTIONS[kind].run(app);

    expect(announced()).toEqual([{ team: 'principal', source: 'app', ...expected }]);
    const partnerKind = ACTIONS[kind].partnerKind;
    if (partnerKind) await waitForPartnerFact({ recipient: partner._id, kind: partnerKind });
    expect(await countPartnerFactsAfterWait({ recipient: partner._id })).toBe(partnerKind ? 1 : 0);
    expect(await countPartnerFactsAfterWait({ recipient: me._id })).toBe(0);
  });
});
