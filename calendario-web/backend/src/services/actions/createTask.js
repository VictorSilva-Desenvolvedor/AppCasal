const TaskItem = require('../../models/TaskItem');
const User = require('../../models/User');
const { notifyPartner } = require('../notificationService');
const { logActivity } = require('../activityLogger');
const { todayKeyInTimezone } = require('../../utils/dayKey');
const { actionError } = require('./errors');
const { KINDS, normalizePeriod, TASK_POPULATE } = require('./taskRules');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { itemLink } = require('../notify/itemLink');

// Criar tarefa. Mesmas regras da rota POST /api/task-items: título, tipo e dono
// obrigatórios, entra no fim da seção, nasce carimbada com o dia de hoje e só
// avisa o par quando entrou na lista dele.
async function createTask(actor, input = {}) {
  const { title, kind, belongsTo, period } = input;

  if (!title || !title.trim()) {
    throw actionError(400, 'Título é obrigatório');
  }
  if (!KINDS.includes(kind)) {
    throw actionError(400, 'Tipo de tarefa inválido');
  }
  if (!belongsTo) {
    throw actionError(400, 'Selecione de quem é a lista');
  }

  const owner = await User.findById(belongsTo);
  if (!owner || String(owner.team) !== actor.team) {
    throw actionError(400, 'Usuário inválido para essa equipe');
  }

  // Entra no fim da seção a que pertence, não no topo.
  const itemPeriod = normalizePeriod(period, kind);
  const last = await TaskItem.findOne({ team: actor.team, belongsTo, kind, period: itemPeriod })
    .sort({ order: -1 })
    .select('order');

  const item = await TaskItem.create({
    title: title.trim(),
    kind,
    period: itemPeriod,
    order: (last?.order ?? -1) + 1,
    belongsTo,
    createdBy: actor.userId,
    team: actor.team,
    // Já nasce com o dia de hoje pra não ser desmarcado pelo reset de hoje —
    // ver o passe de baseline em taskItemResetService.
    lastResetKey: todayKeyInTimezone(),
  });
  const populated = await item.populate(TASK_POPULATE);

  await logActivity({
    actor: actor.userId,
    action: 'created',
    module: 'tarefa',
    item,
    itemTitle: item.title,
    team: actor.team,
  });

  // Só notifica se o item foi adicionado à lista do OUTRO usuário — não faz
  // sentido notificar alguém que acabou de adicionar na própria lista.
  if (String(owner._id) !== actor.userId) {
    notifyPartner({
      actorId: actor.userId,
      recipientId: owner._id,
      title: 'Nova tarefa',
      body: `✅ Uma tarefa foi adicionada à sua lista: "${item.title}".`,
      link: itemLink('task', item._id),
      category: 'tarefa',
    }).catch((err) => console.error('Falha ao notificar nova tarefa:', err.message));
  }

  const botAction = await recordBotAction(actor, { kind: 'createTask', itemType: 'TaskItem', item });
  await announceItemChanged(actor, { itemType: 'TaskItem', itemId: item._id, change: 'created' });

  return { task: populated, botAction };
}

module.exports = { createTask };
