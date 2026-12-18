const Routine = require('../models/Routine');
const Habit = require('../models/Habit');
const HabitCheckin = require('../models/HabitCheckin');
const { addDaysToKey, todayKeyInTimezone } = require('../utils/dayKey');
const { routineStreak } = require('./routineStreak');

// Refaz a sequência do hábito de uma rotina a partir das marcações do dono
// (habito-tarefa) e grava nos campos que a tela já lê. Chamado ao marcar,
// desmarcar, pular a semana e na virada do dia. Hábito sem rotina: nada muda.
async function recalcRoutineStreak(habitOrId, { todayKey = todayKeyInTimezone() } = {}) {
  const habit = habitOrId && habitOrId.routine !== undefined ? habitOrId : await Habit.findById(habitOrId);
  if (!habit || !habit.routine) return null;
  const routine = await Routine.findById(habit.routine);
  if (!routine) return null;

  const checkins = await HabitCheckin.find({ habit: habit._id, user: routine.owner }, 'day');
  const streak = routineStreak(routine, checkins.map((c) => c.day), todayKey);
  await Habit.updateOne(
    { _id: habit._id },
    {
      currentStreak: streak.current,
      bestStreak: streak.best,
      currentStreakStartDay: streak.currentStartDay,
      lastEvaluatedDay: addDaysToKey(todayKey, -1),
    }
  );
  return streak;
}

module.exports = { recalcRoutineStreak };
