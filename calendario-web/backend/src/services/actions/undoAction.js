const mongoose = require('mongoose');
const BotAction = require('../../models/BotAction');
const Event = require('../../models/Event');
const TaskItem = require('../../models/TaskItem');
const HabitCheckin = require('../../models/HabitCheckin');
const Habit = require('../../models/Habit');
const { logActivity } = require('../activityLogger');
const { todayKeyInTimezone } = require('../../utils/dayKey');
const { announceItemChanged } = require('./announce');

// Prazo do desfazer direto, contado da hora da ação. Depois dele ainda dá para
// desfazer, mas só com a confirmação de quem pede, depois de ver o que vai mudar.
// É o único lugar desse número: baixar para 1 dia é trocar o 3 por 1.
const UNDO_DIRECT_DAYS = 3;
const UNDO_DIRECT_MS = UNDO_DIRECT_DAYS * 24 * 60 * 60 * 1000;

// "DD/MM" de um compromisso. As datas de compromisso são gravadas como meia-noite
// UTC do dia escolhido, então o dia certo é o da parte UTC.
function eventDayLabel(date) {
  const iso = new Date(date).toISOString();
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function dayKeyLabel(dayKey) {
  return `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
}

function refused(reason) {
  return { status: 'refused', reason };
}

// "O que alguém já mexeu no app não se desfaz." A foto de depois (BotAction.after)
// é comparada com o item de agora, campo a campo, nos campos que uma pessoa
// muda. Não se usa a data da última alteração: a virada da meia-noite
// (taskItemResetService) mexe nela em toda tarefa diária sem ninguém ter tocado.
const WATCHED_FIELDS = {
  Event: [
    'title',
    'description',
    'date',
    'time',
    'attachments',
    'recurrenceRule',
    'category',
    'color',
    'reminderOffsets',
    'hideWhenPast',
    'onlyFor',
  ],
  TaskItem: ['title', 'kind', 'period', 'belongsTo', 'completed'],
  HabitCheckin: ['habit', 'user', 'day', 'note', 'emoji', 'subtask', 'value', 'reactions'],
  VehiclePayment: ['description', 'category', 'amount', 'dueDate', 'status', 'paidAt'],
  FinanceEntry: [
    'type',
    'description',
    'amount',
    'category',
    'date',
    'paidAmount',
    'nature',
    'wishType',
    'linkedGoal',
    'sharedWith',
    'splitAmount',
  ],
  WatchlistItem: ['title', 'type', 'status', 'note'],
  Routine: ['name', 'daysOfWeek', 'time', 'owner', 'skippedWeeks', 'event', 'archived'],
  Habit: ['name', 'type', 'owner', 'frequency', 'active', 'targetValue'],
  Vehicle: ['name', 'currentOdometer', 'archived'],
  VehicleMaintenance: ['title', 'category', 'status', 'dueDate', 'dueOdometer', 'completedAt', 'completedOdometer', 'cost'],
  EmotionEntry: ['day', 'period', 'emotion', 'intensity', 'note', 'reasons', 'reasonOther', 'helpText'],
};

function fieldValue(value) {
  return JSON.stringify(value === undefined ? null : value);
}

function touchedSince(itemType, after, current) {
  if (!after) return false;
  const now = current.toObject({ depopulate: true });
  return WATCHED_FIELDS[itemType].some((field) => fieldValue(after[field]) !== fieldValue(now[field]));
}

const SOMEONE_CHANGED = {
  Event: 'Alguém já mexeu neste compromisso depois; não dá para desfazer',
  TaskItem: 'Alguém já mexeu nesta tarefa depois; não dá para desfazer',
  HabitCheckin: 'Alguém já mexeu nesta marcação depois; não dá para desfazer',
  VehiclePayment: 'Alguém já mexeu nesta parcela depois; não dá para desfazer',
  FinanceEntry: 'Alguém já mexeu neste lançamento depois; não dá para desfazer',
  WatchlistItem: 'Alguém já mexeu neste item da lista depois; não dá para desfazer',
  Routine: 'Alguém já mexeu nesta rotina depois; não dá para desfazer',
  Habit: 'Alguém já mexeu neste hábito depois; não dá para desfazer',
  EmotionEntry: 'Alguém já mexeu neste registro de emoção depois; não dá para desfazer',
  Vehicle: 'Alguém já mexeu no km deste veículo depois; não dá para desfazer',
  VehicleMaintenance: 'Alguém já mexeu nesta manutenção depois; não dá para desfazer',
  Settings: 'Esta configuração já mudou de novo depois; não dá para desfazer',
};

// Cada tipo de ação sabe montar o seu desfazer: a lista do que vai mudar, em
// português, e a função que aplica. Ou a recusa, com o motivo.
// O que o desfazer de cada tipo faz com o item, para avisar a fila.
const UNDO_CHANGE = {
  createEvent: 'deleted',
  createTask: 'deleted',
  completeTask: 'updated',
  checkinHabit: 'deleted',
  payVehiclePayment: 'updated',
  createFinanceEntry: 'deleted',
  saveWatchlistItem: 'deleted',
  updateEvent: 'updated',
  deleteEvent: 'created',
  skipEventDate: 'updated',
  createRecurringBill: 'deleted',
  payFinanceEntry: 'updated',
  createRoutine: 'deleted',
  skipRoutineWeek: 'updated',
  createHabit: 'deleted',
  createEmotionEntry: 'deleted',
  updateTask: 'updated',
  deleteTask: 'created',
  updateHabit: 'updated',
  archiveHabit: 'updated',
  deleteHabit: 'created',
  pauseItem: 'updated',
  updateFinanceEntry: 'updated',
  markWatched: 'updated',
  updateOdometer: 'updated',
  registerMaintenance: 'updated',
  updateNoticeSettings: 'updated',
  updateAppearance: 'updated',
};

const HANDLERS = {
  async createEvent(action) {
    const event = await Event.findById(action.itemId);
    if (!event) return { refusal: 'O compromisso já foi apagado' };
    if (touchedSince('Event', action.after, event)) return { refusal: SOMEONE_CHANGED.Event };
    return {
      changes: [`apaga o compromisso ${event.title} de ${eventDayLabel(event.date)}`],
      async apply(actor) {
        await Event.deleteOne({ _id: event._id });
        await logActivity({
          actor: actor.userId,
          action: 'deleted',
          itemTitle: event.title,
          details: 'Desfez a criação do evento',
          team: actor.team,
        });
      },
    };
  },

  async createTask(action) {
    const task = await TaskItem.findById(action.itemId);
    if (!task) return { refusal: 'A tarefa já foi apagada' };
    if (task.completed) return { refusal: 'A tarefa já foi concluída; não dá para desfazer a criação' };
    if (touchedSince('TaskItem', action.after, task)) return { refusal: SOMEONE_CHANGED.TaskItem };
    return {
      changes: [`apaga a tarefa ${task.title}`],
      async apply(actor) {
        await TaskItem.deleteOne({ _id: task._id });
        await logActivity({
          actor: actor.userId,
          action: 'deleted',
          module: 'tarefa',
          itemTitle: task.title,
          details: 'Desfez a criação da tarefa',
          team: actor.team,
        });
      },
    };
  },

  async completeTask(action) {
    const task = await TaskItem.findById(action.itemId);
    if (!task) return { refusal: 'A tarefa já foi apagada' };
    if (touchedSince('TaskItem', action.after, task)) return { refusal: SOMEONE_CHANGED.TaskItem };
    const before = action.before || {};
    const wasCompleted = Boolean(before.completed);
    const changes =
      wasCompleted === Boolean(action.after?.completed)
        ? []
        : [wasCompleted ? `a tarefa ${task.title} volta a ficar concluída` : `a tarefa ${task.title} volta a ficar pendente`];
    return {
      changes,
      async apply(actor) {
        task.completed = wasCompleted;
        task.completedAt = wasCompleted && before.completedAt ? new Date(before.completedAt) : null;
        task.completedBy = wasCompleted && before.completedBy ? before.completedBy : null;
        await task.save();
        await logActivity({
          actor: actor.userId,
          action: 'updated',
          module: 'tarefa',
          item: task,
          itemTitle: task.title,
          details: wasCompleted ? 'Desfez: tarefa marcada como concluída' : 'Desfez: tarefa desmarcada',
          team: actor.team,
        });
      },
    };
  },

  async checkinHabit(action) {
    const checkin = await HabitCheckin.findById(action.itemId);
    if (!checkin) return { refusal: 'A marcação já foi apagada' };
    if (checkin.reactions.length > 0) return { refusal: 'O par já reagiu a esta marcação; não dá para desfazer' };
    if (touchedSince('HabitCheckin', action.after, checkin)) return { refusal: SOMEONE_CHANGED.HabitCheckin };

    // Dia já julgado (ou hábito de rotina, cuja conta é por semana): depois de
    // apagar, a sequência é refeita a partir das marcações (habito-tarefa).
    const habit = await Habit.findById(checkin.habit);
    const judged =
      checkin.day < todayKeyInTimezone() || Boolean(habit?.lastEvaluatedDay && habit.lastEvaluatedDay >= checkin.day);
    const changes = [`apaga a marcação do hábito ${habit?.name ?? ''} de ${dayKeyLabel(checkin.day)}`];
    if (judged && habit) changes.push('a sequência do hábito é refeita');

    // Registros antigos ainda trazem a vez do hábito alternado em `before`; o
    // tipo saiu do app, então desfazer só apaga a marcação.
    return {
      changes,
      async apply() {
        await HabitCheckin.deleteOne({ _id: checkin._id });
        const { recomputeHabitStreak } = require('../habitStreakService');
        if (habit && (habit.routine || judged)) await recomputeHabitStreak(habit._id);
      },
    };
  },
};

// Desfaz uma ação gravada em BotAction. Qualquer um dos dois do casal desfaz:
// só o espaço do casal é conferido, não quem pediu a ação.
// Devolve { status: 'undone', changes }, { status: 'needsConfirmation', changes }
// (passado o prazo, sem confirmação) ou { status: 'refused', reason }. A regra
// "alguém já mexeu" vale antes e depois do prazo.
const helpers = { touchedSince, SOMEONE_CHANGED, eventDayLabel, dayKeyLabel };
Object.assign(HANDLERS, require('./undoRestantes').buildHandlers(helpers));
Object.assign(HANDLERS, require('./undoRoutine').buildHandlers(helpers));
Object.assign(HANDLERS, require('./undoCompletas').buildHandlers(helpers));

async function loadPlan(actionId, actor) {
  const action = mongoose.isValidObjectId(actionId) ? await BotAction.findById(actionId) : null;
  // A ação de outro casal responde igual a uma que não existe.
  if (!action || action.team !== actor.team) return { refusal: 'Ação não encontrada' };
  if (action.undoneAt) return { refusal: 'Esta ação já foi desfeita' };
  const plan = await HANDLERS[action.kind](action, actor);
  if (plan.refusal) return { refusal: plan.refusal };
  return { action, plan };
}

// O que o desfazer mudaria, sem mudar nada (o `undo` de uma mensagem inteira
// mostra a lista antes de pedir a confirmação). Devolve
// { status: 'preview', changes } ou { status: 'refused', reason }.
async function previewUndo(actionId, { actor } = {}) {
  const loaded = await loadPlan(actionId, actor);
  if (loaded.refusal) return refused(loaded.refusal);
  return { status: 'preview', changes: loaded.plan.changes };
}

async function undoAction(actionId, { actor, confirm = false, now = new Date() } = {}) {
  const loaded = await loadPlan(actionId, actor);
  if (loaded.refusal) return refused(loaded.refusal);
  const { action, plan } = loaded;

  const pastDirectWindow = now.getTime() - action.createdAt.getTime() > UNDO_DIRECT_MS;
  if (pastDirectWindow && !confirm) {
    return { status: 'needsConfirmation', changes: plan.changes };
  }

  await plan.apply(actor);

  action.undoneAt = now;
  action.undoneBy = actor.userId;
  await action.save();

  await announceItemChanged(actor, { itemType: action.itemType, itemId: action.itemId, change: UNDO_CHANGE[action.kind] });

  return { status: 'undone', changes: plan.changes };
}

module.exports = { undoAction, previewUndo, UNDO_DIRECT_DAYS, UNDO_DIRECT_MS };
