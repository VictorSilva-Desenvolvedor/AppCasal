const FinanceEntry = require('../../models/FinanceEntry');
const FinanceCategory = require('../../models/FinanceCategory');
const User = require('../../models/User');
const { logActivity } = require('../activityLogger');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { assertMonthOpen, syncLinkedGoal, unsyncLinkedGoal, syncReimbursement } = require('./financeRules');

// Corrigir um lançamento (acoes-completas): "o mercado foi 45, não 54".
// Muda SÓ o que vier em `changes` (amount, description, date, category,
// paidBy), com as regras da rota PUT /api/finance-entries/:id: mês fechado
// recusa (o de antes e o novo), o reembolso da divisão e o objetivo ligado
// acompanham. Lançamento que estava pago por inteiro continua pago pelo valor
// novo.
const FIELDS = ['amount', 'description', 'date', 'category', 'paidBy'];

function dayOf(date) {
  return new Date(date).toISOString().slice(0, 10);
}

async function updateFinanceEntry(actor, { entryId, changes = {} } = {}) {
  const entry = require('mongoose').isValidObjectId(entryId) ? await FinanceEntry.findById(entryId) : null;
  if (!entry || String(entry.team) !== actor.team) throw actionError(404, 'Lançamento não encontrado');

  const next = {};
  if (changes.amount !== undefined) {
    const amount = Number(changes.amount);
    if (!(amount > 0)) throw actionError(400, 'O valor precisa ser maior que zero');
    if (amount !== entry.amount) next.amount = amount;
  }
  if (changes.description !== undefined) {
    const description = String(changes.description || '').trim();
    if (!description) throw actionError(400, 'A descrição não pode ficar vazia');
    if (description !== entry.description) next.description = description;
  }
  if (changes.date !== undefined && changes.date !== dayOf(entry.date)) next.date = changes.date;
  if (changes.category !== undefined) {
    const category = changes.category ? await FinanceCategory.findOne({ _id: changes.category, team: actor.team }) : null;
    if (changes.category && !category) throw actionError(400, 'Categoria não encontrada');
    const id = category ? String(category._id) : null;
    if (id !== (entry.category ? String(entry.category) : null)) next.category = id;
  }
  if (changes.paidBy !== undefined) {
    const payer = await User.findById(changes.paidBy);
    if (!payer || String(payer.team) !== actor.team) throw actionError(400, 'Usuário inválido para essa equipe');
    if (String(payer._id) !== String(entry.paidBy)) next.paidBy = String(payer._id);
  }
  if (!Object.keys(next).length) throw actionError(400, 'Nada para mudar');

  await assertMonthOpen(entry.date, actor.team);
  if (next.date) await assertMonthOpen(next.date, actor.team);

  const before = {};
  for (const key of FIELDS) {
    if (next[key] === undefined) continue;
    const value = entry[key];
    before[key] = value === null || value === undefined ? null : key === 'date' ? value.toISOString() : key === 'amount' || key === 'description' ? value : String(value);
  }
  const fullyPaid = (entry.paidAmount || 0) >= entry.amount && entry.amount > 0;
  if (next.amount !== undefined && fullyPaid) {
    before.paidAmount = entry.paidAmount;
    next.paidAmount = next.amount;
  }

  // O objetivo ligado anda pelo valor pago: sai com o valor de antes e volta
  // com o novo.
  await unsyncLinkedGoal(entry);
  Object.assign(entry, next);
  if (next.date) entry.date = new Date(`${next.date}T00:00:00.000Z`);
  entry.goalSynced = false;
  await entry.save();
  await syncReimbursement(entry, actor);
  await syncLinkedGoal(entry);

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'financeiro',
    item: entry,
    itemTitle: entry.description,
    details: 'Lançamento corrigido',
    team: actor.team,
  });

  const fresh = await FinanceEntry.findById(entry._id);
  const botAction = await recordBotAction(actor, { kind: 'updateFinanceEntry', itemType: 'FinanceEntry', item: fresh, before });
  await announceItemChanged(actor, { itemType: 'FinanceEntry', itemId: entry._id, change: 'updated' });
  return { entry: fresh, before, botAction };
}

module.exports = { updateFinanceEntry };
