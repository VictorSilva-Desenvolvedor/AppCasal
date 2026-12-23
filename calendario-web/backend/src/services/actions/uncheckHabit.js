// Desmarcar hábito: apaga a marcação simples de quem pede, no dia. Mesmas
// regras da rota DELETE /api/habit-checkins/:id (só a própria marcação; a
// rotina refaz a sequência; a fila fica sabendo). Sem marcação no dia, não
// faz nada (devolve changed: false).
const HabitCheckin = require('../../models/HabitCheckin');
const { actionError } = require('./errors');
const { announceItemChanged } = require('./announce');

async function removeHabitCheckin(actor, checkin) {
  if (!checkin || String(checkin.team) !== actor.team) throw actionError(404, 'Check-in não encontrado');
  if (String(checkin.user) !== actor.userId) throw actionError(403, 'Você só pode excluir seus próprios check-ins');
  await HabitCheckin.findByIdAndDelete(checkin._id);
  const { recalcRoutineStreak } = require('../routineStreakRecalc');
  await recalcRoutineStreak(checkin.habit);
  // Desfazer a marcação: o aviso do hábito pode voltar a valer hoje.
  await announceItemChanged(actor, { itemType: 'HabitCheckin', itemId: checkin._id, change: 'deleted' });
}

async function uncheckHabitDay(actor, { habit, day }) {
  const checkin = await HabitCheckin.findOne({ habit, day, user: actor.userId, subtask: null, team: actor.team });
  if (!checkin) return { changed: false };
  await removeHabitCheckin(actor, checkin);
  return { changed: true };
}

module.exports = { removeHabitCheckin, uncheckHabitDay };
