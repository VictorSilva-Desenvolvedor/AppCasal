const Habit = require('../../models/Habit');
const HabitCheckin = require('../../models/HabitCheckin');
const { logActivity } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { actionError } = require('./errors');
const { recordBotAction, snapshot } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { activeRoutineOf, lockedError } = require('./routineLock');

// Corrigir, arquivar e apagar hábito (acoes-completas). Mesmas regras da tela
// (controllers/habitController.js): corrigir só quem criou; arquivar e apagar,
// qualquer um do casal; o hábito de uma rotina só muda pela rotina e nunca é
// apagado (guarda o histórico dela).

async function findHabitInTeam(habitId, team) {
  const habit = require('mongoose').isValidObjectId(habitId) ? await Habit.findById(habitId) : null;
  if (!habit || String(habit.team) !== team) throw actionError(404, 'Hábito não encontrado');
  return habit;
}

const plain = (value) => JSON.parse(JSON.stringify(value ?? null));

// `changes`: name, daysOfWeek (lista vazia = todo dia) e targetValue (só no
// hábito por quantidade).
async function updateHabit(actor, { habitId, changes = {} } = {}) {
  const habit = await findHabitInTeam(habitId, actor.team);
  if (!habit.active) throw actionError(400, 'O hábito está arquivado');
  if (String(habit.createdBy) !== actor.userId) throw actionError(403, 'Você só pode editar hábitos que você criou');
  const routine = await activeRoutineOf(habit);
  if (routine) throw lockedError(routine);

  const before = {};
  if (changes.name !== undefined) {
    const name = typeof changes.name === 'string' ? changes.name.trim() : '';
    if (!name) throw actionError(400, 'Dê um nome ao hábito');
    if (name !== habit.name) {
      before.name = habit.name;
      habit.name = name;
    }
  }
  if (changes.daysOfWeek !== undefined) {
    const days = changes.daysOfWeek;
    if (!Array.isArray(days) || !days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) {
      throw actionError(400, 'Dias da semana inválidos');
    }
    const unique = [...new Set(days)].sort((a, b) => a - b);
    const frequency = unique.length && unique.length < 7 ? { kind: 'dias_semana', daysOfWeek: unique, timesPerWeek: null } : { kind: 'diario', daysOfWeek: [], timesPerWeek: null };
    const current = plain(habit.frequency);
    if (JSON.stringify([current.kind, current.daysOfWeek]) !== JSON.stringify([frequency.kind, frequency.daysOfWeek])) {
      before.frequency = current;
      habit.frequency = frequency;
    }
  }
  if (changes.targetValue !== undefined) {
    if (habit.goalType !== 'quantitativo') throw actionError(400, `O hábito ${habit.name} não é por quantidade`);
    const target = Number(changes.targetValue);
    if (!(target > 0)) throw actionError(400, 'A meta precisa ser maior que zero');
    if (target !== habit.targetValue) {
      before.targetValue = habit.targetValue;
      habit.targetValue = target;
    }
  }
  if (!Object.keys(before).length) throw actionError(400, 'Nada para mudar');

  await habit.save();
  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'habito',
    item: habit,
    itemTitle: habit.name,
    details: 'Hábito atualizado',
    team: actor.team,
  });
  const botAction = await recordBotAction(actor, { kind: 'updateHabit', itemType: 'Habit', item: habit, before });
  await announceItemChanged(actor, { itemType: 'Habit', itemId: habit._id, change: 'updated' });
  return { habit, before, botAction };
}

async function archiveHabit(actor, { habitId } = {}) {
  const habit = await findHabitInTeam(habitId, actor.team);
  if (!habit.active) throw actionError(400, 'O hábito já está arquivado');
  const routine = await activeRoutineOf(habit);
  if (routine) throw lockedError(routine);

  habit.active = false;
  await habit.save();
  await logActivity({
    actor: actor.userId,
    action: 'archived',
    module: 'habito',
    item: habit,
    itemTitle: habit.name,
    details: 'Hábito arquivado',
    team: actor.team,
  });
  const botAction = await recordBotAction(actor, { kind: 'archiveHabit', itemType: 'Habit', item: habit, before: { active: true } });
  await announceItemChanged(actor, { itemType: 'Habit', itemId: habit._id, change: 'updated' });
  return { habit, botAction };
}

// Apagar de vez, com as marcações. Pelo robô, a foto do hábito e das marcações
// vai para o BotAction: o desfazer devolve tudo, com os mesmos identificadores.
async function deleteHabit(actor, { habitId } = {}) {
  const habit = await findHabitInTeam(habitId, actor.team);
  if (habit.routine) throw actionError(409, 'Este hábito guarda o histórico de uma rotina e não pode ser excluído');

  const checkins = await HabitCheckin.find({ habit: habit._id });
  await Habit.deleteOne({ _id: habit._id });
  await HabitCheckin.deleteMany({ habit: habit._id });

  await logActivity({
    actor: actor.userId,
    action: 'deleted',
    module: 'habito',
    itemTitle: habit.name,
    details: 'Hábito excluído permanentemente',
    team: actor.team,
  });
  await announceItemChanged(actor, { itemType: 'Habit', itemId: habit._id, change: 'deleted' });
  if (String(habit.createdBy) !== actor.userId) {
    await partnerDid({ actorId: actor.userId, recipientId: habit.createdBy, kind: 'habit-deleted', name: habit.name, itemType: 'Habit', itemId: habit._id, link: '/app/habitos' });
  }

  const botAction = await recordBotAction(actor, {
    kind: 'deleteHabit',
    itemType: 'Habit',
    item: habit,
    before: { habit: snapshot(habit), checkins: checkins.map(snapshot) },
  });
  return { habit, checkins: checkins.length, botAction };
}

module.exports = { updateHabit, archiveHabit, deleteHabit, findHabitInTeam };
