// Consulta de hábitos (consultas-do-robo): os que valem no dia (por
// isDayExpected), feitos ou não pela pessoa, com a sequência atual. Da
// pessoa: os do casal e os individuais dela. No grupo, sempre de quem
// perguntou (hábito individual do par não aparece). Hábito de rotina fica
// de fora, como na tela inicial (a rotina tem linha própria).
const Habit = require('../../../models/Habit');
const User = require('../../../models/User');
const { isDayExpected, resolveTargetUsersAndCompletion } = require('../../habitStreakService');

async function queryHabits({ team, askerId, personId, from, audience }) {
  const who = audience && audience.where === 'group' ? String(askerId) : String(personId);
  const users = await User.find({ team }).select('name');
  const person = users.find((u) => String(u._id) === who);
  const habits = (await Habit.find({ team, active: true, routine: null }).sort({ createdAt: 1 })).filter(
    (h) => (h.type !== 'individual' || String(h.owner) === who) && isDayExpected(h, from)
  );
  const items = [];
  for (const habit of habits) {
    const targets = await resolveTargetUsersAndCompletion(habit, from, users);
    const mine = targets.find((t) => String(t.user._id) === who);
    if (!mine) continue;
    items.push({ id: String(habit._id), name: habit.name, done: Boolean(mine.done), streak: habit.currentStreak || 0, habit });
  }
  return { items, day: from, personId: who, personName: who === String(askerId) ? null : person && person.name };
}

module.exports = { queryHabits };
