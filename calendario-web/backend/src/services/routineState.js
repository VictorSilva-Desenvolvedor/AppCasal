const Routine = require('../models/Routine');
const HabitCheckin = require('../models/HabitCheckin');
const { mondayStartKey } = require('../utils/dayKey');
const { routineWeekState } = require('../utils/routineWeek');

// Os dias marcados pelo dono no hábito de cada rotina, desde `fromKey`.
async function doneDaysByRoutine(routines, fromKey) {
  const habitIds = routines.map((r) => r.habit).filter(Boolean);
  const checkins = habitIds.length
    ? await HabitCheckin.find({ habit: { $in: habitIds }, day: { $gte: fromKey } }, 'habit user day')
    : [];
  const out = new Map();
  for (const routine of routines) {
    const days = checkins
      .filter((c) => String(c.habit) === String(routine.habit) && String(c.user) === String(routine.owner))
      .map((c) => c.day);
    out.set(String(routine._id), days);
  }
  return out;
}

// Estado da semana de cada rotina, por identificador da rotina.
async function weekStates(routines, todayKey) {
  const days = await doneDaysByRoutine(routines, mondayStartKey(todayKey));
  const out = new Map();
  for (const routine of routines) out.set(String(routine._id), routineWeekState(routine, days.get(String(routine._id)), todayKey));
  return out;
}

// A tarefa de rotina não guarda o próprio "feita": é lido das marcações da
// semana. Recebe documentos de tarefa e devolve objetos, com `completed`
// calculado e `routineWeek` ({ done, expected, skipped, doneToday }) nas de rotina.
async function withRoutineState(tasks, todayKey) {
  const ids = [...new Set(tasks.filter((t) => t.routine).map((t) => String(t.routine)))];
  const routines = ids.length ? await Routine.find({ _id: { $in: ids } }) : [];
  const states = await weekStates(routines, todayKey);
  return tasks.map((task) => {
    const plain = typeof task.toObject === 'function' ? task.toObject() : { ...task };
    const state = task.routine ? states.get(String(task.routine)) : null;
    if (!state) return plain;
    const { done, expected, skipped, doneToday, complete } = state;
    return { ...plain, completed: complete, routineWeek: { done, expected, skipped, doneToday } };
  });
}

module.exports = { weekStates, withRoutineState, doneDaysByRoutine };
