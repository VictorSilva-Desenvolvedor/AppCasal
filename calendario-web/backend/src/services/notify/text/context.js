// O contexto do dia de uma pessoa para a IA dos avisos (texto-por-ia).
//
// Devolve:
// - forAi: o que vai para a IA. Só nomes, contagens, o nome da emoção e as
//   últimas linhas. Nunca dinheiro, a nota escrita nem o motivo do humor
//   (resposta 2 do plano: só o nome da emoção sai do servidor).
// - knownNames: os nomes do casal (pessoas, hábitos, compromissos, tarefas),
//   para o conferente reconhecer um nome que não é do aviso. Não vai para a IA.
// - people: os nomes das duas pessoas (sempre permitidos na linha).
// - recent: as últimas 30 linhas da IA enviadas à pessoa (filtro de repetição).
const User = require('../../../models/User');
const { notPausedOn } = require('../../../utils/pause');
const Habit = require('../../../models/Habit');
const HabitCheckin = require('../../../models/HabitCheckin');
const Event = require('../../../models/Event');
const TaskItem = require('../../../models/TaskItem');
const EmotionEntry = require('../../../models/EmotionEntry');
const NotificationJob = require('../../../models/NotificationJob');
const { habitsForUserOnDay } = require('../habitDay');
const { dayKeyFromDate, timeKeyFromDate } = require('../../../utils/dayKey');
const { weekdayName } = require('../wording');
const { EMOTION_LABELS } = require('../../../constants/emotions');
const { RECENT_LIMIT } = require('./repeat');

const PROMPT_LINES = 15;

function partOfDay(now) {
  const hour = Number(timeKeyFromDate(now).slice(0, 2));
  if (hour < 12) return 'manhã';
  if (hour < 18) return 'tarde';
  return 'noite';
}

const emotionName = (entry) => (entry ? (EMOTION_LABELS[entry.emotion]?.label || entry.emotion).toLowerCase() : null);

async function lastMood(userId, day) {
  if (!userId) return null;
  const entry = await EmotionEntry.findOne({ user: userId, day }).sort({ createdAt: -1 }).select('emotion').lean();
  return emotionName(entry);
}

async function dailyTasks(team, userId, day) {
  if (!userId) return { done: 0, total: 0 };
  const tasks = await TaskItem.find({ team, belongsTo: userId, kind: 'diaria', ...notPausedOn(day) }).select('completed').lean();
  return { done: tasks.filter((t) => t.completed).length, total: tasks.length };
}

// As últimas linhas da IA que já saíram para a pessoa, da mais antiga à mais nova.
async function recentLines(userId, limit = RECENT_LIMIT) {
  const jobs = await NotificationJob.find({ user: userId, status: { $in: ['sent', 'answered'] }, bodySource: 'ai' })
    .sort({ sentAt: -1 })
    .limit(limit)
    .select('body')
    .lean();
  return jobs.map((j) => j.body).filter(Boolean).reverse();
}

async function knownNamesOf(team) {
  const [users, habits, events, tasks] = await Promise.all([
    User.find({ team }).select('name').lean(),
    Habit.find({ team }).select('name').lean(),
    Event.find({ team }).select('title').limit(1000).lean(),
    TaskItem.find({ team }).select('title').limit(1000).lean(),
  ]);
  const names = [...users.map((u) => u.name), ...habits.map((h) => h.name), ...events.map((e) => e.title), ...tasks.map((t) => t.title)];
  return [...new Set(names.filter((n) => n && n.trim().length >= 3))];
}

async function buildDayContext({ user, now = new Date() }) {
  const person = user && user.team ? user : await User.findById(user);
  const day = dayKeyFromDate(now);
  const partner = await User.findOne({ team: person.team, _id: { $ne: person._id }, includeInHabits: true }).select('name').lean();

  const habits = await habitsForUserOnDay(person, day);
  const mine = await dailyTasks(person.team, person._id, day);
  const theirs = await dailyTasks(person.team, partner && partner._id, day);
  const partnerHabits = partner ? await HabitCheckin.distinct('habit', { user: partner._id, day }) : [];
  const recent = await recentLines(person._id);

  return {
    forAi: {
      person: person.name,
      partner: partner ? partner.name : null,
      moment: { weekday: weekdayName(day), part: partOfDay(now) },
      today: {
        tasksDone: mine.done,
        tasksTotal: mine.total,
        habitsDone: habits.filter((h) => h.done).map((h) => h.habit.name),
        habitsPending: habits.filter((h) => !h.done).map((h) => h.habit.name),
      },
      partnerToday: { tasksDone: theirs.done, habitsDone: partnerHabits.length },
      mood: { mine: await lastMood(person._id, day), partner: await lastMood(partner && partner._id, day) },
      recentLines: recent.slice(-PROMPT_LINES),
    },
    knownNames: await knownNamesOf(person.team),
    people: [person.name, ...(partner ? [partner.name] : [])],
    recent,
  };
}

module.exports = { buildDayContext, recentLines, PROMPT_LINES };
