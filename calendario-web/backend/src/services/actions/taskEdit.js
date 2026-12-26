const TaskItem = require('../../models/TaskItem');
const User = require('../../models/User');
const { logActivity } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { actionError } = require('./errors');
const { KINDS, normalizePeriod, TASK_POPULATE } = require('./taskRules');
const { findTaskInTeam } = require('./completeTask');
const { recordBotAction, snapshot } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { activeRoutineOf, lockedError } = require('./routineLock');
const { itemLink } = require('../notify/itemLink');

// Corrigir e apagar tarefa (acoes-completas). Mesmas regras da tela: o dono
// da lista manda sempre; quem só adicionou mexe enquanto a tarefa não foi
// concluída; a tarefa de uma rotina só muda pela rotina.

function canManage(item, userId) {
  if (String(item.belongsTo) === userId) return true;
  return String(item.createdBy) === userId && !item.completed;
}

function forbidden() {
  return actionError(403, 'Você só pode alterar itens da sua lista ou que você mesmo adicionou');
}

const EDITABLE = ['title', 'kind', 'period', 'belongsTo'];

// `changes`: title, kind, period, belongsTo (só o que vier muda). Mudou de
// seção (dono, tipo ou período): entra no fim dela, como uma tarefa nova.
async function updateTask(actor, { taskId, changes = {} } = {}) {
  const item = await findTaskInTeam(taskId, actor.team);
  if (!canManage(item, actor.userId)) throw forbidden();
  const routine = await activeRoutineOf(item);
  if (routine) throw lockedError(routine);

  const next = {};
  if (changes.title !== undefined) {
    if (typeof changes.title !== 'string' || !changes.title.trim()) throw actionError(400, 'Título é obrigatório');
    next.title = changes.title.trim();
  }
  if (changes.kind !== undefined) {
    if (!KINDS.includes(changes.kind)) throw actionError(400, 'Tipo de tarefa inválido');
    next.kind = changes.kind;
  }
  if (changes.belongsTo !== undefined) {
    const owner = await User.findById(changes.belongsTo);
    if (!owner || String(owner.team) !== actor.team) throw actionError(400, 'Usuário inválido para essa equipe');
    next.belongsTo = String(owner._id);
  }
  const kind = next.kind || item.kind;
  if (changes.period !== undefined || next.kind) next.period = normalizePeriod(changes.period ?? item.period, kind);

  // Só o que muda de verdade.
  const current = { title: item.title, kind: item.kind, period: item.period || 'dia-todo', belongsTo: String(item.belongsTo) };
  for (const key of Object.keys(next)) if (next[key] === current[key]) delete next[key];
  if (!Object.keys(next).length) throw actionError(400, 'Nada para mudar');

  const before = {};
  for (const key of EDITABLE) if (next[key] !== undefined) before[key] = current[key];
  const movedSection = ['kind', 'period', 'belongsTo'].some((k) => next[k] !== undefined);
  if (movedSection) {
    before.order = item.order;
    const last = await TaskItem.findOne({
      team: actor.team,
      belongsTo: next.belongsTo || item.belongsTo,
      kind,
      period: next.period || item.period,
      _id: { $ne: item._id },
    })
      .sort({ order: -1 })
      .select('order');
    next.order = (last?.order ?? -1) + 1;
  }

  Object.assign(item, next);
  await item.save();

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'tarefa',
    item,
    itemTitle: item.title,
    details: 'Tarefa editada',
    team: actor.team,
  });

  // Foi para a lista do par: avisa, como ao criar.
  if (next.belongsTo && next.belongsTo !== actor.userId) {
    await partnerDid({ actorId: actor.userId, recipientId: next.belongsTo, kind: 'task-for-you', name: item.title, period: item.period, itemType: 'TaskItem', itemId: item._id, link: itemLink('task', item._id) });
  }

  const botAction = await recordBotAction(actor, { kind: 'updateTask', itemType: 'TaskItem', item, before });
  await announceItemChanged(actor, { itemType: 'TaskItem', itemId: item._id, change: 'updated' });
  await item.populate(TASK_POPULATE);
  return { task: item, before, botAction };
}

// Apagar tarefa. Pelo robô, a foto inteira vai para o BotAction: é dela que o
// desfazer recria a tarefa, com o mesmo identificador.
async function deleteTask(actor, { taskId } = {}) {
  const item = await findTaskInTeam(taskId, actor.team);
  if (!canManage(item, actor.userId)) throw forbidden();
  const routine = await activeRoutineOf(item);
  if (routine) throw lockedError(routine);
  const wasOwnList = String(item.belongsTo) === actor.userId;

  await TaskItem.deleteOne({ _id: item._id });

  await logActivity({
    actor: actor.userId,
    action: 'deleted',
    module: 'tarefa',
    itemTitle: item.title,
    team: actor.team,
  });

  await announceItemChanged(actor, { itemType: 'TaskItem', itemId: item._id, change: 'deleted' });

  if (!wasOwnList) {
    await partnerDid({ actorId: actor.userId, recipientId: item.belongsTo, kind: 'task-removed', name: item.title, key: `${item._id}`, link: '/app/tarefas' });
  }

  const botAction = await recordBotAction(actor, { kind: 'deleteTask', itemType: 'TaskItem', item, before: snapshot(item) });
  return { task: item, botAction };
}

module.exports = { updateTask, deleteTask, canManage };
