// Conta a pagar que se repete (pedido do usuário de 18/12/2026: "pagar vps 25
// por mes prox 12 meses") e o "paguei a vps".
const User = require('../../../../src/models/User');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceMonth = require('../../../../src/models/FinanceMonth');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { makeActor } = require('../../../../src/services/actions/actor');
const {
  createRecurringBill,
  payFinanceEntry,
  oldestOpenInSeries,
  monthlyDueDays,
} = require('../../../../src/services/actions/recurringBill');
const { undoAction } = require('../../../../src/services/actions/undoAction');

let me;
let bot;
let meActor;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
  meActor = makeActor({ userId: me._id, team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const VPS = { description: 'VPS', amount: 25, firstDay: '2026-12-18', months: 12 };

describe('criar conta que se repete', () => {
  test('VPS de R$ 25 por mês, 12 meses: 12 despesas em aberto, uma por mês, ligadas pela primeira', async () => {
    const { root, entries, botAction } = await createRecurringBill(bot, VPS);

    expect(entries).toHaveLength(12);
    const all = await FinanceEntry.find({ team: 'principal' }).sort({ date: 1 });
    expect(all).toHaveLength(12);
    expect(all.map((e) => e.date.toISOString().slice(0, 10))).toEqual(monthlyDueDays('2026-12-18', 12));
    expect(all[0].date.toISOString().slice(0, 10)).toBe('2026-12-18');
    expect(all[11].date.toISOString().slice(0, 10)).toBe('2027-11-18');
    for (const e of all) {
      expect(e.type).toBe('despesa');
      expect(e.amount).toBe(25);
      expect(e.paidAmount).toBe(0);
      expect(e.nature).toBe('com_prazo');
      expect(String(e.paidBy)).toBe(String(me._id));
    }
    expect(all[0].recurringRootId).toBeNull();
    expect(all.slice(1).every((e) => String(e.recurringRootId) === String(root._id))).toBe(true);
    expect((await BotAction.findById(botAction._id)).kind).toBe('createRecurringBill');
  });

  test('dia 31 cai no último dia dos meses mais curtos', () => {
    expect(monthlyDueDays('2027-01-31', 3)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  });

  test('recusa sem valor, sem meses ou com data inválida', async () => {
    await expect(createRecurringBill(bot, { ...VPS, amount: 0 })).rejects.toMatchObject({ status: 400 });
    await expect(createRecurringBill(bot, { ...VPS, months: 0 })).rejects.toMatchObject({ status: 400 });
    await expect(createRecurringBill(bot, { ...VPS, firstDay: '2026-02-30' })).rejects.toMatchObject({ status: 400 });
    expect(await FinanceEntry.countDocuments()).toBe(0);
  });

  test('mês fechado no caminho recusa sem criar nada', async () => {
    await FinanceMonth.create({ month: 12, year: 2026, status: 'fechado', team: 'principal' });
    await expect(createRecurringBill(bot, VPS)).rejects.toMatchObject({ status: 400 });
    expect(await FinanceEntry.countDocuments()).toBe(0);
  });

  test('desfazer apaga a série inteira; com uma parcela paga, recusa', async () => {
    const { botAction } = await createRecurringBill(bot, VPS);
    expect((await undoAction(botAction._id, { actor: meActor })).changes).toEqual([
      'apaga a conta VPS (12 meses de R$ 25,00) do Financeiro',
    ]);
    expect(await FinanceEntry.countDocuments()).toBe(0);

    const second = await createRecurringBill(bot, VPS);
    await payFinanceEntry(bot, { entryId: second.root._id });
    const out = await undoAction(second.botAction._id, { actor: meActor });
    expect(out).toEqual({ status: 'refused', reason: 'Uma das parcelas desta conta já foi paga; não dá para desfazer' });
  });
});

describe('"paguei a vps"', () => {
  test('marca como paga a mais antiga em aberto da série', async () => {
    const { entries } = await createRecurringBill(bot, VPS);
    await payFinanceEntry(bot, { entryId: entries[0]._id });

    const next = await oldestOpenInSeries(entries[5]);
    expect(String(next._id)).toBe(String(entries[1]._id));

    const { entry, botAction } = await payFinanceEntry(bot, { entryId: next._id });
    expect(entry.paidAmount).toBe(25);
    expect(entry.paidAt).not.toBeNull();

    const undo = await undoAction(botAction._id, { actor: meActor });
    expect(undo.changes).toEqual(['VPS de 18/01 volta a ficar em aberto no Financeiro']);
    expect((await FinanceEntry.findById(next._id)).paidAmount).toBe(0);
  });

  test('lançamento de outro espaço não é encontrado', async () => {
    const other = await FinanceEntry.create({
      type: 'despesa',
      description: 'X',
      amount: 1,
      date: '2026-12-18',
      paidBy: me._id,
      creator: me._id,
      team: 'outro',
    });
    await expect(payFinanceEntry(bot, { entryId: other._id })).rejects.toMatchObject({ status: 404 });
  });
});
