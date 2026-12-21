// Consulta de gastos do mês (consultas-do-robo, Pergunta 3 = C): o que foi
// pago e o que foi lançado como despesa no mês (como o total da tela do
// Financeiro, sem Comodidades), e as 3 maiores categorias. O mês sai do dia
// de São Paulo (period.js). Só totais e nomes de categoria, também no grupo.
const { computeMonthTotals, byCategory } = require('../../finance/monthTotals');

const TOP_CATEGORIES = 3;

async function querySpending({ team, from }) {
  const [year, month] = from.split('-').map(Number);
  const { entries, totalDespesas } = await computeMonthTotals(month, year, null, team);
  const paid = entries
    .filter((e) => e.type === 'despesa')
    .reduce((sum, e) => sum + Math.min(e.paidAmount || 0, e.amount), 0);
  const categories = byCategory(entries)
    .slice(0, TOP_CATEGORIES)
    .map((c) => ({ name: c.name, total: c.total }));
  return { month, year, paid, total: totalDespesas, categories };
}

module.exports = { querySpending };
