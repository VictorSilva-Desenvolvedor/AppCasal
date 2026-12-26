// "Que hábitos esta pessoa tem hoje, e já fez?" (avisos-essenciais). Usado
// pelos avisos de hábito e pelos dois resumos do dia.
const Habit = require('../../models/Habit');
const HabitCheckin = require('../../models/HabitCheckin');
const User = require('../../models/User');
const {
  isDayExpected,
  isPeriodComplete,
  resolveTargetUsersAndCompletion,
} = require('../habitStreakService');
const { addDaysToKey, weekStartKey, dayOfWeekFromKey } = require('../../utils/dayKey');
const { isPausedOn } = require('../../utils/pause');

const isWeekly = (habit) => habit.frequency?.kind === 'vezes_por_semana';

// Hábito de "N vezes por semana": quantos dias da semana (domingo a sábado,
// como a avaliação da sequência) já foram feitos antes de hoje.
async function weekProgress(habit, dayKey, users) {
  const start = weekStartKey(dayKey);
  let done = 0;
  if (start < dayKey) {
    const checkins = await HabitCheckin.find({ habit: habit._id, day: { $gte: start, $lt: dayKey } });
    for (let day = start; day < dayKey; day = addDaysToKey(day, 1)) {
      if (isPeriodComplete(habit, day, checkins.filter((c) => c.day === day), users)) done += 1;
    }
  }
  const goal = habit.frequency.timesPerWeek || 1;
  const daysLeft = 7 - dayOfWeekFromKey(dayKey); // contando hoje
  return { done, goal, needed: Math.max(0, goal - done), daysLeft };
}

function habitUsers(team) {
  return User.find({ team, includeInHabits: true });
}

// Um hábito para uma pessoa num dia: null se não vale para ela hoje; senão
// { habit, done, week? }. Hábito semanal vale enquanto a meta não foi batida.
async function habitStateFor(habit, user, dayKey, users) {
  if (!habit || !habit.active) return null;
  // Pausado no dia (acoes-completas): nem o hábito semanal vale.
  if (isPausedOn(habit, dayKey)) return null;
  const people = users || (await habitUsers(habit.team));
  const targets = await resolveTargetUsersAndCompletion(habit, dayKey, people);
  const mine = targets.find((t) => String(t.user._id) === String(user._id || user));
  if (!mine) return null;
  if (isWeekly(habit)) {
    const week = await weekProgress(habit, dayKey, people);
    if (week.needed === 0) return null;
    return { habit, done: mine.done, week };
  }
  if (!isDayExpected(habit, dayKey)) return null;
  return { habit, done: mine.done };
}

// Todos os hábitos da pessoa que valem no dia, com "já fez?". O hábito de uma
// rotina fica de fora: ele aparece como rotina (routineDay.js).
async function habitsForUserOnDay(user, dayKey) {
  const users = await habitUsers(user.team);
  if (!users.some((u) => String(u._id) === String(user._id))) return [];
  const habits = await Habit.find({ team: user.team, active: true, routine: null }).sort({ createdAt: 1 });
  const states = [];
  for (const habit of habits) {
    const state = await habitStateFor(habit, user, dayKey, users);
    if (state) states.push(state);
  }
  return states;
}

module.exports = { isWeekly, habitStateFor, habitsForUserOnDay };
