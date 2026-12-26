const TaskItem = require('../models/TaskItem');
const User = require('../models/User');
const { partnerDid } = require('../services/notify/partnerActivity');
const { logActivity } = require('../services/activityLogger');
const { ensureTaskItemsReset } = require('../services/taskItemResetService');
const { KINDS, normalizePeriod, TASK_POPULATE: POPULATE } = require('../services/actions/taskRules');
const { createTask } = require('../services/actions/createTask');
const { completeTask, findTaskInTeam } = require('../services/actions/completeTask');
const { appActor } = require('../services/actions/actor');
const { announceItemChanged } = require('../services/actions/announce');
const { withRoutineState } = require('../services/routineState');
const { activeRoutineOf, lockedError } = require('../services/actions/routineLock');
const { todayKeyInTimezone } = require('../utils/dayKey');
const { notPausedOn } = require('../utils/pause');

// O dono da lista manda sempre. Quem só adicionou (createdBy) mexe enquanto o
// item não foi concluído — o suficiente pra desfazer um item colocado na lista
// do parceiro por engano, sem poder apagar um trabalho que já foi feito.
function canManage(item, userId) {
  if (String(item.belongsTo) === userId) return true;
  return String(item.createdBy) === userId && !item.completed;
}

function forbidden() {
  const err = new Error('Você só pode alterar itens da sua lista ou que você mesmo adicionou');
  err.status = 403;
  return err;
}

async function list(req, res) {
  // Terceira camada do reset diário (além do cron e do boot): garante que quem
  // abre a tela depois da virada do dia veja as diárias zeradas mesmo que o
  // servidor tenha passado a meia-noite fora do ar. Roda no máximo 1x por dia
  // por processo. Falhar aqui não pode derrubar a leitura da tela — no pior
  // caso a lista vem com as marcações de ontem e o cron corrige depois.
  await ensureTaskItemsReset().catch((err) =>
    console.error('Falha ao resetar tarefas na leitura:', err.message)
  );

  const { belongsTo, kind } = req.query;
  // A tarefa pausada hoje (acoes-completas, "sem academia essa semana") sai da
  // lista e volta sozinha quando a pausa acaba.
  const filter = { team: req.userTeam, ...notPausedOn(todayKeyInTimezone()) };
  if (belongsTo) filter.belongsTo = belongsTo;
  if (kind) filter.kind = kind;

  // createdAt desempata os itens que nunca foram arrastados (order 0), mantendo
  // a ordem em que sempre apareceram.
  const items = await TaskItem.find(filter).populate(POPULATE).sort({ order: 1, createdAt: 1 });
  // A tarefa de rotina mostra "feita" lendo as marcações do hábito (habito-tarefa).
  res.json(await withRoutineState(items, todayKeyInTimezone()));
}

async function create(req, res) {
  const { task } = await createTask(appActor(req), req.body);
  res.status(201).json(task);
}

async function update(req, res) {
  const { title, period } = req.body;

  const item = await TaskItem.findById(req.params.id);
  if (!item || String(item.team) !== req.userTeam) {
    return res.status(404).json({ message: 'Tarefa não encontrada' });
  }
  if (!canManage(item, req.userId)) throw forbidden();

  // Tarefa de rotina: o nome só muda pela rotina (habito-tarefa).
  if (title !== undefined && title !== item.title) {
    const routine = await activeRoutineOf(item);
    if (routine) throw lockedError(routine);
  }

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ message: 'Título é obrigatório' });
    }
    item.title = title.trim();
  }
  // Mover de manhã pra tarde é a operação natural aqui — sem isso só dava pra
  // trocar de período apagando e recriando a tarefa.
  if (period !== undefined) {
    item.period = normalizePeriod(period, item.kind);
  }

  await item.save();
  await item.populate(POPULATE);

  await logActivity({
    actor: req.userId,
    action: 'updated',
    module: 'tarefa',
    item,
    itemTitle: item.title,
    details: period !== undefined && title === undefined ? 'Período da tarefa alterado' : 'Tarefa editada',
    team: req.userTeam,
  });

  await announceItemChanged(appActor(req), { itemType: 'TaskItem', itemId: item._id, change: 'updated' });

  res.json(item);
}

// Recebe a composição inteira de uma seção (mesmo belongsTo + kind + period) na
// ordem em que ela aparece na tela, e grava isso em `order`. Mover entre
// períodos é o mesmo request: o item chega na lista de ids do período destino.
// `kind` nunca muda aqui — trocar de tipo continua sendo pela edição.
async function reorder(req, res) {
  const { belongsTo, kind, period, ids } = req.body;

  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: 'Nenhuma tarefa para reordenar' });
  }
  if (!KINDS.includes(kind)) {
    return res.status(400).json({ message: 'Tipo de tarefa inválido' });
  }
  if (!belongsTo) {
    return res.status(400).json({ message: 'Selecione de quem é a lista' });
  }

  const owner = await User.findById(belongsTo);
  if (!owner || String(owner.team) !== req.userTeam) {
    return res.status(400).json({ message: 'Usuário inválido para essa equipe' });
  }

  // Carrega antes de escrever: um id de outro time (ou inexistente) invalida o
  // request inteiro, em vez de gravar metade da nova ordem.
  const items = await TaskItem.find({ _id: { $in: ids }, team: req.userTeam });
  if (items.length !== ids.length) {
    return res.status(400).json({ message: 'Tarefa inválida para essa equipe' });
  }

  const nextPeriod = normalizePeriod(period, kind);
  await TaskItem.bulkWrite(
    ids.map((id, index) => ({
      updateOne: {
        filter: { _id: id, team: req.userTeam },
        update: { $set: { order: index, period: nextPeriod } },
      },
    }))
  );

  // Uma entrada por reordenação, não uma por item.
  await logActivity({
    actor: req.userId,
    action: 'updated',
    module: 'tarefa',
    itemTitle: `${ids.length} tarefa(s)`,
    details: 'Tarefas reordenadas',
    team: req.userTeam,
  });

  // Mover de período muda os avisos de tarefa da pessoa: replaneja o dia.
  await announceItemChanged(appActor(req), { itemType: 'TaskItem', itemId: null, change: 'updated' });

  const updated = await TaskItem.find({ _id: { $in: ids } })
    .populate(POPULATE)
    .sort({ order: 1, createdAt: 1 });

  res.json(updated);
}

// A rota do app alterna: calcula o estado contrário e pede esse estado à ação.
async function toggle(req, res) {
  const actor = appActor(req);
  const found = await findTaskInTeam(req.params.id, actor.team);
  const [current] = await withRoutineState([found], todayKeyInTimezone());
  const { task } = await completeTask(actor, { taskId: found._id, completed: !current.completed });
  res.json(task);
}

async function remove(req, res) {
  const item = await TaskItem.findById(req.params.id);
  if (!item || String(item.team) !== req.userTeam) {
    return res.status(404).json({ message: 'Tarefa não encontrada' });
  }
  if (!canManage(item, req.userId)) throw forbidden();
  const routine = await activeRoutineOf(item);
  if (routine) throw lockedError(routine);

  const wasOwnList = String(item.belongsTo) === req.userId;

  await TaskItem.findByIdAndDelete(item._id);

  await logActivity({
    actor: req.userId,
    action: 'deleted',
    module: 'tarefa',
    itemTitle: item.title,
    team: req.userTeam,
  });

  await announceItemChanged(appActor(req), { itemType: 'TaskItem', itemId: item._id, change: 'deleted' });

  res.status(204).send();

  // Simétrico ao create: só avisa quando a remoção mexeu na lista do outro.
  if (!wasOwnList) {
    await partnerDid({ actorId: req.userId, recipientId: item.belongsTo, kind: 'task-removed', name: item.title, key: `${item._id}`, link: '/app/tarefas' });
  }
}

module.exports = { list, create, update, reorder, toggle, remove };
