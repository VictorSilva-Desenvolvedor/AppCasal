const TaskItem = require('../../models/TaskItem');
const { logActivity } = require('../activityLogger');
const { actionError } = require('./errors');
const { TASK_POPULATE } = require('./taskRules');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const Routine = require('../../models/Routine');
const HabitCheckin = require('../../models/HabitCheckin');
const { withRoutineState } = require('../routineState');
const { todayKeyInTimezone } = require('../../utils/dayKey');

async function findTaskInTeam(taskId, team) {
  const item = await TaskItem.findById(taskId);
  if (!item || String(item.team) !== team) {
    throw actionError(404, 'Tarefa não encontrada');
  }
  return item;
}

// Concluir (ou desmarcar) tarefa. Diferente da rota, NÃO alterna: recebe o
// estado desejado. "Levei o lixo" dito duas vezes deixa a tarefa concluída.
// Qualquer membro do espaço pode marcar/desmarcar qualquer item.
// Tarefa de rotina (habito-tarefa): concluir é marcar o hábito da rotina hoje;
// desmarcar é tirar a marcação de hoje. Nada é gravado na tarefa, e não sai
// aviso além do que a marcação do hábito já gera.
async function completeRoutineTask(actor, item, desired) {
  const { checkinHabit } = require('./checkinHabit');
  const today = todayKeyInTimezone();
  const [state] = await withRoutineState([item], today);
  const before = { completed: Boolean(state.completed) };
  const routine = await Routine.findById(item.routine);
  if (!routine || routine.archived) throw actionError(404, 'Tarefa não encontrada');

  const todays = { habit: routine.habit, user: routine.owner, day: today, subtask: null };
  const markedToday = await HabitCheckin.exists(todays);
  let changed = false;
  let botAction = null;
  if (desired && !markedToday) {
    ({ botAction } = await checkinHabit(actor, { habit: String(routine.habit), day: today }));
    changed = true;
  } else if (!desired && markedToday) {
    if (String(routine.owner) !== actor.userId) throw actionError(403, 'Este hábito individual não é seu');
    await HabitCheckin.deleteOne({ _id: markedToday._id });
    await require('../routineStreakRecalc').recalcRoutineStreak(routine.habit, { todayKey: today });
    await announceItemChanged(actor, { itemType: 'HabitCheckin', itemId: markedToday._id, change: 'deleted' });
    changed = true;
  }

  await item.populate(TASK_POPULATE);
  const [task] = await withRoutineState([item], today);
  return { task, changed, before, botAction };
}

async function completeTask(actor, { taskId, completed = true } = {}) {
  const item = await findTaskInTeam(taskId, actor.team);
  const desired = Boolean(completed);
  if (item.routine) return completeRoutineTask(actor, item, desired);
  const before = {
    completed: Boolean(item.completed),
    completedAt: item.completedAt || null,
    completedBy: item.completedBy ? String(item.completedBy) : null,
  };

  if (before.completed === desired) {
    const botAction = await recordBotAction(actor, { kind: 'completeTask', itemType: 'TaskItem', item, before });
    await announceItemChanged(actor, { itemType: 'TaskItem', itemId: item._id, change: 'updated' });
    await item.populate(TASK_POPULATE);
    return { task: item, changed: false, before, botAction };
  }

  item.completed = desired;
  item.completedAt = desired ? new Date() : null;
  item.completedBy = desired ? actor.userId : null;
  await item.save();
  const botAction = await recordBotAction(actor, { kind: 'completeTask', itemType: 'TaskItem', item, before });
  await announceItemChanged(actor, { itemType: 'TaskItem', itemId: item._id, change: 'updated' });
  if (desired) {
    // Medição (medir-avisos): os avisos desta pessoa sobre a tarefa (ou o
    // período dela) enviados na última meia hora viram "feito depois".
    const { safeMarkDoneAfter } = require('../notify/marks');
    await safeMarkDoneAfter({
      user: actor.userId,
      at: actor.at || item.completedAt,
      items: [{ itemType: 'TaskItem', itemId: item._id }],
      periods: item.period ? [{ day: todayKeyInTimezone(), period: item.period }] : [],
    });
  }
  await item.populate(TASK_POPULATE);

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'tarefa',
    item,
    itemTitle: item.title,
    details: item.completed ? 'Tarefa marcada como concluída' : 'Tarefa desmarcada',
    team: actor.team,
  });

  // Concluir não avisa daqui: o par fica sabendo pela fila, quando o bloco do
  // dia fecha (E.bloco-fechado) ou, nas tarefas sem bloco, pela tarefa feita
  // (E.tarefa-feita). Os dois nascem do announceItemChanged acima.

  return { task: item, changed: true, before, botAction };
}

module.exports = { completeTask, findTaskInTeam };
