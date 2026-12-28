// Consulta das finanças do mês (consultas-do-robo, Pergunta 3 = C; refeita em
// 28/12/2026): ganhos, gastos (pagos de lançados, como o total da tela do
// Financeiro, sem Comodidades), saldo, as 3 maiores categorias e a lista dos
// lançamentos. Com pessoa dita ("as finanças da Clara"), só o que ela lançou
// como quem pagou ou recebeu. O mês sai do dia de São Paulo (period.js).
const { computeMonthTotals, byCategory } = require('../../finance/monthTotals');
const User = require('../../../models/User');

const TOP_CATEGORIES = 3;

async function querySpending({ team, from, personId, personSaid = false }) {
  const [year, month] = from.split('-').map(Number);
  const paidBy = personSaid ? personId : null;
  const { entries, totalDespesas, totalReceitas } = await computeMonthTotals(month, year, paidBy, team);
  const paid = entries
    .filter((e) => e.type === 'despesa')
    .reduce((sum, e) => sum + Math.min(e.paidAmount || 0, e.amount), 0);
  const categories = byCategory(entries)
    .slice(0, TOP_CATEGORIES)
    .map((c) => ({ name: c.name, total: c.total }));
  const items = entries
    .slice()
    .sort((a, b) => a.date - b.date)
    .map((e) => ({
      day: e.date.toISOString().slice(0, 10),
      title: e.description,
      amount: e.amount,
      income: e.type === 'receita',
      paid: (e.paidAmount || 0) >= e.amount,
    }));
  const person = paidBy ? await User.findOne({ _id: paidBy, team }).select('name').lean() : null;
  return { month, year, paid, total: totalDespesas, income: totalReceitas, categories, items, personName: person ? person.name : null };
}

module.exports = { querySpending };
