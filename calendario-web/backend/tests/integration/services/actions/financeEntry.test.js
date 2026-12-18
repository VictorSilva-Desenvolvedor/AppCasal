// Lançar gasto pela ação (UC6): a forma do gasto dito no chat.
const User = require('../../../../src/models/User');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceMonth = require('../../../../src/models/FinanceMonth');
const BotAction = require('../../../../src/models/BotAction');
const Reimbursement = require('../../../../src/models/Reimbursement');
const db = require('../../../helpers/db');
const { countNotificationsAfterWait } = require('../../../helpers/waitFor');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createFinanceEntry, expenseFromChat } = require('../../../../src/services/actions/createFinanceEntry');

let me;
let partner;
let bot;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// 22h de 17/12 em São Paulo = 01h de 18/12 em UTC.
const NIGHT = new Date('2026-12-18T01:00:00.000Z');

describe('gasto vindo do robô (UC6)', () => {
  test('é despesa de hoje pelo dia de São Paulo (às 22h não cai amanhã), paga, por quem escreveu, sem divisão', async () => {
    const { entry, botAction } = await createFinanceEntry(bot, expenseFromChat({ description: 'Mercado', amount: 54.9 }, { now: NIGHT }), {
      now: NIGHT,
    });

    const saved = await FinanceEntry.findById(entry._id);
    expect(saved.type).toBe('despesa');
    expect(saved.date.toISOString()).toBe('2026-12-17T00:00:00.000Z');
    expect(saved.amount).toBe(54.9);
    expect(saved.paidAmount).toBe(54.9);
    expect(saved.paidAt.toISOString()).toBe(NIGHT.toISOString());
    expect(String(saved.paidBy)).toBe(String(me._id));
    expect(saved.sharedWith).toBeNull();
    expect(await Reimbursement.countDocuments()).toBe(0);

    const recorded = await BotAction.findById(botAction._id);
    expect(recorded.kind).toBe('createFinanceEntry');
    expect(recorded.itemType).toBe('FinanceEntry');
    expect(String(recorded.itemId)).toBe(String(entry._id));
  });

  test('"a Maria pagou" grava a Maria como quem pagou', async () => {
    const { entry } = await createFinanceEntry(bot, expenseFromChat({ description: 'Padaria', amount: 12.5, paidBy: partner._id }));
    expect(String((await FinanceEntry.findById(entry._id)).paidBy)).toBe(String(partner._id));
  });

  test('mês fechado recusa com a mesma mensagem da rota', async () => {
    await FinanceMonth.create({ month: 12, year: 2026, status: 'fechado', team: 'principal' });

    await expect(
      createFinanceEntry(bot, expenseFromChat({ description: 'Mercado', amount: 10 }, { now: NIGHT }))
    ).rejects.toMatchObject({ status: 400, message: 'Este mês está finalizado — reabra o mês para editar lançamentos' });
    expect(await FinanceEntry.countDocuments()).toBe(0);
  });

  test('pelo robô o par não recebe o aviso direto', async () => {
    await createFinanceEntry(bot, expenseFromChat({ description: 'Mercado', amount: 10 }));
    expect(await countNotificationsAfterWait({ recipient: partner._id })).toBe(0);
  });
});
