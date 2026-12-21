// consultas-do-robo, UC12: a rota do relatório do Financeiro responde igual
// antes e depois de o cálculo do mês ir para services/finance/monthTotals.js.
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const FinanceCategory = require('../../../src/models/FinanceCategory');
const FinanceEntry = require('../../../src/models/FinanceEntry');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');

let victor;
let maria;
let token;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  token = tokenFor(victor);
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function entry(fields) {
  return FinanceEntry.create({ type: 'despesa', nature: 'unica', paidBy: victor._id, creator: victor._id, team: 'principal', ...fields });
}

test('totais, categorias, maiores despesas e mês anterior; Comodidades e outro mês fora', async () => {
  const casa = await FinanceCategory.create({ name: 'Casa', type: 'despesa', color: '#111111', team: 'principal' });
  const lazer = await FinanceCategory.create({ name: 'Lazer', type: 'despesa', color: '#222222', team: 'principal' });
  await entry({ description: 'Salário', type: 'receita', amount: 5000, date: '2026-12-05' });
  await entry({ description: 'Aluguel', amount: 1500, category: casa._id, date: '2026-12-02' });
  await entry({ description: 'Cinema', amount: 80, category: lazer._id, date: '2026-12-30', paidBy: maria._id });
  await entry({ description: 'Padaria', amount: 20, date: '2026-12-10' });
  await entry({ description: 'Sofá novo', amount: 3000, date: '2026-12-12', wishType: 'desejo' });
  await entry({ description: 'Janeiro', amount: 999, date: '2027-01-02' });
  await entry({ description: 'Novembro', amount: 400, date: '2026-11-29' });
  await FinanceEntry.create({ type: 'despesa', description: 'Alheio', amount: 7, date: '2026-12-10', paidBy: victor._id, creator: victor._id, team: 'teste' });

  const res = await request(app).get('/api/finance-entries/report?month=12&year=2026').set('Authorization', `Bearer ${token}`);

  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ totalReceitas: 5000, totalDespesas: 1600, saldo: 3400 });
  expect(res.body.percentualGasto).toBeCloseTo(0.32);
  expect(res.body.porCategoria.map((c) => [c.name, c.total])).toEqual([
    ['Casa', 1500],
    ['Lazer', 80],
    ['Sem categoria', 20],
  ]);
  expect(res.body.topDespesas.map((d) => d.description)).toEqual(['Aluguel', 'Cinema', 'Padaria']);
  expect(res.body.comparativoMesAnterior).toMatchObject({ totalDespesasAnterior: 400, totalReceitasAnterior: 0 });

  const victorOnly = await request(app)
    .get(`/api/finance-entries/report?month=12&year=2026&paidBy=${victor._id}`)
    .set('Authorization', `Bearer ${token}`);
  expect(victorOnly.body.totalDespesas).toBe(1520);
});

// O dia do lançamento é gravado como data pura (meia-noite UTC). O mês vai do
// dia 1 ao último, seja qual for o fuso da máquina (a VPS roda em UTC; este
// computador, em São Paulo).
test('dia 1 e dia 31 contam no mês certo, em qualquer fuso da máquina', async () => {
  await entry({ description: 'Primeiro', amount: 10, date: '2026-12-01' });
  await entry({ description: 'Último', amount: 20, date: '2026-12-31' });
  await entry({ description: 'Virada', amount: 999, date: '2027-01-01' });
  await entry({ description: 'Véspera', amount: 400, date: '2026-11-30' });
  const res = await request(app).get('/api/finance-entries/report?month=12&year=2026').set('Authorization', `Bearer ${token}`);
  expect(res.body.totalDespesas).toBe(30);
  expect(res.body.comparativoMesAnterior.totalDespesasAnterior).toBe(400);
});
