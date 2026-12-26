// O desfazer das ações de acoes-completas: corrigir e apagar tarefa e hábito,
// arquivar hábito, pausar, corrigir gasto, marcar visto, km e manutenção do
// veículo e configurações. Mesmo molde de undoAction.js: cada tipo devolve a
// lista do que vai mudar e a função que aplica, ou a recusa com o motivo. "O
// que alguém já mexeu no app não se desfaz" vale em todos.
const TaskItem = require('../../models/TaskItem');
const Habit = require('../../models/Habit');
const HabitCheckin = require('../../models/HabitCheckin');
const FinanceEntry = require('../../models/FinanceEntry');
const WatchlistItem = require('../../models/WatchlistItem');
const WatchlistRating = require('../../models/WatchlistRating');
const Vehicle = require('../../models/Vehicle');
const VehicleMaintenance = require('../../models/VehicleMaintenance');
const Settings = require('../../models/Settings');
const { logActivity } = require('../activityLogger');
const { isMonthClosed, unsyncLinkedGoal, syncLinkedGoal, syncReimbursement, brl } = require('./financeRules');
const { MONTH_CLOSED_REFUSAL, entryDayLabel } = require('./undoRestantes');

const MODELS = { TaskItem, Habit };

function shortDate(dayKey) {
  return `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
}

// Sem os campos que o banco põe sozinho: é o que volta com Model.create.
function restorable(copy) {
  const { __v, ...fields } = copy;
  return fields;
}

const PERIOD_WORDS = { manha: 'manhã', tarde: 'tarde', noite: 'noite', 'dia-todo': 'o dia todo' };
const KIND_WORDS = { diaria: 'diária', semanal: 'semanal', mensal: 'mensal', unica: 'única' };

function buildHandlers({ touchedSince, SOMEONE_CHANGED }) {
  return {
    async updateTask(action) {
      const task = await TaskItem.findById(action.itemId);
      if (!task) return { refusal: 'A tarefa já foi apagada' };
      if (touchedSince('TaskItem', action.after, task)) return { refusal: SOMEONE_CHANGED.TaskItem };
      const before = action.before || {};
      const changes = [];
      if (before.title !== undefined) changes.push(`o título volta a ser ${before.title}`);
      if (before.kind !== undefined) changes.push(`${task.title} volta a ser ${KIND_WORDS[before.kind] || before.kind}`);
      if (before.period !== undefined && before.kind === undefined) changes.push(`${task.title} volta para ${PERIOD_WORDS[before.period] || before.period}`);
      if (before.belongsTo !== undefined) changes.push(`${task.title} volta para a lista de antes`);
      if (!changes.length) changes.push(`${task.title} volta a ser como era`);
      return {
        changes,
        async apply(actor) {
          Object.assign(task, before);
          await task.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'tarefa',
            item: task,
            itemTitle: task.title,
            details: 'Desfez a correção da tarefa',
            team: actor.team,
          });
        },
      };
    },

    async deleteTask(action) {
      const copy = action.before;
      if (!copy) return { refusal: 'Não há cópia da tarefa apagada' };
      if (await TaskItem.exists({ _id: action.itemId })) return { refusal: 'A tarefa já existe de novo' };
      return {
        changes: [`a tarefa ${copy.title} volta para a lista`],
        async apply(actor) {
          const task = await TaskItem.create(restorable(copy));
          await logActivity({
            actor: actor.userId,
            action: 'created',
            module: 'tarefa',
            item: task,
            itemTitle: task.title,
            details: 'Desfez a exclusão da tarefa',
            team: actor.team,
          });
        },
      };
    },

    async updateHabit(action) {
      const habit = await Habit.findById(action.itemId);
      if (!habit) return { refusal: 'O hábito já foi apagado' };
      if (touchedSince('Habit', action.after, habit)) return { refusal: SOMEONE_CHANGED.Habit };
      const before = action.before || {};
      const changes = [];
      if (before.name !== undefined) changes.push(`o nome volta a ser ${before.name}`);
      if (before.frequency !== undefined) changes.push(`${before.name || habit.name} volta aos dias de antes`);
      if (before.targetValue !== undefined) changes.push(`a meta de ${before.name || habit.name} volta a ser ${before.targetValue}`);
      return {
        changes,
        async apply(actor) {
          Object.assign(habit, before);
          await habit.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'habito',
            item: habit,
            itemTitle: habit.name,
            details: 'Desfez a correção do hábito',
            team: actor.team,
          });
        },
      };
    },

    async archiveHabit(action) {
      const habit = await Habit.findById(action.itemId);
      if (!habit) return { refusal: 'O hábito já foi apagado' };
      if (touchedSince('Habit', action.after, habit)) return { refusal: SOMEONE_CHANGED.Habit };
      return {
        changes: [`o hábito ${habit.name} volta a ficar ativo`],
        async apply(actor) {
          habit.active = true;
          await habit.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'habito',
            item: habit,
            itemTitle: habit.name,
            details: 'Desfez o arquivamento do hábito',
            team: actor.team,
          });
        },
      };
    },

    async deleteHabit(action) {
      const copy = action.before && action.before.habit;
      if (!copy) return { refusal: 'Não há cópia do hábito apagado' };
      if (await Habit.exists({ _id: action.itemId })) return { refusal: 'O hábito já existe de novo' };
      const checkins = action.before.checkins || [];
      const marks = checkins.length ? ` com ${checkins.length === 1 ? 'a marcação' : `as ${checkins.length} marcações`}` : '';
      return {
        changes: [`o hábito ${copy.name} volta${marks}`],
        async apply(actor) {
          const habit = await Habit.create(restorable(copy));
          if (checkins.length) {
            // Marcação que alguém refez no meio tempo não duplica.
            const taken = new Set((await HabitCheckin.find({ _id: { $in: checkins.map((c) => c._id) } }, '_id')).map((c) => String(c._id)));
            const missing = checkins.filter((c) => !taken.has(String(c._id))).map(restorable);
            if (missing.length) await HabitCheckin.insertMany(missing);
          }
          await logActivity({
            actor: actor.userId,
            action: 'created',
            module: 'habito',
            item: habit,
            itemTitle: habit.name,
            details: 'Desfez a exclusão do hábito',
            team: actor.team,
          });
        },
      };
    },

    async pauseItem(action) {
      const Model = MODELS[action.itemType];
      const item = Model ? await Model.findById(action.itemId) : null;
      if (!item) return { refusal: action.itemType === 'Habit' ? 'O hábito já foi apagado' : 'A tarefa já foi apagada' };
      const { pauseId, from, to } = action.before || {};
      if (!item.pauses.id(pauseId)) return { refusal: 'Essa pausa já foi tirada' };
      const title = item.name || item.title;
      return {
        changes: [`${title} volta a valer de ${shortDate(from)} a ${shortDate(to)}`],
        async apply(actor) {
          const { unpauseItem } = require('./pauseItem');
          await unpauseItem(actor, { itemType: action.itemType, itemId: item._id, pauseId });
        },
      };
    },

    async updateFinanceEntry(action) {
      const entry = await FinanceEntry.findById(action.itemId);
      if (!entry) return { refusal: 'O lançamento já foi apagado' };
      if (touchedSince('FinanceEntry', action.after, entry)) return { refusal: SOMEONE_CHANGED.FinanceEntry };
      const before = action.before || {};
      if (await isMonthClosed(entry.date, entry.team)) return { refusal: MONTH_CLOSED_REFUSAL };
      if (before.date && (await isMonthClosed(before.date, entry.team))) return { refusal: MONTH_CLOSED_REFUSAL };
      const changes = [];
      if (before.amount !== undefined) changes.push(`${entry.description} volta a ${brl(before.amount)}`);
      if (before.description !== undefined) changes.push(`a descrição volta a ser ${before.description}`);
      if (before.date !== undefined) changes.push(`${before.description || entry.description} volta para ${entryDayLabel(before.date)}`);
      if (before.category !== undefined) changes.push(`${entry.description} volta à categoria de antes`);
      if (before.paidBy !== undefined) changes.push(`${entry.description} volta a ser pago por quem era`);
      return {
        changes,
        async apply(actor) {
          await unsyncLinkedGoal(entry);
          const fresh = await FinanceEntry.findById(entry._id);
          for (const [key, value] of Object.entries(before)) fresh[key] = key === 'date' ? new Date(value) : value;
          fresh.goalSynced = false;
          await fresh.save();
          await syncReimbursement(fresh, actor);
          await syncLinkedGoal(fresh);
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'financeiro',
            item: fresh,
            itemTitle: fresh.description,
            details: 'Desfez a correção do lançamento',
            team: actor.team,
          });
        },
      };
    },

    async markWatched(action) {
      const item = await WatchlistItem.findById(action.itemId);
      if (!item) return { refusal: 'O item já foi tirado da lista' };
      if (touchedSince('WatchlistItem', action.after, item)) return { refusal: SOMEONE_CHANGED.WatchlistItem };
      if (await WatchlistRating.exists({ item: item._id })) return { refusal: `${item.title} já tem nota; não dá para desfazer` };
      return {
        changes: [`${item.title} volta para a lista do que falta ver`],
        async apply(actor) {
          item.status = (action.before && action.before.status) || 'quero_ver';
          await item.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'watchlist',
            item,
            itemTitle: item.title,
            details: 'Desfez: voltou para a lista',
            team: actor.team,
          });
        },
      };
    },

    async updateOdometer(action) {
      const vehicle = await Vehicle.findById(action.itemId);
      if (!vehicle) return { refusal: 'O veículo já foi apagado' };
      if (touchedSince('Vehicle', action.after, vehicle)) return { refusal: SOMEONE_CHANGED.Vehicle };
      const previous = action.before.currentOdometer;
      return {
        changes: [`o km de ${vehicle.name} volta a ${previous}`],
        async apply(actor) {
          vehicle.currentOdometer = previous;
          if (vehicle.odometerHistory[0] && vehicle.odometerHistory[0].value === previous) vehicle.odometerHistory.shift();
          await vehicle.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'veiculo',
            item: vehicle,
            itemTitle: vehicle.name,
            details: 'Desfez a mudança de km',
            team: actor.team,
          });
        },
      };
    },

    async registerMaintenance(action) {
      const item = await VehicleMaintenance.findById(action.itemId);
      if (!item) return { refusal: 'A manutenção já foi apagada' };
      if (touchedSince('VehicleMaintenance', action.after, item)) return { refusal: SOMEONE_CHANGED.VehicleMaintenance };
      const before = action.before || {};
      const vehicle = await Vehicle.findById(item.vehicle);
      if (before.odometer && vehicle && vehicle.currentOdometer !== before.odometer.to) {
        return { refusal: SOMEONE_CHANGED.Vehicle };
      }
      const next = before.nextId ? await VehicleMaintenance.findById(before.nextId) : null;
      if (next && next.status !== 'pendente') return { refusal: 'A próxima desta manutenção já foi feita; não dá para desfazer' };
      const changes = [before.mode === 'created' ? `apaga a manutenção ${item.title}` : `a manutenção ${item.title} volta a ficar pendente`];
      if (before.odometer && vehicle) changes.push(`o km de ${vehicle.name} volta a ${before.odometer.from}`);
      return {
        changes,
        async apply(actor) {
          if (before.mode === 'created') {
            await VehicleMaintenance.deleteOne({ _id: item._id });
          } else {
            Object.assign(item, before.previous || { status: 'pendente', completedAt: null, completedOdometer: null });
            await item.save();
          }
          if (next) await VehicleMaintenance.deleteOne({ _id: next._id });
          if (before.odometer && vehicle) {
            vehicle.currentOdometer = before.odometer.from;
            if (vehicle.odometerHistory[0] && vehicle.odometerHistory[0].value === before.odometer.from) vehicle.odometerHistory.shift();
            await vehicle.save();
          }
          await logActivity({
            actor: actor.userId,
            action: before.mode === 'created' ? 'deleted' : 'updated',
            module: 'veiculo',
            itemTitle: item.title,
            details: 'Desfez a manutenção',
            team: actor.team,
          });
        },
      };
    },

    // Configurações: só voltam se ninguém mexeu nelas depois.
    async updateNoticeSettings(action) {
      const settings = await Settings.findById(action.itemId);
      if (!settings) return { refusal: 'As configurações não existem mais' };
      const after = action.after || {};
      const now = settings.toObject();
      const same = (key) => JSON.stringify(after[key] ?? null) === JSON.stringify(now[key] ?? null);
      const notifyNow = { ...(now.notify || {}) };
      const notifyAfter = { ...(after.notify || {}) };
      delete notifyNow.savedAt;
      delete notifyAfter.savedAt;
      const touched = !['quietEnabled', 'quietStart', 'quietEnd'].every(same) || JSON.stringify(notifyNow) !== JSON.stringify(notifyAfter);
      if (touched) return { refusal: SOMEONE_CHANGED.Settings };
      return {
        changes: ['os avisos voltam a ser como eram'],
        async apply() {
          const { restoreNoticeSettings } = require('./settingsChange');
          await restoreNoticeSettings(settings.user, action.before);
        },
      };
    },

    async updateAppearance(action) {
      const settings = await Settings.findById(action.itemId);
      if (!settings) return { refusal: 'As configurações não existem mais' };
      const before = action.before || {};
      const after = action.after || {};
      if (Object.keys(before).some((key) => settings[key] !== after[key])) return { refusal: SOMEONE_CHANGED.Settings };
      return {
        changes: ['a aparência volta a ser como era'],
        async apply() {
          Object.assign(settings, before);
          await settings.save();
        },
      };
    },
  };
}

module.exports = { buildHandlers };
