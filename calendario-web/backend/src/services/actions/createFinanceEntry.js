const FinanceEntry = require('../../models/FinanceEntry');
// Modelos citados no populate: precisam estar registrados mesmo fora do app.
require('../../models/FinanceCategory');
require('../../models/FinanceGoal');
const { logActivity } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { assertMonthOpen, syncLinkedGoal, syncReimbursement } = require('./financeRules');
const { dayKeyFromDate } = require('../../utils/dayKey');

const ENTRY_POPULATE = [
  { path: 'category' },
  { path: 'paidBy', select: 'name' },
  { path: 'sharedWith', select: 'name' },
  { path: 'creator', select: 'name' },
  { path: 'linkedGoal', select: 'name' },
];

// Lançar receita ou despesa. Mesmas regras da rota POST /api/finance-entries:
// tipo, descrição, valor e data obrigatórios; mês fechado recusa; divisão gera
// reembolso; lançamento pago ligado a objetivo o faz avançar; histórico; aviso
// "Nova despesa"/"Nova receita" ao par (só pelo app).
//
// A mais que a rota: `paidBy` (quem pagou; padrão, quem lança) e `paid: true`
// (já pago: valor pago igual ao valor e hora do pagamento), que é a forma do
// gasto dito no chat.
async function createFinanceEntry(actor, input = {}, { now = new Date() } = {}) {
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
    paidBy,
    paid,
  } = input;

  if (!type || !description || amount === undefined || amount === null || !date) {
    throw actionError(400, 'Tipo, descrição, valor e data são obrigatórios');
  }
  if (sharedWith && !splitAmount) {
    throw actionError(400, 'Informe o valor do reembolso ao compartilhar uma despesa');
  }

  await assertMonthOpen(date, actor.team);

  const entry = await FinanceEntry.create({
    type,
    description,
    amount,
    category: category || null,
    date,
    paidAmount: paid ? amount : paidAmount || 0,
    paidAt: paid ? now : null,
    nature: nature || 'unica',
    wishType: wishType || null,
    reason: reason || '',
    image: image || null,
    linkedGoal: linkedGoal || null,
    paidBy: paidBy || actor.userId,
    sharedWith: sharedWith || null,
    splitAmount: sharedWith ? splitAmount : null,
    creator: actor.userId,
    team: actor.team,
  });

  await syncReimbursement(entry, actor);
  await syncLinkedGoal(entry);

  await logActivity({
    actor: actor.userId,
    action: 'created',
    module: 'financeiro',
    item: entry,
    itemTitle: entry.description,
    details: `Lançou ${type === 'receita' ? 'uma receita' : 'uma despesa'} de R$ ${Number(amount).toFixed(2)}`,
    team: actor.team,
  });

  await partnerDid({ actorId: actor.userId, kind: type === 'receita' ? 'income' : 'expense', name: description, itemType: 'FinanceEntry', itemId: entry._id, link: '/app/financeiro' });

  const fresh = await FinanceEntry.findById(entry._id);
  const botAction = await recordBotAction(actor, { kind: 'createFinanceEntry', itemType: 'FinanceEntry', item: fresh });
  await announceItemChanged(actor, { itemType: 'FinanceEntry', itemId: entry._id, change: 'created' });

  const populated = await fresh.populate(ENTRY_POPULATE);
  return { entry: populated, botAction };
}

module.exports = { createFinanceEntry, ENTRY_POPULATE };

// A forma do lançamento dito no chat: despesa (ou receita, 27/12/2026) de hoje
// (dia de São Paulo), por quem escreveu (ou por quem a mensagem disse), sem
// divisão com o par. Já pago, a não ser a receita de um dia que ainda vem
// ("salário de janeiro"): essa fica a receber.
function expenseFromChat({ description, amount, category = null, paidBy = null, date = null, type = 'despesa' }, { now = new Date() } = {}) {
  const day = date || dayKeyFromDate(now);
  return {
    type: type === 'receita' ? 'receita' : 'despesa',
    description,
    amount,
    category,
    date: day,
    paidBy,
    paid: type === 'receita' ? day <= dayKeyFromDate(now) : true,
  };
}

module.exports.expenseFromChat = expenseFromChat;
