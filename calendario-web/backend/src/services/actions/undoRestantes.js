// O desfazer das ações da Entrega 2 (acoes-restantes). Mesmo molde de
// undoAction.js: cada tipo devolve a lista do que vai mudar e a função que
// aplica, ou a recusa com o motivo. "O que alguém já mexeu no app não se
// desfaz" vale em todos.
const VehiclePayment = require('../../models/VehiclePayment');
const Vehicle = require('../../models/Vehicle');
const FinanceEntry = require('../../models/FinanceEntry');
const Reimbursement = require('../../models/Reimbursement');
const { logActivity } = require('../activityLogger');
const { isMonthClosed, unsyncLinkedGoal, brl } = require('./financeRules');

const MONTH_CLOSED_REFUSAL = 'O mês deste lançamento já foi fechado no Financeiro; não dá para desfazer';

// "DD/MM" da data de um lançamento (gravada como meia-noite UTC do dia).
function entryDayLabel(date) {
  const iso = new Date(date).toISOString();
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

// Apaga um lançamento criado por uma ação, devolvendo o objetivo ligado.
async function removeEntry(entry, actor, details) {
  await unsyncLinkedGoal(entry);
  await FinanceEntry.deleteOne({ _id: entry._id });
  await Reimbursement.deleteMany({ relatedEntry: entry._id });
  await logActivity({
    actor: actor.userId,
    action: 'deleted',
    module: 'financeiro',
    itemTitle: entry.description,
    details,
    team: actor.team,
  });
}

function buildHandlers({ touchedSince, SOMEONE_CHANGED }) {
  return {
    async createFinanceEntry(action) {
      const entry = await FinanceEntry.findById(action.itemId);
      if (!entry) return { refusal: 'O lançamento já foi apagado' };
      if (touchedSince('FinanceEntry', action.after, entry)) return { refusal: SOMEONE_CHANGED.FinanceEntry };
      if (await isMonthClosed(entry.date, entry.team)) return { refusal: MONTH_CLOSED_REFUSAL };
      const what = entry.type === 'receita' ? 'a receita' : 'o gasto';
      return {
        changes: [`apaga ${what} ${entry.description} de ${brl(entry.amount)} de ${entryDayLabel(entry.date)}`],
        async apply(actor) {
          await removeEntry(entry, actor, 'Desfez o lançamento');
        },
      };
    },

    async payVehiclePayment(action) {
      const payment = await VehiclePayment.findById(action.itemId);
      if (!payment) return { refusal: 'A parcela já foi apagada' };
      if (touchedSince('VehiclePayment', action.after, payment)) return { refusal: SOMEONE_CHANGED.VehiclePayment };
      const before = action.before || {};
      const vehicle = await Vehicle.findById(payment.vehicle, 'name');
      const label = `${payment.description}${vehicle ? ` de ${vehicle.name}` : ''}`;
      const wasPaid = before.status === 'pago';
      const changes = wasPaid ? [] : [`a parcela ${label} volta a ficar pendente`];
      return {
        changes,
        async apply(actor) {
          payment.status = before.status || 'pendente';
          payment.paidAt = before.paidAt ? new Date(before.paidAt) : null;
          await payment.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'veiculo',
            item: payment,
            itemTitle: payment.description,
            details: 'Desfez: pagamento voltou a pendente',
            team: actor.team,
          });
        },
      };
    },
  };
}

module.exports = { buildHandlers, entryDayLabel, MONTH_CLOSED_REFUSAL };
