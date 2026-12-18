const TaskItem = require('../../models/TaskItem');
const { logActivity } = require('../activityLogger');
const { actionError } = require('./errors');
const { TASK_POPULATE } = require('./taskRules');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');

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
async function completeTask(actor, { taskId, completed = true } = {}) {
  const item = await findTaskInTeam(taskId, actor.team);
  const desired = Boolean(completed);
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
