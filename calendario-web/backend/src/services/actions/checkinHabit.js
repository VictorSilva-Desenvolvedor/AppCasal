const HabitCheckin = require('../../models/HabitCheckin');
const Habit = require('../../models/Habit');
const { notifyPartnerNudge, notifyCollaborativeNudge, notifyIndividualCheckin } = require('../habitNudgeService');
const { dayKeyFromDate, addDaysToKey, mondayStartKey } = require('../../utils/dayKey');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');

const CHECKIN_POPULATE = [
  { path: 'user', select: 'name' },
  { path: 'reactions.user', select: 'name' },
];

// Marcar hábito. Mesmas regras da rota POST /api/habit-checkins: só hoje ou
// ontem (rotina: a semana corrente); hábito ativo do mesmo espaço; individual só pelo dono; três jeitos de
// marcar (etapa, quantidade, simples).
// O empurrãozinho ao par sai igual, venha do app ou do robô.
// Hábito de rotina (habito-tarefa): vale qualquer dia da semana corrente
// (segunda a domingo) até hoje, além de ontem, como todo hábito.
async function checkinHabit(actor, input = {}, { now = new Date() } = {}) {
  const { habit: habitId, day, note, emoji, subtask, value } = input;

  if (!habitId || !day) {
    throw actionError(400, 'Hábito e dia são obrigatórios');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw actionError(400, 'Dia inválido');
  }

  const todayKey = dayKeyFromDate(now);
  if (day > todayKey) {
    throw actionError(400, 'Não é possível fazer check-in de um dia futuro');
  }

  const habit = await Habit.findById(habitId);
  if (!habit || !habit.active || String(habit.team) !== actor.team) {
    throw actionError(404, 'Hábito não encontrado');
  }
  if (habit.type === 'individual' && String(habit.owner) !== actor.userId) {
    throw actionError(403, 'Este hábito individual não é seu');
  }

  // Check-in retroativo: só hoje ou ontem (na rotina, a semana toda).
  const yesterday = addDaysToKey(todayKey, -1);
  if (day < yesterday) {
    if (!habit.routine) throw actionError(400, 'Check-in retroativo só é permitido para hoje ou ontem');
    if (day < mondayStartKey(todayKey)) throw actionError(400, 'Na rotina, dá para marcar qualquer dia desta semana até hoje');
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

  // Rotina: a sequência é refeita na hora (habito-tarefa).
  if (habit.routine) {
    const { recalcRoutineStreak } = require('../routineStreakRecalc');
    await recalcRoutineStreak(habit, { todayKey });
  }

  // Desfazer só apaga a marcação: não há valor de antes a restaurar.
  const botAction = await recordBotAction(actor, { kind: 'checkinHabit', itemType: 'HabitCheckin', item: checkin });
  await announceItemChanged(actor, { itemType: 'HabitCheckin', itemId: checkin._id, change: 'created' });
  // Medição (medir-avisos): os avisos desta pessoa sobre o hábito (e a
  // rotina dele) enviados na última meia hora viram "feito depois".
  await require('../notify/marks').safeMarkDoneAfter({
    user: actor.userId,
    at: actor.at || new Date(),
    items: [{ itemType: 'Habit', itemId: habit._id }, habit.routine ? { itemType: 'Routine', itemId: habit.routine } : null],
  });

  const populated = await checkin.populate(CHECKIN_POPULATE);

  // O aviso ao par, pela porta única (habitNudgeService). Rotina entra uma
  // vez só no agrupado: quem avisa é a criação da rotina, não cada marcação.
  const warn = (err) => console.error('Falha ao avisar o parceiro:', err.message);
  if (['casal', 'espelhado'].includes(habit.type)) await notifyPartnerNudge(checkin, habit).catch(warn);
  else if (habit.type === 'colaborativo') await notifyCollaborativeNudge(checkin, habit).catch(warn);
  else if (!habit.routine) await notifyIndividualCheckin(checkin, habit).catch(warn);

  return { checkin: populated, habit, botAction };
}

module.exports = { checkinHabit, CHECKIN_POPULATE };
