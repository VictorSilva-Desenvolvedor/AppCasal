// Placar do meio-dia e prévia de amanhã (catalogo-completo, família H).
// Chegam em silêncio (`sistema`), para a pessoa.
//
// - H.placar: 12h30 (flexível entre 11h30 e 13h30), feitas de totais de cada
//   um (tarefas diárias e hábitos do dia) e o que falta. Sem nada planejado
//   para hoje, não sai
// - H.previa: 20h30, compromissos, contas, tarefas da manhã e hábitos de
//   amanhã. A linha já dita hoje por outro aviso (véspera do compromisso ou da
//   conta) sai; sem linha, o aviso não sai
const User = require('../../../models/User');
const TaskItem = require('../../../models/TaskItem');
const NotificationJob = require('../../../models/NotificationJob');
const { PRIORITY, defineType } = require('../catalog');
const { addDaysToKey, zonedDateTime } = require('../../../utils/dayKey');
const { TIMES, PERIODS } = require('../timetable');
const { plural, joinList, hourLabel } = require('../wording');
const { scoreFor } = require('../../dailyScore');
const { openBills } = require('./bills');

const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;

async function partnerOf(user) {
  return User.findOne({ team: user.team, includeInHabits: true, _id: { $ne: user._id } });
}

const doneOf = (s) => s.tasksDone + s.habitsDone;
const totalOf = (s) => s.tasksTotal + s.habitsTotal;
const PERIOD_OF = { manha: 'da manhã', tarde: 'da tarde', noite: 'da noite' };

// "2 da tarde" quando as abertas são do mesmo período; senão "3 tarefas".
function openTasksLabel(open) {
  if (open.length === 0) return null;
  const periods = new Set(open.map((t) => t.period));
  const [only] = periods;
  if (periods.size === 1 && PERIOD_OF[only]) return `${open.length} ${PERIOD_OF[only]}`;
  return plural(open.length, 'tarefa', 'tarefas');
}

defineType({
  code: 'H.placar',
  family: 'H',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: HOUR,
  flexible: true,
  load: async (job) => {
    const user = await User.findById(job.user);
    if (!user) return null;
    const partner = await partnerOf(user);
    return { mine: await scoreFor(user, job.day), partner, theirs: partner ? await scoreFor(partner, job.day) : null };
  },
  isDone: ({ mine }) => totalOf(mine) === 0,
  build: (job, { mine, partner, theirs }) => {
    const parts = [`você ${doneOf(mine)} de ${totalOf(mine)}`];
    if (theirs && totalOf(theirs) > 0) parts.push(`${partner.name} ${doneOf(theirs)} de ${totalOf(theirs)}`);
    const missing = [...mine.openHabits, openTasksLabel(mine.openTasks)].filter(Boolean);
    return {
      title: `Meio do dia: ${parts.join(', ')}`,
      body: missing.length ? `Faltam ${joinList(missing)}.` : 'Tudo feito até agora.',
      link: '/app',
      facts: { mine: [doneOf(mine), totalOf(mine)], theirs: theirs ? [doneOf(theirs), totalOf(theirs)] : null },
    };
  },
  planDay: async ({ user, dayKey }) => {
    if (totalOf(await scoreFor(user, dayKey)) === 0) return [];
    return [{
      key: ['H.placar', user._id, dayKey].join(':'),
      sendAt: zonedDateTime(dayKey, TIMES.scoreboard),
      expiresAt: zonedDateTime(dayKey, '13:30'),
      tag: `H.placar:${dayKey}`,
      link: '/app',
    }];
  },
});

// O que outro aviso de hoje já disse sobre amanhã: compromissos e contas.
async function alreadySaid(user, dayKey) {
  const since = zonedDateTime(dayKey, '00:00');
  const sent = await NotificationJob.find({
    user: user._id || user,
    type: { $in: ['A.vespera', 'D.conta-vespera'] },
    status: 'sent',
    sentAt: { $gte: since },
  }).lean();
  return {
    events: new Set(sent.filter((j) => j.type === 'A.vespera').map((j) => String(j.itemId))),
    bills: new Set(sent.filter((j) => j.type === 'D.conta-vespera' && j.itemId).map((j) => String(j.itemId))),
    allBills: sent.some((j) => j.type === 'D.conta-vespera' && !j.itemId),
  };
}

async function buildPreview(user, dayKey) {
  const { eventsOfDay } = require('../summaries');
  const { habitsForUserOnDay } = require('../habitDay');
  const tomorrow = addDaysToKey(dayKey, 1);
  const said = await alreadySaid(user, dayKey);

  const events = (await eventsOfDay(user, tomorrow)).filter((e) => !said.events.has(String(e._id)));
  const bills = said.allBills ? [] : (await openBills(user.team, tomorrow)).filter((b) => !said.bills.has(String(b.id)));
  const morning = await TaskItem.countDocuments({ team: user.team, belongsTo: user._id, kind: 'diaria', routine: null, period: 'manha' });
  const habits = await habitsForUserOnDay(user, tomorrow);

  const lines = [];
  if (events.length) {
    const [first] = events;
    const text = first.time ? `${first.title} às ${hourLabel(first.time)}` : first.title;
    lines.push({ subject: 'events', text: events.length > 1 ? `${text} e mais ${events.length - 1}` : text });
  }
  if (morning) lines.push({ subject: 'tasks', text: `${plural(morning, 'tarefa', 'tarefas')} de manhã` });
  if (habits.length) lines.push({ subject: 'habits', text: plural(habits.length, 'hábito', 'hábitos') });
  if (bills.length) {
    lines.push({ subject: 'bills', text: `${joinList(bills.map((b) => b.name))} ${bills.length === 1 ? 'vence' : 'vencem'}` });
  }
  if (lines.length === 0) return null;
  const [head, ...rest] = lines;
  return {
    lines,
    title: `Amanhã: ${head.text}`,
    body: rest.length ? `${rest.map((l) => l.text).join('; ')}.` : 'É o que tem por enquanto.',
    facts: { day: tomorrow, lines: lines.map((l) => l.text) },
  };
}

defineType({
  code: 'H.previa',
  family: 'H',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 70 * MIN,
  flexible: true,
  load: async (job) => {
    const user = await User.findById(job.user);
    return user ? { preview: await buildPreview(user, job.day) } : null;
  },
  isDone: ({ preview }) => !preview,
  build: (job, { preview }) => ({ title: preview.title, body: preview.body, link: '/app', facts: preview.facts }),
  planDay: async ({ user, dayKey }) => {
    if (!(await buildPreview(user, dayKey))) return [];
    return [{
      key: ['H.previa', user._id, dayKey].join(':'),
      sendAt: zonedDateTime(dayKey, TIMES.preview),
      expiresAt: zonedDateTime(dayKey, '21:40'),
      tag: `H.previa:${dayKey}`,
      link: '/app',
    }];
  },
});

module.exports = { buildPreview, openTasksLabel, PERIODS };
