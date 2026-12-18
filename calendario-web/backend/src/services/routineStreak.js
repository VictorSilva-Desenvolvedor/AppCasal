const { mondayStartKey, addDaysToKey } = require('../utils/dayKey');

// A sequência da rotina (habito-tarefa): quantas semanas cheias seguidas.
// Função pura, refeita do zero a cada mudança ("recalcular" é chamar de novo):
// - semana pulada (Routine.skippedWeeks) não soma nem quebra;
// - semana cheia (dias marcados >= dias da rotina) soma, em qualquer dia dela;
// - semana fechada e incompleta zera;
// - a semana corrente nunca quebra (ainda dá tempo).
// Na semana em que a rotina começou, só contam os dias da rotina a partir do
// começo; sem nenhum, a semana não entra na conta.
// Devolve { current, best, currentStartDay } (segunda-feira do começo da atual).
function routineStreak(routine, doneDays, todayKey) {
  const firstWeek = mondayStartKey(routine.startDay);
  const thisWeek = mondayStartKey(todayKey);
  const skipped = new Set(routine.skippedWeeks || []);
  const days = new Set(doneDays.filter((d) => d >= routine.startDay && d <= todayKey));

  let current = 0;
  let best = 0;
  let currentStartDay = null;
  for (let week = firstWeek; week <= thisWeek; week = addDaysToKey(week, 7)) {
    if (skipped.has(week)) continue;
    const expected =
      week === firstWeek
        ? routine.daysOfWeek.filter((dow) => addDaysToKey(week, (dow + 6) % 7) >= routine.startDay).length
        : routine.daysOfWeek.length;
    if (expected === 0) continue;

    let done = 0;
    for (let i = 0; i < 7; i += 1) if (days.has(addDaysToKey(week, i))) done += 1;

    if (done >= expected) {
      if (current === 0) currentStartDay = week;
      current += 1;
      best = Math.max(best, current);
    } else if (week !== thisWeek) {
      current = 0;
      currentStartDay = null;
    }
  }
  return { current, best, currentStartDay };
}

module.exports = { routineStreak };
