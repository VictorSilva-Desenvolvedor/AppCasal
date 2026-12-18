const mongoose = require('mongoose');
const BotAction = require('../../models/BotAction');
const Event = require('../../models/Event');
const Invitation = require('../../models/Invitation');
const TaskItem = require('../../models/TaskItem');
const HabitCheckin = require('../../models/HabitCheckin');
const Habit = require('../../models/Habit');
const User = require('../../models/User');
const { logActivity } = require('../activityLogger');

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

// Cada tipo de ação sabe montar o seu desfazer: a lista do que vai mudar, em
// português, e a função que aplica. Ou a recusa, com o motivo.
const HANDLERS = {
  async createEvent(action) {
    const event = await Event.findById(action.itemId);
    if (!event) return { refusal: 'O compromisso já foi apagado' };
    return {
      changes: [`apaga o compromisso ${event.title} de ${eventDayLabel(event.date)}`],
      async apply(actor) {
        await Event.deleteOne({ _id: event._id });
        // Como a rota de apagar: o convite vai junto, enquanto ele existir.
        await Invitation.deleteMany({ event: event._id });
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
    const habit = await Habit.findById(checkin.habit);
    const before = action.before || {};
    const changes = [`apaga a marcação do hábito ${habit?.name ?? ''} de ${dayKeyLabel(checkin.day)}`];

    const returnsTurn = Boolean(habit && before.turnPassedTo);
    if (returnsTurn && before.currentTurnUserId) {
      const owner = await User.findById(before.currentTurnUserId, 'name');
      changes.push(`a vez do hábito ${habit.name} volta para ${owner?.name ?? 'quem estava na vez'}`);
    }

    return {
      changes,
      async apply() {
        await HabitCheckin.deleteOne({ _id: checkin._id });
        if (returnsTurn) {
          await Habit.updateOne({ _id: habit._id }, { currentTurnUserId: before.currentTurnUserId });
        }
      },
    };
  },
};

// Desfaz uma ação gravada em BotAction. Qualquer um dos dois do casal desfaz:
// só o espaço do casal é conferido, não quem pediu a ação.
// Devolve { status: 'undone', changes } ou { status: 'refused', reason }.
async function undoAction(actionId, { actor } = {}) {
  const action = mongoose.isValidObjectId(actionId) ? await BotAction.findById(actionId) : null;
  if (!action) return refused('Ação não encontrada');

  const plan = await HANDLERS[action.kind](action);
  if (plan.refusal) return refused(plan.refusal);

  await plan.apply(actor);

  action.undoneAt = new Date();
  action.undoneBy = actor.userId;
  await action.save();

  return { status: 'undone', changes: plan.changes };
}

module.exports = { undoAction };
