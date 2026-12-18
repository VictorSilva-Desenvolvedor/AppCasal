// Regras do Financeiro que as ações e as rotas usam: mês fechado, objetivo
// ligado e reembolso da divisão. Saíram de controllers/financeEntryController.js
// e recebem a pessoa e o espaço do casal em vez do pedido da tela.
const FinanceEntry = require('../../models/FinanceEntry');
const FinanceMonth = require('../../models/FinanceMonth');
const FinanceGoal = require('../../models/FinanceGoal');
const Reimbursement = require('../../models/Reimbursement');
const { dayKeyFromDate } = require('../../utils/dayKey');
const { actionError } = require('./errors');

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_CLOSED = 'Este mês está finalizado — reabra o mês para editar lançamentos';

// Mês e ano de uma data de lançamento. As telas mandam "AAAA-MM-DD", que o
// banco grava como meia-noite UTC daquele dia: aí vale a parte UTC. Qualquer
// outra hora é lida pelo dia de São Paulo.
function monthOf(date) {
  if (typeof date === 'string' && DATE_ONLY.test(date)) {
    return { month: Number(date.slice(5, 7)), year: Number(date.slice(0, 4)) };
  }
  const d = new Date(date);
  const key =
    d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0
      ? d.toISOString().slice(0, 10)
      : dayKeyFromDate(d);
  return { month: Number(key.slice(5, 7)), year: Number(key.slice(0, 4)) };
}

async function isMonthClosed(date, team) {
  const { month, year } = monthOf(date);
  const record = await FinanceMonth.findOne({ month, year, team });
  return Boolean(record && record.status === 'fechado');
}

async function assertMonthOpen(date, team) {
  if (await isMonthClosed(date, team)) throw actionError(400, MONTH_CLOSED);
}

async function syncLinkedGoal(entry) {
  if (!entry.linkedGoal || entry.goalSynced) return;
  if (entry.paidAmount < entry.amount) return;

  const goalId = entry.linkedGoal._id || entry.linkedGoal;
  const goal = await FinanceGoal.findById(goalId);
  if (!goal) return;

  const goalUpdate = { currentAmount: goal.currentAmount + entry.paidAmount };
  if (goal.totalInstallments) {
    goalUpdate.paidInstallments = Math.min(goal.totalInstallments, goal.paidInstallments + 1);
  }
  await FinanceGoal.findByIdAndUpdate(goal._id, goalUpdate);
  await FinanceEntry.findByIdAndUpdate(entry._id, { goalSynced: true });
}

async function unsyncLinkedGoal(entry) {
  if (!entry.linkedGoal || !entry.goalSynced) return;

  const goalId = entry.linkedGoal._id || entry.linkedGoal;
  const goal = await FinanceGoal.findById(goalId);
  if (!goal) return;

  const goalUpdate = { currentAmount: Math.max(0, goal.currentAmount - entry.amount) };
  if (goal.totalInstallments) {
    goalUpdate.paidInstallments = Math.max(0, goal.paidInstallments - 1);
  }
  await FinanceGoal.findByIdAndUpdate(goal._id, goalUpdate);
  await FinanceEntry.findByIdAndUpdate(entry._id, { goalSynced: false });
}

async function syncReimbursement(entry, { userId, team }) {
  if (!entry.sharedWith || !entry.splitAmount) {
    await Reimbursement.deleteMany({ relatedEntry: entry._id });
    return;
  }

  await Reimbursement.findOneAndUpdate(
    { relatedEntry: entry._id },
    {
      owedBy: entry.sharedWith,
      owedTo: entry.paidBy,
      amount: entry.splitAmount,
      description: `Divisão de "${entry.description}"`,
      relatedEntry: entry._id,
      creator: userId,
      team,
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
}

// "R$ 54,90", para as frases do robô e as listas do desfazer.
function brl(value) {
  return `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
}

module.exports = {
  MONTH_CLOSED,
  monthOf,
  isMonthClosed,
  assertMonthOpen,
  syncLinkedGoal,
  unsyncLinkedGoal,
  syncReimbursement,
  brl,
};
