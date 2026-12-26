// Placar do dia por pessoa (catalogo-completo, Missão 22).
//
// - scoreFor(user, dayKey): a conta de agora (tarefas diárias, hábitos e
//   rotinas do dia), sem gravar. Usado pelo placar do meio-dia e pelo dia de
//   hoje do resumo da semana.
// - recordScoresBeforeReset(todayKey): grava o placar de ontem de quem ainda
//   tem diária por zerar. Chamado pela virada, antes de zerar.
const DailyScore = require('../models/DailyScore');
const TaskItem = require('../models/TaskItem');
const User = require('../models/User');
const { addDaysToKey } = require('../utils/dayKey');

async function scoreFor(user, dayKey) {
  // Exigidos aqui: notify/* exige taskItemResetService, que exige este arquivo.
  const { habitsForUserOnDay } = require('./notify/habitDay');
  const { routinesForUserOnDay } = require('./notify/routineDay');
  const { notPausedOn } = require('../utils/pause');
  const tasks = await TaskItem.find({ team: user.team, belongsTo: user._id, kind: 'diaria', routine: null, ...notPausedOn(dayKey) }).sort({ order: 1, createdAt: 1 });
  const habits = await habitsForUserOnDay(user, dayKey);
  const routines = await routinesForUserOnDay(user, dayKey);
  const openTasks = tasks.filter((t) => !t.completed);
  return {
    tasksDone: tasks.length - openTasks.length,
    tasksTotal: tasks.length,
    habitsDone: habits.filter((h) => h.done).length + routines.filter((r) => r.done).length,
    habitsTotal: habits.length + routines.length,
    openHabits: [...habits.filter((h) => !h.done).map((h) => h.habit.name), ...routines.filter((r) => !r.done).map((r) => r.routine.name)],
    openTasks: openTasks.map((t) => ({ title: t.title, period: t.period })),
  };
}

const pointsOf = (s) => (s ? s.tasksDone + s.habitsDone : 0);

// Quem tem diária ainda não zerada hoje: o "feito" dela ainda é o de ontem.
// Quem não tem diária nenhuma entra pelos hábitos. Quem já foi zerado e não
// tem placar fica sem (não dá mais para saber o que fez).
async function recordScoresBeforeReset(todayKey) {
  const day = addDaysToKey(todayKey, -1);
  const pending = new Set(
    (await TaskItem.distinct('belongsTo', { kind: 'diaria', lastResetKey: { $ne: null, $lt: todayKey } })).map(String)
  );
  const withDaily = new Set((await TaskItem.distinct('belongsTo', { kind: 'diaria' })).map(String));
  let recorded = 0;
  for (const user of await User.find({})) {
    const id = String(user._id);
    if (withDaily.has(id) && !pending.has(id)) continue;
    if (await DailyScore.exists({ user: user._id, day })) continue;
    try {
      const { openHabits, openTasks, ...score } = await scoreFor(user, day);
      if (score.tasksTotal === 0 && score.habitsTotal === 0) continue;
      await DailyScore.updateOne({ user: user._id, day }, { $setOnInsert: { team: user.team, ...score } }, { upsert: true });
      recorded++;
    } catch (err) {
      console.error(`[placar] ${user._id} em ${day} falhou:`, err.message);
    }
  }
  return recorded;
}

module.exports = { scoreFor, recordScoresBeforeReset, pointsOf };
