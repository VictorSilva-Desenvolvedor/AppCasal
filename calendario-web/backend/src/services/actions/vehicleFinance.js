// A conversa entre a parcela paga e o Financeiro (pergunta 1, resposta C):
// se existe no Financeiro uma despesa em aberto daquele mês com o mesmo valor
// (uma só), ela é marcada como paga; se não existe, ou existem duas, lança uma
// nova, já paga. Mês fechado: o Financeiro não muda. O mês é o do vencimento
// da parcela.
const FinanceEntry = require('../../models/FinanceEntry');
const Vehicle = require('../../models/Vehicle');
const { logActivity } = require('../activityLogger');
const { monthOf, isMonthClosed, syncLinkedGoal } = require('./financeRules');

const DAY_MS = 24 * 60 * 60 * 1000;

async function openExpensesLike(payment) {
  const { month, year } = monthOf(payment.dueDate);
  const start = new Date(Date.UTC(year, month - 1, 1) - 2 * DAY_MS);
  const end = new Date(Date.UTC(year, month, 1) + 2 * DAY_MS);
  const candidates = await FinanceEntry.find({
    team: payment.team,
    type: 'despesa',
    amount: payment.amount,
    date: { $gte: start, $lt: end },
  });
  return candidates.filter((e) => {
    const m = monthOf(e.date);
    return m.month === month && m.year === year && (e.paidAmount || 0) < e.amount;
  });
}

// Devolve o que foi feito, para guardar no "antes" do BotAction e o desfazer
// conseguir voltar: { link: 'marcou' | 'lancou' | null, entryId, previous,
// after } (`after`: foto do lançamento, para saber se alguém mexeu depois).
async function settleInFinance(payment, { userId, team, now = new Date() }) {
  if (await isMonthClosed(payment.dueDate, team)) return { link: null, entryId: null, previous: null, reason: 'month-closed' };

  const matches = await openExpensesLike(payment);
  if (matches.length === 1) {
    const entry = matches[0];
    const previous = { paidAmount: entry.paidAmount || 0, paidAt: entry.paidAt || null, goalSynced: Boolean(entry.goalSynced) };
    entry.paidAmount = entry.amount;
    entry.paidAt = now;
    await entry.save();
    await syncLinkedGoal(entry);
    await logActivity({
      actor: userId,
      action: 'updated',
      module: 'financeiro',
      item: entry,
      itemTitle: entry.description,
      details: 'Marcou como pago (parcela de veículo paga)',
      team,
    });
    return { link: 'marcou', entryId: entry._id, previous, after: (await FinanceEntry.findById(entry._id)).toObject({ depopulate: true }) };
  }

  const vehicle = await Vehicle.findById(payment.vehicle, 'name');
  const entry = await FinanceEntry.create({
    type: 'despesa',
    description: `${vehicle ? `${vehicle.name}: ` : ''}${payment.description}`.slice(0, 200),
    amount: payment.amount,
    date: payment.dueDate,
    paidAmount: payment.amount,
    paidAt: now,
    nature: 'unica',
    paidBy: userId,
    creator: userId,
    team,
  });
  await logActivity({
    actor: userId,
    action: 'created',
    module: 'financeiro',
    item: entry,
    itemTitle: entry.description,
    details: `Lançou uma despesa de R$ ${Number(entry.amount).toFixed(2)} (parcela de veículo paga)`,
    team,
  });
  return { link: 'lancou', entryId: entry._id, previous: null, after: entry.toObject({ depopulate: true }) };
}

module.exports = { settleInFinance, openExpensesLike };
