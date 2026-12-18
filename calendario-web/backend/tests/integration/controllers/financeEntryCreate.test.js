// Rota de criar lançamento (POST /api/finance-entries): o que ela faz hoje,
// antes e depois de a regra ir para services/actions/ (UC2).
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const FinanceEntry = require('../../../src/models/FinanceEntry');
const FinanceMonth = require('../../../src/models/FinanceMonth');
const FinanceGoal = require('../../../src/models/FinanceGoal');
const Reimbursement = require('../../../src/models/Reimbursement');
const ActivityLog = require('../../../src/models/ActivityLog');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { waitForNotification, countNotificationsAfterWait } = require('../../helpers/waitFor');

let victor;
let maria;
let auth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  auth = { Authorization: `Bearer ${tokenFor(victor)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const BASE = { type: 'despesa', description: 'Mercado', amount: 54.9, date: '2026-08-10T12:00:00.000Z' };

function post(body) {
  return request(app).post('/api/finance-entries').set(auth).send(body);
}

describe('POST /api/finance-entries (UC2)', () => {
  test('cria com os padrões: não pago, natureza única, pago por quem lançou', async () => {
    const res = await post(BASE);

    expect(res.status).toBe(201);
    expect(res.body.description).toBe('Mercado');
    expect(res.body.amount).toBe(54.9);
    expect(res.body.paidAmount).toBe(0);
    expect(res.body.nature).toBe('unica');
    expect(res.body.category).toBeNull();
    expect(res.body.sharedWith).toBeNull();
    expect(res.body.paidBy.name).toBe('Victor');
    expect(res.body.creator.name).toBe('Victor');
    expect(res.body.team).toBe('principal');
  });

  test.each(['type', 'description', 'amount', 'date'])('recusa sem %s', async (field) => {
    const body = { ...BASE };
    delete body[field];
    const res = await post(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Tipo, descrição, valor e data são obrigatórios');
    expect(await FinanceEntry.countDocuments()).toBe(0);
  });

  test('recusa dividir sem o valor do reembolso', async () => {
    const res = await post({ ...BASE, sharedWith: String(maria._id) });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Informe o valor do reembolso ao compartilhar uma despesa');
  });

  test('mês fechado é recusado', async () => {
    await FinanceMonth.create({ month: 8, year: 2026, status: 'fechado', team: 'principal' });
    const res = await post(BASE);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Este mês está finalizado — reabra o mês para editar lançamentos');
    expect(await FinanceEntry.countDocuments()).toBe(0);
  });

  test('mês fechado de outro espaço não atrapalha', async () => {
    await FinanceMonth.create({ month: 8, year: 2026, status: 'fechado', team: 'teste' });
    const res = await post(BASE);
    expect(res.status).toBe(201);
  });

  test('divisão com o par gera o reembolso', async () => {
    const res = await post({ ...BASE, amount: 100, sharedWith: String(maria._id), splitAmount: 50 });

    expect(res.status).toBe(201);
    const r = await Reimbursement.findOne({ relatedEntry: res.body._id });
    expect(r).not.toBeNull();
    expect(String(r.owedBy)).toBe(String(maria._id));
    expect(String(r.owedTo)).toBe(String(victor._id));
    expect(r.amount).toBe(50);
    expect(r.description).toBe('Divisão de "Mercado"');
    expect(r.team).toBe('principal');
  });

  test('lançamento pago ligado a um objetivo o faz avançar', async () => {
    const goal = await FinanceGoal.create({
      name: 'Moto',
      type: 'parcelamento',
      targetAmount: 1200,
      totalInstallments: 12,
      creator: victor._id,
      team: 'principal',
    });
    const res = await post({ ...BASE, amount: 100, paidAmount: 100, linkedGoal: String(goal._id) });

    expect(res.status).toBe(201);
    const saved = await FinanceGoal.findById(goal._id);
    expect(saved.currentAmount).toBe(100);
    expect(saved.paidInstallments).toBe(1);
    expect((await FinanceEntry.findById(res.body._id)).goalSynced).toBe(true);
  });

  test('lançamento não pago ligado a um objetivo não o faz avançar', async () => {
    const goal = await FinanceGoal.create({ name: 'Viagem', targetAmount: 1000, creator: victor._id, team: 'principal' });
    await post({ ...BASE, amount: 100, linkedGoal: String(goal._id) });

    expect((await FinanceGoal.findById(goal._id)).currentAmount).toBe(0);
  });

  test('registra no histórico com o valor', async () => {
    await post(BASE);
    const log = await ActivityLog.findOne({ module: 'financeiro' });
    expect(log.details).toBe('Lançou uma despesa de R$ 54.90');
  });

  test('o par recebe o aviso "Nova despesa"; quem lançou não', async () => {
    await post(BASE);

    const n = await waitForNotification({ recipient: maria._id, title: 'Nova despesa' });
    expect(n.body).toBe('💰 Despesa lançada: "Mercado" (R$ 54.90).');
    expect(await countNotificationsAfterWait({ recipient: victor._id })).toBe(0);
  });

  test('receita avisa "Nova receita"', async () => {
    await post({ ...BASE, type: 'receita', description: 'Salário' });
    await waitForNotification({ recipient: maria._id, title: 'Nova receita' });
  });
});
