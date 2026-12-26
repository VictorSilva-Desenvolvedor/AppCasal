const Habit = require('../../models/Habit');
const TaskItem = require('../../models/TaskItem');
const { logActivity } = require('../activityLogger');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { dayKeyFromDate, daysBetweenKeys } = require('../../utils/dayKey');

// Pausa temporária (acoes-completas): "sem academia essa semana". Guarda um
// trecho de dias no hábito ou na tarefa; as contas de "está pausado?" moram
// em utils/pause.js. Pausar não apaga nada, e o item volta sozinho quando o
// trecho acaba. A rotina tem o pulo de semana dela (routine.js).

const MODELS = { Habit, TaskItem };
const LABEL = { Habit: 'habito', TaskItem: 'tarefa' };
// Pausa mais longa que isso é quase sempre engano (ou é caso de arquivar).
const MAX_PAUSE_DAYS = 92;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

function shortDate(dayKey) {
  return `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
}

async function findInTeam(itemType, itemId, team) {
  const Model = MODELS[itemType];
  if (!Model) throw actionError(400, 'Só hábito e tarefa podem ser pausados');
  const item = require('mongoose').isValidObjectId(itemId) ? await Model.findById(itemId) : null;
  if (!item || String(item.team) !== team) throw actionError(404, itemType === 'Habit' ? 'Hábito não encontrado' : 'Tarefa não encontrada');
  return item;
}

function titleOf(item) {
  return item.name || item.title;
}

// `from` e `to`: AAAA-MM-DD, os dois inclusive. Não pausa o passado.
async function pauseItem(actor, { itemType, itemId, from, to } = {}, { now = new Date() } = {}) {
  const item = await findInTeam(itemType, itemId, actor.team);
  if (item.routine) throw actionError(409, 'Isto faz parte de uma rotina: pule a semana da rotina');
  if (itemType === 'Habit' && !item.active) throw actionError(400, 'O hábito está arquivado');
  const today = dayKeyFromDate(now);
  const start = from || today;
  if (!DAY_KEY.test(start) || !DAY_KEY.test(to || '')) throw actionError(400, 'Dias da pausa inválidos');
  if (start < today) throw actionError(400, 'Só dá para pausar a partir de hoje');
  if (to < start) throw actionError(400, 'A pausa termina antes de começar');
  if (daysBetweenKeys(start, to) + 1 > MAX_PAUSE_DAYS) throw actionError(400, 'Pausa longa demais; para parar de vez, arquive');

  item.pauses.push({ from: start, to, createdBy: actor.userId });
  await item.save();
  const pause = item.pauses[item.pauses.length - 1];

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: LABEL[itemType],
    item,
    itemTitle: titleOf(item),
    details: `Pausou de ${shortDate(start)} a ${shortDate(to)}`,
    team: actor.team,
  });

  const botAction = await recordBotAction(actor, {
    kind: 'pauseItem',
    itemType,
    item,
    before: { pauseId: String(pause._id), from: start, to },
  });
  await announceItemChanged(actor, { itemType, itemId: item._id, change: 'updated' });
  return { item, pause: { id: String(pause._id), from: start, to }, botAction };
}

// Tira uma pausa (o desfazer). Se algum dia dela já foi julgado na sequência
// do hábito, a sequência é refeita: o dia volta a contar.
async function unpauseItem(actor, { itemType, itemId, pauseId } = {}) {
  const item = await findInTeam(itemType, itemId, actor.team);
  const pause = item.pauses.id(pauseId);
  if (!pause) throw actionError(400, 'Essa pausa já acabou');
  const from = pause.from;
  item.pauses.pull(pauseId);
  await item.save();
  if (itemType === 'Habit' && item.lastEvaluatedDay && from <= item.lastEvaluatedDay) {
    await require('../habitStreakService').recomputeHabitStreak(item._id);
  }
  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: LABEL[itemType],
    item,
    itemTitle: titleOf(item),
    details: 'Tirou a pausa',
    team: actor.team,
  });
  await announceItemChanged(actor, { itemType, itemId: item._id, change: 'updated' });
  return { item };
}

module.exports = { pauseItem, unpauseItem, MAX_PAUSE_DAYS };
