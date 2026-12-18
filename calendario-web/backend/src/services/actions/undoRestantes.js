// O desfazer das ações da Entrega 2 (acoes-restantes). Mesmo molde de
// undoAction.js: cada tipo devolve a lista do que vai mudar e a função que
// aplica, ou a recusa com o motivo. "O que alguém já mexeu no app não se
// desfaz" vale em todos.
const VehiclePayment = require('../../models/VehiclePayment');
const Vehicle = require('../../models/Vehicle');
const FinanceEntry = require('../../models/FinanceEntry');
const Reimbursement = require('../../models/Reimbursement');
const WatchlistItem = require('../../models/WatchlistItem');
const WatchlistRating = require('../../models/WatchlistRating');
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
    async saveWatchlistItem(action) {
      const item = await WatchlistItem.findById(action.itemId);
      if (!item) return { refusal: 'O item já foi tirado da lista' };
      if (await WatchlistRating.exists({ item: item._id })) return { refusal: `${item.title} já tem nota; não dá para desfazer` };
      if (touchedSince('WatchlistItem', action.after, item)) return { refusal: SOMEONE_CHANGED.WatchlistItem };
      return {
        changes: [`tira ${item.title} da lista de filmes e séries`],
        async apply(actor) {
          await WatchlistItem.deleteOne({ _id: item._id });
          await logActivity({
            actor: actor.userId,
            action: 'deleted',
            module: 'watchlist',
            itemTitle: item.title,
            details: 'Desfez a inclusão na lista',
            team: actor.team,
          });
        },
      };
    },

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

      // O lado do Financeiro, quando a parcela mexeu lá.
      const finance = before.finance || {};
      let entry = null;
      if (finance.link) {
        entry = await FinanceEntry.findById(finance.entryId);
        if (entry) {
          if (touchedSince('FinanceEntry', finance.after, entry)) {
            return { refusal: 'Alguém já mexeu no lançamento do Financeiro depois; não dá para desfazer' };
          }
          if (await isMonthClosed(entry.date, entry.team)) return { refusal: MONTH_CLOSED_REFUSAL };
          changes.push(
            finance.link === 'lancou'
              ? `apaga o gasto ${entry.description} de ${brl(entry.amount)} de ${entryDayLabel(entry.date)} no Financeiro`
              : `a despesa ${entry.description} volta a ficar em aberto no Financeiro`
          );
        }
      }

      return {
        changes,
        async apply(actor) {
          payment.status = before.status || 'pendente';
          payment.paidAt = before.paidAt ? new Date(before.paidAt) : null;
          payment.financeEntry = before.financeEntry || null;
          payment.financeLink = before.financeLink || null;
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
          if (!entry) return;
          if (finance.link === 'lancou') {
            await removeEntry(entry, actor, 'Desfez o lançamento da parcela de veículo');
            return;
          }
          const previous = finance.previous || {};
          await unsyncLinkedGoal(entry);
          entry.paidAmount = previous.paidAmount || 0;
          entry.paidAt = previous.paidAt ? new Date(previous.paidAt) : null;
          await entry.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'financeiro',
            item: entry,
            itemTitle: entry.description,
            details: 'Desfez: voltou a ficar em aberto',
            team: actor.team,
          });
        },
      };
    },
  };
}

module.exports = { buildHandlers, entryDayLabel, MONTH_CLOSED_REFUSAL };
