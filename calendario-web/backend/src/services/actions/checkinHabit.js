const HabitCheckin = require('../../models/HabitCheckin');
const Habit = require('../../models/Habit');
const User = require('../../models/User');
const { notifyPartnerNudge, notifyCollaborativeNudge } = require('../habitNudgeService');
const { todayKeyInTimezone, addDaysToKey } = require('../../utils/dayKey');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');

const CHECKIN_POPULATE = [
  { path: 'user', select: 'name' },
  { path: 'reactions.user', select: 'name' },
];

// Marcar hábito. Mesmas regras da rota POST /api/habit-checkins: só hoje ou
// ontem; hábito ativo do mesmo espaço; individual só pelo dono; vez alternada
// só por quem está na vez; três jeitos de marcar (etapa, quantidade, simples).
// O empurrãozinho ao par sai igual, venha do app ou do robô.
async function checkinHabit(actor, input = {}) {
  const { habit: habitId, day, note, emoji, subtask, value } = input;

  if (!habitId || !day) {
    throw actionError(400, 'Hábito e dia são obrigatórios');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw actionError(400, 'Dia inválido');
  }

  // Check-in retroativo: só hoje ou ontem.
  const todayKey = todayKeyInTimezone();
  const minDay = addDaysToKey(todayKey, -1);
  if (day > todayKey) {
    throw actionError(400, 'Não é possível fazer check-in de um dia futuro');
  }
  if (day < minDay) {
    throw actionError(400, 'Check-in retroativo só é permitido para hoje ou ontem');
  }

  const habit = await Habit.findById(habitId);
  if (!habit || !habit.active || String(habit.team) !== actor.team) {
    throw actionError(404, 'Hábito não encontrado');
  }
  if (habit.type === 'individual' && String(habit.owner) !== actor.userId) {
    throw actionError(403, 'Este hábito individual não é seu');
  }
  if (habit.type === 'alternado' && String(habit.currentTurnUserId) !== actor.userId) {
    throw actionError(403, 'Não é sua vez neste hábito');
  }

  let subtaskId = null;
  if (habit.type === 'colaborativo') {
    const matchedSubtask = habit.subtasks.find((s) => s.active && String(s._id) === subtask);
    if (!matchedSubtask) {
      throw actionError(400, 'Subtarefa inválida');
    }
    subtaskId = matchedSubtask._id;
    const existing = await HabitCheckin.exists({ habit: habitId, day, subtask: subtaskId });
    if (existing) {
      throw actionError(409, 'Essa subtarefa já foi concluída nesse dia');
    }
  } else if (habit.goalType === 'quantitativo') {
    if (!value || value <= 0) {
      throw actionError(400, 'Informe uma quantidade maior que zero');
    }
    // Múltiplos lançamentos no mesmo dia são permitidos e somados na leitura
    // (ver HabitCheckin.js) — sem checagem de duplicidade aqui.
  } else {
    const existing = await HabitCheckin.exists({ habit: habitId, user: actor.userId, day, subtask: null });
    if (existing) {
      throw actionError(409, 'Você já fez check-in nesse dia');
    }
  }

  // Para o desfazer: de quem era a vez antes e para quem ela passou.
  const before = {
    currentTurnUserId: habit.currentTurnUserId ? String(habit.currentTurnUserId) : null,
    turnPassedTo: null,
  };

  const checkin = await HabitCheckin.create({
    habit: habitId,
    day,
    note: note || '',
    emoji: emoji || '',
    user: actor.userId,
    subtask: subtaskId,
    value: habit.goalType === 'quantitativo' ? value : null,
    team: actor.team,
  });

  if (habit.type === 'alternado') {
    const otherUser = await User.findOne({ _id: { $ne: actor.userId }, includeInHabits: true, team: habit.team });
    if (otherUser) {
      await Habit.updateOne({ _id: habit._id }, { currentTurnUserId: otherUser._id });
      before.turnPassedTo = String(otherUser._id);
    }
  }

  const botAction = await recordBotAction(actor, { kind: 'checkinHabit', itemType: 'HabitCheckin', item: checkin, before });
  await announceItemChanged(actor, { itemType: 'HabitCheckin', itemId: checkin._id, change: 'created' });

  const populated = await checkin.populate(CHECKIN_POPULATE);

  if (['casal', 'espelhado'].includes(habit.type)) {
    notifyPartnerNudge(checkin, habit).catch((err) => console.error('Falha ao notificar parceiro:', err.message));
  } else if (habit.type === 'colaborativo') {
    notifyCollaborativeNudge(checkin, habit).catch((err) => console.error('Falha ao notificar parceiro:', err.message));
  }

  return { checkin: populated, habit, before, botAction };
}

module.exports = { checkinHabit, CHECKIN_POPULATE };
