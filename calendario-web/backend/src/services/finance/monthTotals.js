// Os totais de um mês do Financeiro (saído de financeEntryController em
// consultas-do-robo). O dia do lançamento é gravado como data pura
// (meia-noite UTC do dia), então o mês vai da meia-noite UTC do dia 1 à do
// dia 1 seguinte, seja qual for o fuso da máquina. Antes, a conta usava o
// relógio da máquina e, fora de UTC, trocava de mês o dia 1 e o último.
// Qual é "este mês" é decisão de quem chama, pelo dia de São Paulo.
const FinanceEntry = require('../../models/FinanceEntry');
// O populate da categoria precisa do modelo carregado.
require('../../models/FinanceCategory');

function monthBounds(month, year) {
  const m = Number(month);
  const y = Number(year);
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
}

// Itens de planejamento futuro (necessidade/desejo, aba Comodidades) ainda
// não são gasto real: ficam fora do total e do saldo.
async function computeMonthTotals(month, year, paidBy, team) {
  const { start, end } = monthBounds(month, year);
  const allEntries = await FinanceEntry.find({
    date: { $gte: start, $lt: end },
    team,
    ...(paidBy && { paidBy }),
  }).populate('category');
  const entries = allEntries.filter((e) => !e.wishType);

  const totalReceitas = entries.filter((e) => e.type === 'receita').reduce((sum, e) => sum + e.amount, 0);
  const totalDespesas = entries.filter((e) => e.type === 'despesa').reduce((sum, e) => sum + e.amount, 0);

  return { entries, totalReceitas, totalDespesas };
}

// As despesas do mês por categoria, da maior para a menor (o mesmo
// "porCategoria" do relatório).
function byCategory(entries) {
  const map = new Map();
  for (const e of entries) {
    if (e.type !== 'despesa') continue;
    const cat = e.category;
    const key = cat ? String(cat._id) : 'sem-categoria';
    if (!map.has(key)) {
      map.set(key, { categoryId: cat ? cat._id : null, name: cat ? cat.name : 'Sem categoria', color: cat ? cat.color : '#64748b', total: 0 });
    }
    map.get(key).total += e.amount;
  }
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

module.exports = { computeMonthTotals, byCategory, monthBounds };
