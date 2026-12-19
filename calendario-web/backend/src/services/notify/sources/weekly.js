// Resumo semanal e parcial do casal (catalogo-completo, família H). A semana
// do aviso vai de segunda a domingo. Os dias que passaram vêm do placar
// gravado antes de cada virada (DailyScore); o dia de hoje é contado agora.
//
// - H.semanal: domingo, 19h, para cada um: hábitos feitos de esperados,
//   tarefas feitas e o melhor dia. O resumo inteiro do casal vai para a
//   conversa como fala do robô (pergunta 5: a); o relógio chama
//   `postWeeklyToConversation` na mesma hora
// - H.casal-semana: quarta, 20h, os pontos (tarefas + hábitos) dos dois desde
//   segunda. Sem dados na semana, não sai
const User = require('../../../models/User');
const TaskItem = require('../../../models/TaskItem');
const DailyScore = require('../../../models/DailyScore');
const BotMessage = require('../../../models/BotMessage');
const { PRIORITY, defineType } = require('../catalog');
const { addDaysToKey, dayOfWeekFromKey, mondayStartKey, zonedDateTime } = require('../../../utils/dayKey');
const { TIMES } = require('../timetable');
const { plural, joinList, money, weekdayName } = require('../wording');
const { scoreFor } = require('../../dailyScore');

const HOUR = 60 * 60 * 1000;
const SUNDAY = 0;
const WEDNESDAY = 3;

// A semana da pessoa até `dayKey` (inclusive), desde a segunda.
async function weekScore(user, dayKey) {
  const monday = mondayStartKey(dayKey);
  const stored = await DailyScore.find({ user: user._id, day: { $gte: monday, $lte: dayKey } }).lean();
  const byDay = new Map(stored.map((s) => [s.day, s]));
  if (!byDay.has(dayKey)) {
    const { openHabits, openTasks, ...today } = await scoreFor(user, dayKey);
    byDay.set(dayKey, { day: dayKey, ...today });
  }
  const days = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
  const sum = (field) => days.reduce((acc, d) => acc + (d[field] || 0), 0);

  // As tarefas que não são diárias guardam a hora em que foram feitas.
  const otherTasks = await TaskItem.countDocuments({
    team: user.team,
    belongsTo: user._id,
    routine: null,
    kind: { $ne: 'diaria' },
    completed: true,
    completedAt: { $gte: zonedDateTime(monday, '00:00'), $lt: zonedDateTime(addDaysToKey(dayKey, 1), '00:00') },
  });

  let bestDay = null;
  let best = 0;
  for (const d of days) {
    const points = (d.tasksDone || 0) + (d.habitsDone || 0);
    if (points > best) {
      best = points;
      bestDay = d.day;
    }
  }
  return {
    monday,
    habitsDone: sum('habitsDone'),
    habitsTotal: sum('habitsTotal'),
    tasksDone: sum('tasksDone') + otherTasks,
    points: sum('tasksDone') + sum('habitsDone') + otherTasks,
    bestDay,
  };
}

const hasData = (w) => w.points > 0 || w.habitsTotal > 0;

function weekLine(w) {
  return `${w.habitsDone} de ${plural(w.habitsTotal, 'hábito', 'hábitos')}, ${plural(w.tasksDone, 'tarefa', 'tarefas')}`;
}

async function partnerOf(user) {
  return User.findOne({ team: user.team, includeInHabits: true, _id: { $ne: user._id } });
}

defineType({
  code: 'H.semanal',
  family: 'H',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 3 * HOUR,
  load: async (job) => {
    const user = await User.findById(job.user);
    return user ? { week: await weekScore(user, job.day) } : null;
  },
  isDone: ({ week }) => !hasData(week),
  build: (job, { week }) => ({
    title: `Semana: ${weekLine(week)}`,
    body: week.bestDay ? `Melhor dia: ${weekdayName(week.bestDay)}.` : 'O resumo inteiro está na conversa.',
    link: '/app',
    facts: { monday: week.monday, habits: [week.habitsDone, week.habitsTotal], tasks: week.tasksDone },
  }),
  planDay: async ({ user, dayKey }) => {
    if (dayOfWeekFromKey(dayKey) !== SUNDAY) return [];
    if (!hasData(await weekScore(user, dayKey))) return [];
    return [{ key: ['H.semanal', user._id, dayKey].join(':'), sendAt: zonedDateTime(dayKey, TIMES.weekly), tag: `H.semanal:${dayKey}`, link: '/app' }];
  },
});

defineType({
  code: 'H.casal-semana',
  family: 'H',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 90 * 60 * 1000,
  load: async (job) => {
    const user = await User.findById(job.user);
    if (!user) return null;
    const partner = await partnerOf(user);
    return { mine: await weekScore(user, job.day), partner, theirs: partner ? await weekScore(partner, job.day) : null };
  },
  isDone: ({ mine, theirs }) => !hasData(mine) && !(theirs && hasData(theirs)),
  build: (job, { mine, partner, theirs }) => ({
    title: `Até ${weekdayName(job.day)}: você ${mine.points}${theirs ? `, ${partner.name} ${theirs.points}` : ''}`,
    body: 'Pontos bordados na semana.',
    link: '/app',
    facts: { mine: mine.points, theirs: theirs ? theirs.points : null },
  }),
  planDay: async ({ user, dayKey }) => {
    if (dayOfWeekFromKey(dayKey) !== WEDNESDAY) return [];
    const partner = await partnerOf(user);
    const mine = await weekScore(user, dayKey);
    const theirs = partner ? await weekScore(partner, dayKey) : null;
    if (!hasData(mine) && !(theirs && hasData(theirs))) return [];
    return [{ key: ['H.casal-semana', user._id, dayKey].join(':'), sendAt: zonedDateTime(dayKey, TIMES.coupleWeek), tag: `H.casal-semana:${dayKey}`, link: '/app' }];
  },
});

const ddmm = (dayKey) => `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
const TITLE = 'Resumo da semana';

// As linhas do resumo da semana do casal (a primeira é o título). Sem dado na
// semana: null. Valores do Financeiro só se ninguém do casal esconde valores.
// `withEmotions`: a contagem de humor (fica fora do grupo do WhatsApp, por
// regra de resumo-no-grupo).
async function weeklyLines({ team, dayKey, withEmotions = true }) {
  const { summarizeHabits, summarizeFinance, summarizeEmotions } = require('../../weeklySummary');
  const { hidesValues } = require('./bills');
  const monday = mondayStartKey(dayKey);
  const sunday = addDaysToKey(monday, 6);
  const heading = `${TITLE} (${ddmm(monday)} a ${ddmm(sunday)})`;

  const people = await User.find({ team, includeInHabits: true }).sort({ createdAt: 1 });
  const lines = [heading];
  let any = false;
  for (const person of people) {
    const w = await weekScore(person, dayKey);
    if (!hasData(w)) continue;
    any = true;
    lines.push(`${person.name}: ${weekLine(w)}${w.bestDay ? `. Melhor dia: ${weekdayName(w.bestDay)}` : ''}.`);
  }
  if (!any) return null;

  const habits = await summarizeHabits(team, monday, dayKey);
  const streaks = habits.items.filter((h) => h.currentStreak >= 3).map((h) => `${h.name} (${h.currentStreak})`);
  if (streaks.length) lines.push(`Sequências: ${joinList(streaks, 5)}.`);
  if (withEmotions) {
    const emotions = await summarizeEmotions(team, monday, dayKey);
    if (emotions.count) lines.push(`Humor registrado ${plural(emotions.count, 'vez', 'vezes')}.`);
  }
  const hide = (await Promise.all(people.map((p) => hidesValues(p._id)))).some(Boolean);
  if (!hide) {
    const finance = await summarizeFinance(team);
    if (finance.totalReceitas || finance.totalDespesas) lines.push(`Saldo do mês: ${money(finance.saldo)}.`);
  }
  return lines;
}

// O resumo inteiro do casal, como fala do robô na conversa. Uma vez por
// semana: se já existe a fala desta semana, não repete.
async function postWeeklyToConversation({ team, dayKey }) {
  const monday = mondayStartKey(dayKey);
  const heading = `${TITLE} (${ddmm(monday)} a ${ddmm(addDaysToKey(monday, 6))})`;
  if (await BotMessage.exists({ team, role: 'bot', text: { $regex: `^${heading.replace(/[()/]/g, '\\$&')}` } })) return null;
  const lines = await weeklyLines({ team, dayKey });
  if (!lines) return null;
  const { announce } = require('../../bot/conversation');
  return announce({ team, text: lines.join('\n') });
}

async function postWeeklyForAllTeams({ dayKey }) {
  for (const team of await User.distinct('team')) {
    try {
      await postWeeklyToConversation({ team, dayKey });
    } catch (err) {
      console.error(`[avisos] resumo da semana na conversa de ${team} falhou:`, err.message);
    }
  }
}

module.exports = { weekScore, weeklyLines, postWeeklyToConversation, postWeeklyForAllTeams };
