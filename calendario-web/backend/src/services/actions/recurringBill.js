// Conta a pagar que se repete por alguns meses, fora de Veículos (pedido do
// usuário de 18/12/2026: "pagamento novo, pagar vps 25 por mes prox 12
// meses"). Vira, no Financeiro, uma série de despesas "com prazo", uma por mês,
// em aberto, ligadas pela primeira (recurringRootId). Marcar uma como paga
// ("paguei a vps") é payFinanceEntry, na mais antiga em aberto da série.
const FinanceEntry = require('../../models/FinanceEntry');
const { logActivity } = require('../activityLogger');
const { notifyPartner } = require('../notificationService');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { isBot } = require('./actor');
const { isMonthClosed, assertMonthOpen, syncLinkedGoal, MONTH_CLOSED, brl } = require('./financeRules');
const { addDaysToKey } = require('../../utils/dayKey');

const MAX_MONTHS = 60;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function isRealDay(key) {
  return typeof key === 'string' && DATE_ONLY.test(key) && addDaysToKey(key, 0) === key;
}

// O dia do vencimento em cada mês, a partir do primeiro: dia 31 vira o último
// dia dos meses mais curtos.
function monthlyDueDays(firstDay, months) {
  const [y, m, d] = firstDay.split('-').map(Number);
  const days = [];
  for (let i = 0; i < months; i += 1) {
    const year = y + Math.floor((m - 1 + i) / 12);
    const month = ((m - 1 + i) % 12) + 1;
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    days.push(`${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`);
  }
  return days;
}

async function createRecurringBill(actor, { description, amount, firstDay, months, category = null } = {}) {
  const count = Number(months);
  const value = Number(amount);
  if (!description || !Number.isFinite(value) || value <= 0 || !isRealDay(firstDay) || !Number.isInteger(count) || count < 1) {
    throw actionError(400, 'Descrição, valor, primeiro vencimento e quantidade de meses são obrigatórios');
  }
  if (count > MAX_MONTHS) throw actionError(400, `No máximo ${MAX_MONTHS} meses de uma vez`);

  const days = monthlyDueDays(firstDay, count);
  for (const day of days) {
    if (await isMonthClosed(day, actor.team)) throw actionError(400, MONTH_CLOSED);
  }

  const base = {
    type: 'despesa',
    description,
    amount: value,
    category: category || null,
    paidAmount: 0,
    nature: 'com_prazo',
    paidBy: actor.userId,
    creator: actor.userId,
    team: actor.team,
  };
  const root = await FinanceEntry.create({ ...base, date: days[0] });
  const rest = days.length > 1 ? await FinanceEntry.insertMany(days.slice(1).map((date) => ({ ...base, date, recurringRootId: root._id }))) : [];
  const entries = [root, ...rest];

  await logActivity({
    actor: actor.userId,
    action: 'created',
    module: 'financeiro',
    item: root,
    itemTitle: description,
    details: `Criou a conta ${description}: ${brl(value)} por mês, ${count} ${count === 1 ? 'mês' : 'meses'}`,
    team: actor.team,
  });

  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Nova conta a pagar',
      body: `💰 "${description}": ${brl(value)} por mês, ${count} ${count === 1 ? 'mês' : 'meses'}.`,
      link: '/app/financeiro',
      category: 'finance',
    }).catch((err) => console.error('Falha ao notificar conta nova:', err.message));
  }

  // No BotAction, `before` guarda a série inteira: é o que o desfazer apaga.
  const botAction = await recordBotAction(actor, {
    kind: 'createRecurringBill',
    itemType: 'FinanceEntry',
    item: root,
    before: { seriesIds: entries.map((e) => String(e._id)) },
  });
  await announceItemChanged(actor, { itemType: 'FinanceEntry', itemId: root._id, change: 'created' });

  return { root, entries, days, botAction };
}

// A mais antiga em aberto da mesma série (ou o próprio lançamento, se não é
// de série).
async function oldestOpenInSeries(entry) {
  const rootId = entry.recurringRootId || entry._id;
  const open = await FinanceEntry.find({
    team: entry.team,
    $or: [{ _id: rootId }, { recurringRootId: rootId }],
  }).sort({ date: 1 });
  return open.find((e) => (e.paidAmount || 0) < e.amount) || null;
}

// Marcar um lançamento do Financeiro como pago (o "paguei a vps"). Mesmas
// regras do atalho PUT /api/finance-entries/:id/pagar: mês fechado recusa;
// valor pago igual ao valor; objetivo ligado avança.
async function payFinanceEntry(actor, { entryId, now = new Date() } = {}) {
  const entry = await FinanceEntry.findById(entryId);
  if (!entry || String(entry.team) !== actor.team) throw actionError(404, 'Lançamento não encontrado');
  await assertMonthOpen(entry.date, actor.team);

  const before = { paidAmount: entry.paidAmount || 0, paidAt: entry.paidAt || null };
  entry.paidAmount = entry.amount;
  entry.paidAt = now;
  await entry.save();
  await syncLinkedGoal(entry);

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'financeiro',
    item: entry,
    itemTitle: entry.description,
    details: 'Marcou como pago',
    team: actor.team,
  });

  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Lançamento pago',
      body: `💰 "${entry.description}" foi marcado como pago.`,
      link: '/app/financeiro',
      category: 'finance',
    }).catch((err) => console.error('Falha ao notificar pagamento de lançamento:', err.message));
  }

  const fresh = await FinanceEntry.findById(entry._id);
  const botAction = await recordBotAction(actor, { kind: 'payFinanceEntry', itemType: 'FinanceEntry', item: fresh, before });
  await announceItemChanged(actor, { itemType: 'FinanceEntry', itemId: entry._id, change: 'updated' });
  return { entry: fresh, before, botAction };
}

module.exports = { createRecurringBill, payFinanceEntry, oldestOpenInSeries, monthlyDueDays, MAX_MONTHS };
