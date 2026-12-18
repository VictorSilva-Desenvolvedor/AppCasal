// Família B: hábitos (avisos-essenciais).
//
// - B.na-hora: no horário do hábito (ou na hora de costume aprendida), só nos
//   dias em que ele vale e só para quem ainda não fez a sua parte.
// - B.sequencia-em-risco: às 21h, um aviso por pessoa juntando o que falta.
const Habit = require('../../../models/Habit');
const HabitCheckin = require('../../../models/HabitCheckin');
const Settings = require('../../../models/Settings');
const { PRIORITY, defineType } = require('../catalog');
const { addDaysToKey, dayOfWeekFromKey, zonedDateTime } = require('../../../utils/dayKey');
const { habitStateFor, habitsForUserOnDay, isWeekly } = require('../habitDay');
const { learnUsualSchedule, USUAL } = require('../habitUsualTime');
const { itemLink } = require('../itemLink');
const { plural } = require('../wording');

const HOUR = 60 * 60 * 1000;
const OFF_SWITCH = { field: 'habitRemindersMuted', offWhen: true };

// Pelo módulo e na hora do uso: queue -> catalog -> types -> queue seria circular.
const isQuiet = (...args) => require('../queue').isQuiet(...args);

async function checkinsOf(habit, user, dayKey) {
  return HabitCheckin.find({
    habit: habit._id,
    user: user._id,
    day: { $gte: addDaysToKey(dayKey, -USUAL.windowDays), $lt: dayKey },
  }).select('day createdAt');
}

// A hora do aviso: a do hábito, ou a de costume. null = sem B.na-hora hoje.
async function reminderTimeFor(habit, user, dayKey, settings) {
  if (habit.reminderTime) return habit.reminderTime;
  const usual = learnUsualSchedule(await checkinsOf(habit, user, dayKey), dayKey);
  if (!usual.time) return null;
  if (isWeekly(habit) && !usual.weekdays.includes(dayOfWeekFromKey(dayKey))) return null;
  if (isQuiet(zonedDateTime(dayKey, usual.time), settings)) return null;
  return usual.time;
}

function streakLine(habit) {
  if (!habit.currentStreak) return 'Hoje ainda não foi marcado.';
  const unit = isWeekly(habit) ? ['semana', 'semanas'] : ['dia', 'dias'];
  return `Sequência de ${plural(habit.currentStreak, ...unit)}.`;
}

defineType({
  code: 'B.na-hora',
  family: 'B',
  soundGroup: 'atencao',
  priority: PRIORITY.routine,
  validityMs: 2 * HOUR,
  offSwitch: OFF_SWITCH,
  load: async (job) => {
    const habit = await Habit.findById(job.itemId);
    return habit && habit.active ? habit : null;
  },
  // Já fez (por qualquer um dos dois, quando vale para os dois), dia congelado,
  // ou o hábito deixou de valer hoje.
  isDone: async (habit, job) => {
    const state = await habitStateFor(habit, job.user, job.day);
    return !state || state.done;
  },
  basisOf: (habit) => ({ reminderTime: habit.reminderTime || null }),
  build: (job, habit) => ({ title: `Hora de ${habit.name}`, body: streakLine(habit), link: itemLink('habit', habit._id) }),
  planDay: async ({ user, dayKey }) => {
    const settings = await Settings.findOne({ user: user._id }).lean();
    const entries = [];
    for (const { habit, done } of await habitsForUserOnDay(user, dayKey)) {
      if (done) continue;
      const time = await reminderTimeFor(habit, user, dayKey, settings);
      if (!time) continue;
      entries.push({
        key: ['B.na-hora', user._id, habit._id, dayKey].join(':'),
        itemType: 'Habit',
        itemId: habit._id,
        basis: { reminderTime: habit.reminderTime || null },
        sendAt: zonedDateTime(dayKey, time),
        tag: `B:${habit._id}:${dayKey}`,
        link: itemLink('habit', habit._id),
      });
    }
    return entries;
  },
});

module.exports = { reminderTimeFor, checkinsOf };
