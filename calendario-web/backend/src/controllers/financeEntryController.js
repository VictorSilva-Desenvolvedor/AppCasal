const FinanceEntry = require('../models/FinanceEntry');
const Reimbursement = require('../models/Reimbursement');
const { createFinanceEntry } = require('../services/actions/createFinanceEntry');
const { appActor } = require('../services/actions/actor');
const {
  assertMonthOpen,
  syncLinkedGoal,
  unsyncLinkedGoal,
  syncReimbursement: syncReimbursementFor,
} = require('../services/actions/financeRules');
const { notifyPartner } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { ensureMonthUpTo } = require('./financeMonthController');
const { announceItemChanged } = require('../services/actions/announce');

// A fila replaneja os avisos de conta do lançamento (catalogo-completo).
const changed = (req, entry, change) => announceItemChanged(appActor(req), { itemType: 'FinanceEntry', itemId: entry._id, change });

const ENTRY_POPULATE = [
  { path: 'category' },
  { path: 'paidBy', select: 'name' },
  { path: 'sharedWith', select: 'name' },
  { path: 'creator', select: 'name' },
  { path: 'linkedGoal', select: 'name' },
];

// As regras moram em services/actions/financeRules.js; aqui só o que as rotas
// de edição usam com o pedido da tela.
function syncReimbursement(entry, req) {
  return syncReimbursementFor(entry, { userId: req.userId, team: req.userTeam });
}

async function list(req, res) {
  const { month, year, type, category, paidBy } = req.query;
  const filter = { team: req.userTeam };

  if (month && year) {
    await ensureMonthUpTo(Number(month), Number(year), req.userTeam);
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 1);
    filter.date = { $gte: start, $lt: end };
  }
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (paidBy) filter.paidBy = paidBy;

  const entries = await FinanceEntry.find(filter).populate(ENTRY_POPULATE).sort({ date: -1 });
  res.json(entries);
}

async function create(req, res) {
  const { paidBy, paid, ...body } = req.body || {};
  const { entry } = await createFinanceEntry(appActor(req), body);
  res.status(201).json(entry);
}

async function update(req, res) {
  const {
    type,
    description,
    amount,
    category,
    date,
    paidAmount,
    nature,
    wishType,
    reason,
    image,
    linkedGoal,
    sharedWith,
    splitAmount,
  } = req.body;

  const before = await FinanceEntry.findById(req.params.id);
  if (!before || String(before.team) !== req.userTeam) {
    return res.status(404).json({ message: 'Lançamento não encontrado' });
  }
  if (sharedWith && !splitAmount) {
    return res.status(400).json({ message: 'Informe o valor do reembolso ao compartilhar uma despesa' });
  }

  await assertMonthOpen(before.date, req.userTeam);
  if (date !== undefined) await assertMonthOpen(date, req.userTeam);

  const entry = await FinanceEntry.findByIdAndUpdate(
    req.params.id,
    {
      type,
      description,
      amount,
      category: category || null,
      date,
      paidAmount,
      nature: nature || 'unica',
      wishType: wishType || null,
      reason,
      image: image || null,
      linkedGoal: linkedGoal || null,
      sharedWith: sharedWith || null,
      splitAmount: sharedWith ? splitAmount : null,
    },
    { new: true, runValidators: true }
  ).populate(ENTRY_POPULATE);

  await syncReimbursement(entry, req);
  await syncLinkedGoal(entry);

  await logActivity({
    actor: req.userId,
    action: 'updated',
    module: 'financeiro',
    item: entry,
    itemTitle: entry.description,
    details: 'Lançamento atualizado',
    team: req.userTeam,
  });

  await changed(req, entry, 'updated');
  res.json(entry);

  notifyPartner({
    actorId: req.userId,
    title: 'Lançamento financeiro atualizado',
    body: `💰 O lançamento "${entry.description}" foi atualizado.`,
    link: '/app/financeiro',
    category: 'finance',
  }).catch((err) => console.error('Falha ao notificar atualização de lançamento:', err.message));
}

// Atalho da lista de lançamentos: marca/desmarca "pago" sem abrir o formulário
// completo, evitando que uma edição parcial zere os demais campos do lançamento.
async function setPaid(req, res) {
  const paid = req.body?.paid !== false;

  const entry = await FinanceEntry.findById(req.params.id);
  if (!entry || String(entry.team) !== req.userTeam) {
    return res.status(404).json({ message: 'Lançamento não encontrado' });
  }

  await assertMonthOpen(entry.date, req.userTeam);

  entry.paidAmount = paid ? entry.amount : 0;
  entry.paidAt = paid ? new Date() : null;
  await entry.save();

  if (paid) await syncLinkedGoal(entry);
  else await unsyncLinkedGoal(entry);

  await logActivity({
    actor: req.userId,
    action: 'updated',
    module: 'financeiro',
    item: entry,
    itemTitle: entry.description,
    details: paid ? 'Marcou como pago' : 'Marcou como não pago',
    team: req.userTeam,
  });

  await changed(req, entry, 'updated');
  const populated = await entry.populate(ENTRY_POPULATE);
  res.json(populated);

  notifyPartner({
    actorId: req.userId,
    title: paid ? 'Lançamento pago' : 'Pagamento desfeito',
    body: `💰 "${entry.description}" foi marcado como ${paid ? 'pago' : 'não pago'}.`,
    link: '/app/financeiro',
    category: 'finance',
  }).catch((err) => console.error('Falha ao notificar pagamento de lançamento:', err.message));
}

// Usado pelo arraste estilo kanban: altera só natureza/categoria/planejamento
// futuro, mantendo o resto do lançamento intacto.
async function move(req, res) {
  const { nature, wishType, category } = req.body;

  const entry = await FinanceEntry.findById(req.params.id);
  if (!entry || String(entry.team) !== req.userTeam) {
    return res.status(404).json({ message: 'Lançamento não encontrado' });
  }

  await assertMonthOpen(entry.date, req.userTeam);

  if (nature !== undefined) entry.nature = nature || 'unica';
  if (wishType !== undefined) entry.wishType = wishType || null;
  if (category !== undefined) entry.category = category || null;

  await entry.save();

  await logActivity({
    actor: req.userId,
    action: 'updated',
    module: 'financeiro',
    item: entry,
    itemTitle: entry.description,
    details: 'Lançamento movido',
    team: req.userTeam,
  });

  const populated = await entry.populate(ENTRY_POPULATE);
  res.json(populated);
}

async function remove(req, res) {
  const entry = await FinanceEntry.findById(req.params.id);
  if (!entry || String(entry.team) !== req.userTeam) {
    return res.status(404).json({ message: 'Lançamento não encontrado' });
  }
  await assertMonthOpen(entry.date, req.userTeam);

  await FinanceEntry.findByIdAndDelete(entry._id);
  await Reimbursement.deleteMany({ relatedEntry: entry._id });

  await logActivity({
    actor: req.userId,
    action: 'deleted',
    module: 'financeiro',
    itemTitle: entry.description,
    team: req.userTeam,
  });

  await changed(req, entry, 'deleted');
  res.status(204).send();

  notifyPartner({
    actorId: req.userId,
    title: 'Lançamento financeiro removido',
    body: `💰 O lançamento "${entry.description}" foi removido.`,
    link: '/app/financeiro',
    category: 'finance',
  }).catch((err) => console.error('Falha ao notificar remoção de lançamento:', err.message));
}

async function computeMonthTotals(month, year, paidBy, team) {
  const start = new Date(Number(year), Number(month) - 1, 1);
  const end = new Date(Number(year), Number(month), 1);

  const allEntries = await FinanceEntry.find({
    date: { $gte: start, $lt: end },
    team,
    ...(paidBy && { paidBy }),
  }).populate('category');
  // Itens de planejamento futuro (necessidade/desejo) ainda não são gasto real,
  // então ficam de fora do total/saldo do mês — só aparecem na aba Comodidades.
  const entries = allEntries.filter((e) => !e.wishType);

  const totalReceitas = entries.filter((e) => e.type === 'receita').reduce((sum, e) => sum + e.amount, 0);
  const totalDespesas = entries.filter((e) => e.type === 'despesa').reduce((sum, e) => sum + e.amount, 0);

  return { entries, totalReceitas, totalDespesas };
}

function pctChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

async function report(req, res) {
  const { month, year, paidBy } = req.query;
  if (!month || !year) {
    return res.status(400).json({ message: 'Mês e ano são obrigatórios' });
  }

  await ensureMonthUpTo(Number(month), Number(year), req.userTeam);
  const { entries, totalReceitas, totalDespesas } = await computeMonthTotals(month, year, paidBy, req.userTeam);
  const saldo = totalReceitas - totalDespesas;
  const percentualGasto = totalReceitas > 0 ? totalDespesas / totalReceitas : 0;

  const categoryMap = new Map();
  const natureMap = new Map();
  entries
    .filter((e) => e.type === 'despesa')
    .forEach((e) => {
      const cat = e.category;
      const key = cat ? String(cat._id) : 'sem-categoria';
      if (!categoryMap.has(key)) {
        categoryMap.set(key, {
          categoryId: cat ? cat._id : null,
          name: cat ? cat.name : 'Sem categoria',
          color: cat ? cat.color : '#64748b',
          total: 0,
        });
      }
      categoryMap.get(key).total += e.amount;

      const natureKey = e.nature || 'unica';
      natureMap.set(natureKey, (natureMap.get(natureKey) || 0) + e.amount);
    });

  const topDespesas = entries
    .filter((e) => e.type === 'despesa')
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map((e) => ({
      _id: e._id,
      description: e.description,
      amount: e.amount,
      date: e.date,
      category: e.category ? { name: e.category.name, color: e.category.color } : null,
    }));

  const prevMonth = Number(month) === 1 ? 12 : Number(month) - 1;
  const prevYear = Number(month) === 1 ? Number(year) - 1 : Number(year);
  const prevTotals = await computeMonthTotals(prevMonth, prevYear, paidBy, req.userTeam);

  res.json({
    totalReceitas,
    totalDespesas,
    saldo,
    percentualGasto,
    porCategoria: Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
    porNatureza: Array.from(natureMap.entries()).map(([natureza, total]) => ({ natureza, total })),
    topDespesas,
    comparativoMesAnterior: {
      totalReceitasAnterior: prevTotals.totalReceitas,
      totalDespesasAnterior: prevTotals.totalDespesas,
      variacaoReceitasPct: pctChange(totalReceitas, prevTotals.totalReceitas),
      variacaoDespesasPct: pctChange(totalDespesas, prevTotals.totalDespesas),
    },
  });
}

async function history(req, res) {
  const { month, year, months, paidBy } = req.query;
  if (!month || !year) {
    return res.status(400).json({ message: 'Mês e ano são obrigatórios' });
  }
  const count = Math.min(12, Math.max(1, Number(months) || 6));

  const targets = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Number(year), Number(month) - 1 - i, 1);
    targets.push({ month: d.getMonth() + 1, year: d.getFullYear() });
  }

  const points = await Promise.all(
    targets.map(async ({ month: m, year: y }) => {
      const { totalReceitas, totalDespesas } = await computeMonthTotals(m, y, paidBy, req.userTeam);
      return { month: m, year: y, totalReceitas, totalDespesas, saldo: totalReceitas - totalDespesas };
    })
  );

  res.json(points);
}

module.exports = {
  list,
  create,
  update,
  setPaid,
  move,
  remove,
  report,
  history,
  assertMonthOpen,
  computeMonthTotals,
};
