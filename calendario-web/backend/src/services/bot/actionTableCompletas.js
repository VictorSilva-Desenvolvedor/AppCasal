// As linhas da tabela de execução do robô para acoes-completas: corrigir e
// apagar tarefa e hábito, arquivar hábito, pausar, corrigir gasto, marcar
// visto, km e manutenção do veículo e configurações. Mesmo molde de
// actionTable.js: `precheck` confere antes de gravar e `run` chama a função de
// services/actions/ e devolve a frase de resposta.
const FinanceCategory = require('../../models/FinanceCategory');
const { updateTask, deleteTask } = require('../actions/taskEdit');
const { updateHabit, archiveHabit, deleteHabit } = require('../actions/habitEdit');
const { pauseItem } = require('../actions/pauseItem');
const { updateFinanceEntry } = require('../actions/updateFinanceEntry');
const { markWatched } = require('../actions/markWatched');
const { updateOdometer, registerMaintenance } = require('../actions/vehicleUpkeep');
const { updateNoticeSettings, updateAppearance } = require('../actions/settingsChange');
const { addDaysToKey, mondayStartKey, zonedDateTime } = require('../../utils/dayKey');
const replies = require('./replies');

const THEME = { claro: 'light', escuro: 'dark' };

// "Sem terapia essa semana" numa rotina (ou no hábito ou na tarefa dela):
// pula cada semana do trecho, pelo pulo que a rotina já tem.
async function pauseRoutine(actor, a, { today }) {
  const { skipRoutineWeek, weekLabel } = require('../actions/routine');
  const routineId = a.ids.model === 'Routine' ? a.ids.itemId : a.ids.routineId;
  const actions = [];
  const lines = [];
  for (let week = mondayStartKey(a.date); week <= a.until; week = addDaysToKey(week, 7)) {
    const { routine, botAction } = await skipRoutineWeek(actor, { routineId, day: week < a.date ? a.date : week }, { now: zonedDateTime(today, '12:00') });
    actions.push(botAction);
    lines.push(replies.done.skipRoutineWeek({ title: routine.name, week: weekLabel(week) }));
  }
  return { botAction: actions[0], moreBotActions: actions.slice(1), line: lines.join(' ') };
}

const COMPLETAS = {
  updateTask: {
    // Nada muda de verdade (a lista de tarefas por período repete o que já
    // está): responde que já estava assim, em vez de erro.
    async precheck(a) {
      const TaskItem = require('../../models/TaskItem');
      const task = await TaskItem.findById(a.ids.itemId).select('title kind period belongsTo').lean();
      if (!task) return null;
      const same =
        (!a.title || a.title.trim() === task.title) &&
        (!a.taskKind || a.taskKind === task.kind) &&
        (!a.period || a.period === (task.period || 'dia-todo')) &&
        (!a.ids.ownerUserId || String(a.ids.ownerUserId) === String(task.belongsTo));
      return same ? replies.refusal.taskUnchanged(task.title) : null;
    },
    async run(actor, a, { requesterId, nameOf }) {
      const changes = {};
      if (a.title) changes.title = a.title;
      if (a.taskKind) changes.kind = a.taskKind;
      if (a.period) changes.period = a.period;
      if (a.ids.ownerUserId) changes.belongsTo = a.ids.ownerUserId;
      const { task, before, botAction } = await updateTask(actor, { taskId: a.ids.itemId, changes });
      const said = {};
      if (before.title !== undefined) said.title = task.title;
      if (before.kind !== undefined) said.kind = task.kind;
      if (before.period !== undefined) said.period = task.period;
      if (before.belongsTo !== undefined) {
        const owner = String(task.belongsTo._id || task.belongsTo);
        said.owner = owner === requesterId ? null : nameOf(owner);
      }
      return { botAction, line: replies.done.updateTask({ title: before.title || task.title, changes: said }) };
    },
  },

  deleteTask: {
    async run(actor, a) {
      const { task, botAction } = await deleteTask(actor, { taskId: a.ids.itemId });
      return { botAction, line: replies.done.deleteTask({ title: task.title }) };
    },
  },

  updateHabit: {
    async run(actor, a) {
      const changes = {};
      if (a.title) changes.name = a.title;
      if (a.daysOfWeek !== undefined) changes.daysOfWeek = a.daysOfWeek;
      if (a.quantity !== undefined) changes.targetValue = Number(a.quantity);
      const { habit, before, botAction } = await updateHabit(actor, { habitId: a.ids.itemId, changes });
      const said = {};
      if (before.name !== undefined) said.name = habit.name;
      if (before.frequency !== undefined) said.daysOfWeek = habit.frequency.kind === 'dias_semana' ? habit.frequency.daysOfWeek : [];
      if (before.targetValue !== undefined) {
        said.targetValue = habit.targetValue;
        said.unit = habit.unit;
      }
      return { botAction, line: replies.done.updateHabit({ title: before.name || habit.name, changes: said }) };
    },
  },

  archiveHabit: {
    async run(actor, a) {
      const { habit, botAction } = await archiveHabit(actor, { habitId: a.ids.itemId });
      return { botAction, line: replies.done.archiveHabit({ title: habit.name }) };
    },
  },

  deleteHabit: {
    async run(actor, a) {
      const { habit, checkins, botAction } = await deleteHabit(actor, { habitId: a.ids.itemId });
      return { botAction, line: replies.done.deleteHabit({ title: habit.name, checkins }) };
    },
  },

  pauseItem: {
    async run(actor, a, ctx) {
      if (a.ids.model === 'Routine' || a.ids.routineId) return pauseRoutine(actor, a, ctx);
      const { item, pause, botAction } = await pauseItem(
        actor,
        { itemType: a.ids.model, itemId: a.ids.itemId, from: a.date, to: a.until },
        { now: ctx.now }
      );
      return {
        botAction,
        line: replies.done.pauseItem({ title: item.name || item.title, kind: a.ids.model, from: pause.from, to: pause.to, today: ctx.today }),
      };
    },
  },

  updateFinanceEntry: {
    async run(actor, a, { requesterId, nameOf }) {
      const changes = {};
      if (a.amount !== undefined) changes.amount = Number(a.amount);
      if (a.description) changes.description = a.description;
      if (a.date) changes.date = a.date;
      if (a.ids.categoryId) changes.category = a.ids.categoryId;
      if (a.ids.paidByUserId) changes.paidBy = a.ids.paidByUserId;
      const { entry, before, botAction } = await updateFinanceEntry(actor, { entryId: a.ids.itemId, changes });
      const said = {};
      if (before.amount !== undefined) said.amount = entry.amount;
      if (before.description !== undefined) said.description = entry.description;
      if (before.date !== undefined) said.date = entry.date.toISOString().slice(0, 10);
      if (before.category !== undefined) said.category = entry.category ? (await FinanceCategory.findById(entry.category, 'name'))?.name : 'nenhuma';
      if (before.paidBy !== undefined) said.payer = String(entry.paidBy) === requesterId ? null : nameOf(entry.paidBy);
      return { botAction, line: replies.done.updateFinanceEntry({ title: before.description || entry.description, changes: said }) };
    },
  },

  markWatched: {
    async run(actor, a) {
      const { item, botAction } = await markWatched(actor, { itemId: a.ids.itemId });
      return { botAction, line: replies.done.markWatched({ title: item.title }) };
    },
  },

  updateOdometer: {
    async run(actor, a) {
      const { vehicle, botAction } = await updateOdometer(actor, { vehicleId: a.ids.itemId, km: a.odometer });
      return { botAction, line: replies.done.updateOdometer({ vehicleName: vehicle.name, odometer: vehicle.currentOdometer }) };
    },
  },

  registerMaintenance: {
    async run(actor, a, { now }) {
      const out = await registerMaintenance(
        actor,
        { vehicleId: a.ids.itemId, title: a.title, cost: a.amount ?? null, km: a.odometer ?? null, day: a.date || null },
        { now }
      );
      const m = out.maintenance;
      return {
        botAction: out.botAction,
        line: replies.done.registerMaintenance({
          title: m.title,
          vehicleName: out.vehicle.name,
          completedExisting: out.completedExisting,
          cost: m.cost,
          odometer: m.completedOdometer,
          odometerRaised: Boolean(out.before.odometer),
        }),
      };
    },
  },

  // A pessoa muda os próprios avisos e a própria aparência.
  updateNoticeSettings: {
    async run(actor, a) {
      const { changed, botAction } = await updateNoticeSettings(actor, {
        family: a.noticeFamily,
        enabled: a.enabled,
        level: a.noticeLevel,
        tone: a.tone,
        quietEnabled: a.quietEnabled,
        quietStart: a.quietStart,
        quietEnd: a.quietEnd,
      });
      return { botAction, line: replies.done.updateNoticeSettings({ changed }) };
    },
  },

  updateAppearance: {
    async run(actor, a) {
      const { settings, before, botAction } = await updateAppearance(actor, {
        theme: a.themeMode ? THEME[a.themeMode] : undefined,
        colorTheme: a.colorTheme,
      });
      return {
        botAction,
        line: replies.done.updateAppearance({
          theme: before.theme !== undefined ? settings.theme : null,
          colorTheme: before.colorTheme !== undefined ? settings.colorTheme : null,
        }),
      };
    },
  },
};

module.exports = { COMPLETAS };
