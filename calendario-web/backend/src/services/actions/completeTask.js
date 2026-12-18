const TaskItem = require('../../models/TaskItem');
const User = require('../../models/User');
const Notification = require('../../models/Notification');
const { notifyPartner } = require('../notificationService');
const { logActivity } = require('../activityLogger');
const { todayKeyInTimezone } = require('../../utils/dayKey');
const { actionError } = require('./errors');
const { TASK_POPULATE } = require('./taskRules');
const { recordBotAction } = require('./botActionLog');

async function findTaskInTeam(taskId, team) {
  const item = await TaskItem.findById(taskId);
  if (!item || String(item.team) !== team) {
    throw actionError(404, 'Tarefa não encontrada');
  }
  return item;
}

// Avisa uma única vez por dia que a pessoa fechou 100% das próprias diárias.
// A dedupe é por ator + dia: sem ela, desmarcar e remarcar o último item
// dispararia o aviso de novo.
async function notifyDailyGoalReached(actor, item) {
  const pending = await TaskItem.countDocuments({
    team: actor.team,
    belongsTo: item.belongsTo._id,
    kind: 'diaria',
    completed: false,
  });
  if (pending > 0) return;

  const startOfDay = new Date(`${todayKeyInTimezone()}T00:00:00.000-03:00`);
  const alreadySent = await Notification.exists({
    actor: actor.userId,
    category: 'tarefa-dia',
    createdAt: { $gte: startOfDay },
  });
  if (alreadySent) return;

  const person = await User.findById(actor.userId, 'name');
  await notifyPartner({
    actorId: actor.userId,
    title: 'Dia completo',
    body: `🎉 ${person?.name ?? 'Seu par'} concluiu todas as tarefas diárias de hoje.`,
    link: '/app/tarefas',
    category: 'tarefa-dia',
  });
}

// Concluir (ou desmarcar) tarefa. Diferente da rota, NÃO alterna: recebe o
// estado desejado. "Levei o lixo" dito duas vezes deixa a tarefa concluída.
// Qualquer membro do espaço pode marcar/desmarcar qualquer item.
async function completeTask(actor, { taskId, completed = true } = {}) {
  const item = await findTaskInTeam(taskId, actor.team);
  const desired = Boolean(completed);
  const before = { completed: Boolean(item.completed), completedAt: item.completedAt || null };

  if (before.completed === desired) {
    const botAction = await recordBotAction(actor, { kind: 'completeTask', itemType: 'TaskItem', item, before });
    await item.populate(TASK_POPULATE);
    return { task: item, changed: false, before, botAction };
  }

  const isOwnList = String(item.belongsTo) === actor.userId;
  item.completed = desired;
  item.completedAt = desired ? new Date() : null;
  await item.save();
  const botAction = await recordBotAction(actor, { kind: 'completeTask', itemType: 'TaskItem', item, before });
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

  if (item.completed) {
    // Concluir item da própria lista é rotina: notificar cada um viraria uma
    // notificação por tarefa diária, todo dia. Só avisa o que o outro precisa
    // saber — alguém mexeu na lista dele, ou o dia inteiro fechou.
    if (!isOwnList) {
      notifyPartner({
        actorId: actor.userId,
        recipientId: item.belongsTo._id,
        title: 'Tarefa concluída',
        body: `✅ A tarefa "${item.title}" da sua lista foi marcada como concluída.`,
        link: '/app/tarefas',
        category: 'tarefa',
      }).catch((err) => console.error('Falha ao notificar conclusão de tarefa:', err.message));
    } else if (item.kind === 'diaria') {
      notifyDailyGoalReached(actor, item).catch((err) =>
        console.error('Falha ao notificar dia completo de tarefas:', err.message)
      );
    }
  }

  return { task: item, changed: true, before, botAction };
}

module.exports = { completeTask, findTaskInTeam };
