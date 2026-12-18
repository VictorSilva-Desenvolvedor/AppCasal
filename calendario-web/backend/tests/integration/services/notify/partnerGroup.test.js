// Agrupado do parceiro (catalogo-completo, UC10): janela, limite, desfazer.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const NotifyDayPlan = require('../../../../src/models/NotifyDayPlan');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { partnerDid, withdraw } = require('../../../../src/services/notify/partnerActivity');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const MIN = 60 * 1000;
let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', includeInHabits: true });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal', includeInHabits: true });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const T0 = zonedDateTime('2026-12-18', '10:00');
const at = (min) => new Date(T0.getTime() + min * MIN);
const did = (kind, name, min, extra = {}) => partnerDid({ actorId: partner._id, kind, name, ...extra }, { now: at(min) });
const groups = () => NotificationJob.find({ type: 'E.parceiro-fez', user: me._id }).sort({ createdAt: 1 });

describe('E.parceiro-fez (UC10)', () => {
  test('ações em 30 minutos viram um aviso, enviado ao fim da janela; quem agiu não recebe', async () => {
    await did('habit-checkin', 'Academia', 0);
    await did('expense', 'Mercado', 5);
    await did('expense', 'Farmácia', 8);
    await did('watchlist-added', 'Duna 2', 12);
    const [job] = await groups();
    expect(job.facts).toHaveLength(4);
    expect(job.sendAt).toEqual(at(30));
    expect(await NotificationJob.countDocuments({ type: 'E.parceiro-fez', user: partner._id })).toBe(0);

    await queue.runTick({ now: at(30) });
    expect(deliverSpy.mock.calls[0][1]).toMatchObject({
      type: 'E.parceiro-fez',
      title: 'Maria: Academia, 2 despesas e 1 filme na lista',
      body: 'Mercado, Farmácia e Duna 2.',
      soundGroup: 'casal',
    });
  });

  test('a quinta fecha a janela na hora; a sexta abre outro aviso', async () => {
    for (let i = 0; i < 5; i++) await did('expense', `Gasto ${i}`, i);
    const [first] = await groups();
    expect(first.sendAt).toEqual(at(4));
    await queue.runTick({ now: at(4) });
    await did('expense', 'Gasto 5', 6);
    const all = await groups();
    expect(all).toHaveLength(2);
    expect(all[1].facts).toHaveLength(1);
  });

  test('a mesma ação duas vezes (app e robô) entra uma vez', async () => {
    await did('event-created', 'Dentista', 0, { itemType: 'Event', itemId: '64b000000000000000000001' });
    await did('event-created', 'Dentista', 1, { itemType: 'Event', itemId: '64b000000000000000000001' });
    expect((await groups())[0].facts).toHaveLength(1);
  });

  test('ação desfeita sai da lista; lista vazia cancela', async () => {
    const c = await HabitCheckin.create({ habit: me._id, user: partner._id, day: '2026-12-18', team: 'principal' });
    await did('habit-checkin', 'Academia', 0, { itemType: 'HabitCheckin', itemId: c._id });
    await did('expense', 'Mercado', 1, { itemType: 'FinanceEntry', itemId: '64b000000000000000000002' });
    await withdraw({ itemType: 'FinanceEntry', itemId: '64b000000000000000000002' });
    expect((await groups())[0].facts).toHaveLength(1);

    // Check-in apagado antes do envio: a rodada não manda a lista vazia.
    await HabitCheckin.deleteOne({ _id: c._id });
    await queue.runTick({ now: at(30) });
    expect(deliverSpy).not.toHaveBeenCalled();
    expect((await groups())[0].status).toBe('canceled');
  });

  test('até 8 agrupados por dia; o que passa fica só no registro', async () => {
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 5; j++) await did('expense', `G${i}-${j}`, i * 40 + j);
    }
    expect(await groups()).toHaveLength(8);
  });

  test('dia parado: um aviso por ação, com 10 minutos entre eles', async () => {
    await NotifyDayPlan.create({ team: 'principal', user: me._id, day: '2026-12-18', ungroup: true });
    await did('expense', 'Mercado', 0);
    await did('expense', 'Farmácia', 1);
    const all = await groups();
    expect(all).toHaveLength(2);
    expect(all[0].sendAt).toEqual(at(2));
    expect(all[1].sendAt).toEqual(at(12));
  });
});
