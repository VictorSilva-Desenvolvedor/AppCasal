const { mondayStartKey, addDaysToKey, dayOfWeekFromKey } = require('./dayKey');

// Estado da rotina numa semana (segunda a domingo), função pura (habito-tarefa).
// `doneDays`: os dias (AAAA-MM-DD) em que o dono marcou o hábito da rotina.
// Fazer em outro dia da mesma semana conta: o que vale é quantos dias da semana
// têm marcação, não quais. Devolve:
// { weekStart, weekEnd, expected, done, complete, skipped, doneToday, plannedToday }.
function routineWeekState(routine, doneDays, todayKey) {
  const weekStart = mondayStartKey(todayKey);
  const weekEnd = addDaysToKey(weekStart, 6);
  const inWeek = new Set(doneDays.filter((d) => d >= weekStart && d <= weekEnd));
  const expected = routine.daysOfWeek.length;
  const done = inWeek.size;
  return {
    weekStart,
    weekEnd,
    expected,
    done,
    complete: done >= expected,
    skipped: (routine.skippedWeeks || []).includes(weekStart),
    doneToday: inWeek.has(todayKey),
    plannedToday: routine.daysOfWeek.includes(dayOfWeekFromKey(todayKey)),
  };
}

module.exports = { routineWeekState };
