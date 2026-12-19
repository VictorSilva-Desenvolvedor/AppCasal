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
const Event = require('../../models/Event');
const User = require('../../models/User');
const EmotionEntry = require('../../models/EmotionEntry');
const { logActivity } = require('../activityLogger');
const { dayOfWeekFromKey } = require('../../utils/dayKey');

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// "terça, 22/12, às 9h" (o dia é o gravado: meia-noite UTC do dia escolhido).
function eventWhen(date, time) {
  const key = new Date(date).toISOString().slice(0, 10);
  const day = `${WEEKDAYS[dayOfWeekFromKey(key)]}, ${key.slice(8, 10)}/${key.slice(5, 7)}`;
  if (!time) return day;
  const [h, m] = time.split(':');
  return `${day}, às ${Number(h)}h${m === '00' ? '' : m}`;
}
const { isMonthClosed, unsyncLinkedGoal, brl } = require('./financeRules');

const MONTH_CLOSED_REFUSAL = 'O mês deste lançamento já foi fechado no Financeiro; não dá para desfazer';

// "DD/MM" da data de um lançamento (gravada como meia-noite UTC do dia).
function entryDayLabel(date) {
  const iso = new Date(date).toISOString();
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

// "DD/MM" de um dia "AAAA-MM-DD".
function entryDayKeyLabel(dayKey) {
  return `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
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
    async createRecurringBill(action) {
      const ids = (action.before && action.before.seriesIds) || [String(action.itemId)];
      const entries = await FinanceEntry.find({ _id: { $in: ids } }).sort({ date: 1 });
      if (!entries.length) return { refusal: 'A conta já foi apagada' };
      if (entries.some((e) => (e.paidAmount || 0) > 0)) {
        return { refusal: 'Uma das parcelas desta conta já foi paga; não dá para desfazer' };
      }
      const root = entries.find((e) => String(e._id) === String(action.itemId));
      if (root && touchedSince('FinanceEntry', action.after, root)) return { refusal: SOMEONE_CHANGED.FinanceEntry };
      for (const e of entries) {
        if (await isMonthClosed(e.date, e.team)) return { refusal: MONTH_CLOSED_REFUSAL };
      }
      const first = entries[0];
      return {
        changes: [
          `apaga a conta ${first.description} (${entries.length} ${entries.length === 1 ? 'mês' : 'meses'} de ${brl(first.amount)}) do Financeiro`,
        ],
        async apply(actor) {
          await FinanceEntry.deleteMany({ _id: { $in: entries.map((e) => e._id) } });
          await logActivity({
            actor: actor.userId,
            action: 'deleted',
            module: 'financeiro',
            itemTitle: first.description,
            details: 'Desfez a conta que se repete',
            team: actor.team,
          });
        },
      };
    },

    async payFinanceEntry(action) {
      const entry = await FinanceEntry.findById(action.itemId);
      if (!entry) return { refusal: 'O lançamento já foi apagado' };
      if (touchedSince('FinanceEntry', action.after, entry)) return { refusal: SOMEONE_CHANGED.FinanceEntry };
      if (await isMonthClosed(entry.date, entry.team)) return { refusal: MONTH_CLOSED_REFUSAL };
      const before = action.before || {};
      return {
        changes: [`${entry.description} de ${entryDayLabel(entry.date)} volta a ficar em aberto no Financeiro`],
        async apply(actor) {
          await unsyncLinkedGoal(entry);
          entry.paidAmount = before.paidAmount || 0;
          entry.paidAt = before.paidAt ? new Date(before.paidAt) : null;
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

    async skipEventDate(action) {
      const event = await Event.findById(action.itemId);
      if (!event) return { refusal: 'O compromisso já foi apagado' };
      if (touchedSince('Event', action.after, event)) return { refusal: SOMEONE_CHANGED.Event };
      const { day, added } = action.before || {};
      const changes = added ? [`${event.title} volta a acontecer em ${day.slice(8, 10)}/${day.slice(5, 7)}`] : [];
      return {
        changes,
        async apply(actor) {
          if (!added) return;
          await Event.updateOne({ _id: event._id }, { $pull: { skippedDates: day } });
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            item: event,
            details: 'Desfez o dia pulado',
            team: actor.team,
          });
        },
      };
    },

    async deleteEvent(action) {
      const copy = action.before;
      if (!copy) return { refusal: 'Não há cópia do compromisso apagado' };
      if (await Event.exists({ _id: action.itemId })) return { refusal: 'O compromisso já existe de novo' };
      return {
        changes: [`recria o compromisso ${copy.title} de ${eventWhen(copy.date, copy.time)}`],
        async apply(actor) {
          // Mesmo identificador: é o que agenda-google espera (reativar o
          // mesmo evento, não criar outro). Convites não voltam: saíram do app.
          const { __v, ...fields } = copy;
          const event = await Event.create(fields);
          await logActivity({
            actor: actor.userId,
            action: 'created',
            item: event,
            details: 'Desfez a exclusão do evento',
            team: actor.team,
          });
        },
      };
    },

    async updateEvent(action) {
      const event = await Event.findById(action.itemId);
      if (!event) return { refusal: 'O compromisso já foi apagado' };
      if (touchedSince('Event', action.after, event)) return { refusal: SOMEONE_CHANGED.Event };
      const before = action.before || {};
      const keys = Object.keys(before);
      const changes = [];
      if (keys.includes('date') || keys.includes('time')) {
        const date = keys.includes('date') ? before.date : event.date;
        const time = keys.includes('time') ? before.time : event.time;
        changes.push(`${before.title || event.title} volta para ${eventWhen(date, time)}`);
      }
      if (keys.includes('title')) changes.push(`o título volta a ser ${before.title}`);
      if (keys.includes('onlyFor')) {
        const owner = before.onlyFor ? await User.findById(before.onlyFor, 'name') : null;
        changes.push(`${event.title} volta a ser ${owner ? `só de ${owner.name}` : 'dos dois'}`);
      }
      if (!changes.length) changes.push(`${event.title} volta a ser como era`);
      return {
        changes,
        async apply(actor) {
          await Event.updateOne({ _id: event._id }, { $set: before }, { runValidators: true });
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            item: event,
            details: 'Desfez a correção do evento',
            team: actor.team,
          });
        },
      };
    },

    // Registro de emoção: o desfazer apaga. Como na tela, só a própria pessoa
    // apaga o registro dela (o par não desfaz o humor do outro).
    async createEmotionEntry(action, actor) {
      const entry = await EmotionEntry.findById(action.itemId);
      if (!entry) return { refusal: 'O registro de emoção já foi apagado' };
      if (actor && String(entry.user) !== String(actor.userId)) {
        return { refusal: 'Só quem registrou a emoção pode desfazer' };
      }
      if (touchedSince('EmotionEntry', action.after, entry)) return { refusal: SOMEONE_CHANGED.EmotionEntry };
      return {
        changes: [`apaga o registro de emoção de ${entryDayKeyLabel(entry.day)}`],
        async apply(who) {
          await EmotionEntry.deleteOne({ _id: entry._id });
          await logActivity({
            actor: who.userId,
            action: 'deleted',
            module: 'emocao',
            itemTitle: 'um registro de emoção',
            details: 'Desfez o registro de emoção',
            team: who.team,
          });
        },
      };
    },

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

module.exports = { buildHandlers, eventWhen, entryDayLabel, MONTH_CLOSED_REFUSAL };
