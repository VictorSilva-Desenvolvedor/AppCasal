// As linhas da tabela de execução do robô para as ações da Entrega 2
// (acoes-restantes). Mesmo molde de actionTable.js: `precheck` confere antes de
// gravar (devolve a frase de recusa ou null e pode completar `a.ids`) e `run`
// chama a função de services/actions/ e devolve a frase de resposta.
const Event = require('../../models/Event');
const Vehicle = require('../../models/Vehicle');
const VehiclePayment = require('../../models/VehiclePayment');
const FinanceEntry = require('../../models/FinanceEntry');
const { payVehiclePayment } = require('../actions/payVehiclePayment');
const { createFinanceEntry, expenseFromChat } = require('../actions/createFinanceEntry');
const { saveWatchlistItem, findSameTitle } = require('../actions/saveWatchlistItem');
const { updateEvent } = require('../actions/updateEvent');
const { deleteEvent } = require('../actions/deleteEvent');
const { skipEventDate } = require('../actions/skipEventDate');
const { createRecurringBill, payFinanceEntry, oldestOpenInSeries, monthlyDueDays } = require('../actions/recurringBill');
const { eventDayKey } = require('../../utils/recurrence');
const { addDaysToKey, dayOfWeekFromKey } = require('../../utils/dayKey');
const replies = require('./replies');

// A parcela pendente mais antiga do veículo.
function oldestPending(team, vehicleId) {
  return VehiclePayment.findOne({ team, vehicle: vehicleId, status: 'pendente' }).sort({ dueDate: 1 });
}

function ownerLine(a, { requesterId, nameOf }) {
  if (a.ids.onlyForBoth) return 'Agora é dos dois.';
  if (!a.ids.onlyForUserId) return null;
  return a.ids.onlyForUserId === requesterId ? 'Agora é só seu.' : `Agora é só de ${nameOf(a.ids.onlyForUserId)}.`;
}

const RESTANTES = {
  payVehiclePayment: {
    async precheck(a, { team }) {
      let vehicleId = a.ids.vehicleId;
      if (!vehicleId) {
        // Sem dizer o veículo: só vale se houver um só com parcela pendente
        // (com mais de um, receive.js já perguntou antes de chegar aqui).
        const vehicles = await VehiclePayment.distinct('vehicle', { team, status: 'pendente' });
        if (vehicles.length !== 1) return replies.refusal.noPendingPayment(null);
        vehicleId = String(vehicles[0]);
      }
      const vehicle = await Vehicle.findOne({ _id: vehicleId, team }, 'name');
      const payment = await oldestPending(team, vehicleId);
      if (!payment) return replies.refusal.noPendingPayment(vehicle && vehicle.name);
      a.ids.itemId = String(payment._id);
      a.ids.vehicleName = vehicle ? vehicle.name : '';
      return null;
    },
    async run(actor, a) {
      const { payment, before, botAction } = await payVehiclePayment(actor, { paymentId: a.ids.itemId });
      const finance = before.finance || {};
      let financeName = null;
      if (finance.link === 'marcou') financeName = (await FinanceEntry.findById(finance.entryId, 'description'))?.description;
      return {
        botAction,
        line: replies.done.payVehiclePayment({
          label: payment.description,
          vehicleName: a.ids.vehicleName,
          dueDate: payment.dueDate.toISOString().slice(0, 10),
          amount: payment.amount,
          finance: finance.link || (finance.reason === 'month-closed' ? 'fechado' : null),
          financeName,
        }),
      };
    },
  },

  createFinanceEntry: {
    async run(actor, a, { requesterId, nameOf, today }) {
      const date = a.date || today;
      const { entry, botAction } = await createFinanceEntry(
        actor,
        expenseFromChat({
          description: a.description,
          amount: Number(a.amount),
          category: a.ids.categoryId || null,
          paidBy: a.ids.paidByUserId || requesterId,
          date,
          type: a.entryType,
        })
      );
      const payer = a.ids.paidByUserId && a.ids.paidByUserId !== requesterId ? nameOf(a.ids.paidByUserId) : null;
      return {
        botAction,
        line: replies.done.createFinanceEntry({ description: entry.description, amount: entry.amount, date, today, payerName: payer, income: entry.type === 'receita' }),
      };
    },
  },

  saveWatchlistItem: {
    async precheck(a, { team }) {
      if (!a.title) return replies.refusal.unknown;
      const same = await findSameTitle(team, a.title);
      return same ? replies.refusal.alreadyInList(same.title) : null;
    },
    async run(actor, a) {
      const mediaType = a.mediaType || 'filme';
      const { item, botAction } = await saveWatchlistItem(actor, { title: a.title, type: mediaType }, { skipSameTitle: true, lookup: true });
      return { botAction, line: replies.done.saveWatchlistItem({ title: item.title, mediaType }) };
    },
  },

  updateEvent: {
    // Monta só o que muda. Compromisso que se repete: a hora muda em todas as
    // vezes; o dia só muda no semanal de um dia por semana (a série anda junto);
    // nos outros, a resposta manda usar o Calendário.
    async precheck(a, { team }) {
      const event = await Event.findOne({ _id: a.ids.itemId, team });
      if (!event) return replies.refusal.failed('corrigir compromisso', 'Evento não encontrado');
      const rule = event.recurrenceRule || {};
      const recurring = (rule.frequency || 'none') !== 'none';
      const occurrence = a.ids.day || eventDayKey(event.date);
      const changes = {};
      if (a.title && a.title !== event.title) changes.title = a.title;
      if (a.time !== undefined && a.time !== null && a.time !== (event.time || '')) changes.time = a.time;
      if (a.date && a.date !== occurrence) {
        if (!recurring) {
          changes.date = a.date;
        } else if (rule.frequency === 'weekly' && (rule.daysOfWeek || []).length <= 1) {
          const delta = dayOfWeekFromKey(a.date) - dayOfWeekFromKey(occurrence);
          changes.date = addDaysToKey(eventDayKey(event.date), delta);
          changes.recurrenceRule = { ...(rule.toObject ? rule.toObject() : rule), daysOfWeek: [dayOfWeekFromKey(a.date)] };
          a.ids.weekdayChanged = true;
        } else {
          return replies.refusal.recurringDay(event.title);
        }
      }
      if (a.ids.onlyForBoth) changes.onlyFor = null;
      else if (a.ids.onlyForUserId) changes.onlyFor = a.ids.onlyForUserId;
      if (!Object.keys(changes).length) return replies.refusal.nothingToChange(event.title);
      a.ids.changes = changes;
      a.ids.recurring = recurring;
      return null;
    },
    async run(actor, a, ctx) {
      const { event, botAction } = await updateEvent(actor, { eventId: a.ids.itemId, changes: a.ids.changes });
      const day = a.ids.recurring ? (a.ids.weekdayChanged ? a.date : a.ids.day) : eventDayKey(event.date);
      return {
        botAction,
        line: replies.done.updateEvent({
          title: event.title,
          date: day || eventDayKey(event.date),
          time: event.time || '',
          recurring: a.ids.recurring,
          weekdayChanged: Boolean(a.ids.weekdayChanged),
          ownerLine: ownerLine(a, ctx),
        }),
      };
    },
  },

  // `scope` vem da resposta à pergunta "só a próxima ou todas?" (receive.js):
  // 'next' pula só aquele dia; 'all' (ou compromisso que não se repete) apaga.
  deleteEvent: {
    async run(actor, a) {
      if (a.scope === 'next') {
        const { event, botAction } = await skipEventDate(actor, { eventId: a.ids.itemId, day: a.ids.day });
        return { botAction, line: replies.done.skipEventDate({ title: event.title, day: a.ids.day }) };
      }
      const { event, botAction } = await deleteEvent(actor, { eventId: a.ids.itemId });
      return {
        botAction,
        line: replies.done.deleteEvent({
          title: event.title,
          date: a.ids.day || eventDayKey(event.date),
          time: event.time || '',
          series: a.scope === 'all' || (event.recurrenceRule?.frequency || 'none') !== 'none',
        }),
      };
    },
  },

  createRecurringBill: {
    async run(actor, a) {
      const months = Number(a.months);
      const { root, botAction } = await createRecurringBill(actor, {
        description: a.description,
        amount: Number(a.amount),
        firstDay: a.date,
        months,
        category: a.ids.categoryId || null,
      });
      const days = monthlyDueDays(a.date, months);
      return {
        botAction,
        line: replies.done.createRecurringBill({
          description: root.description,
          amount: root.amount,
          months,
          firstDay: days[0],
          lastDay: days[days.length - 1],
        }),
      };
    },
  },

  payFinanceEntry: {
    async precheck(a, { team }) {
      const entry = await FinanceEntry.findOne({ _id: a.ids.itemId, team });
      if (!entry) return replies.refusal.failed('pagar conta', 'Lançamento não encontrado');
      const open = await oldestOpenInSeries(entry);
      if (!open) return replies.refusal.noOpenBill(entry.description);
      a.ids.itemId = String(open._id);
      return null;
    },
    async run(actor, a) {
      const { entry, botAction } = await payFinanceEntry(actor, { entryId: a.ids.itemId });
      return {
        botAction,
        line: replies.done.payFinanceEntry({
          description: entry.description,
          date: entry.date.toISOString().slice(0, 10),
          amount: entry.amount,
        }),
      };
    },
  },
};

module.exports = { RESTANTES };
