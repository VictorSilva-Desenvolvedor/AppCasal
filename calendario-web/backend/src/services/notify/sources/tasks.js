// Família C, o que falta além de abrir e fechar o período (catalogo-completo).
// Vai para a dona da lista.
//
// - C.semanal-parada: quinta, 18h; domingo, 10h, só se ainda houver pendente.
//   A tarefa semanal não tem dia: "fecha no domingo" vem do zeramento de
//   segunda
// - C.mensal-parada: dia 25, 18h; último dia do mês, 10h
// - C.unica-parada: tarefa única aberta completa 7, 14 e 30 dias, às 18h
const TaskItem = require('../../../models/TaskItem');
const { PRIORITY, defineType } = require('../catalog');
const { ensureTaskItemsReset } = require('../../taskItemResetService');
const { addDaysToKey, dayOfWeekFromKey, daysBetweenKeys, dayKeyFromDate, zonedDateTime } = require('../../../utils/dayKey');
const { TIMES } = require('../timetable');
const { plural, joinList } = require('../wording');
const { notPausedOn, isPausedOn } = require('../../../utils/pause');

const HOUR = 60 * 60 * 1000;
const LINK = '/app/tarefas';
const THURSDAY = 4;
const SUNDAY = 0;

// A pausada no dia (acoes-completas) não conta como parada.
async function openTasks(team, userId, kind, day) {
  await ensureTaskItemsReset().catch((err) => console.error('[avisos] virada das tarefas falhou:', err.message));
  const paused = day ? notPausedOn(day) : {};
  return TaskItem.find({ team, belongsTo: userId, kind, completed: false, ...paused }).sort({ order: 1, createdAt: 1 });
}

const lastDayOfMonth = (dayKey) => {
  const [y, m] = dayKey.split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return addDaysToKey(next, -1);
};

function staleType({ code, kind, soundGroup = 'atencao', when, text }) {
  defineType({
    code,
    family: 'C',
    soundGroup,
    priority: PRIORITY.routine,
    validityMs: 3 * HOUR,
    load: async (job) => ({ tasks: await openTasks(job.team, job.user, kind, job.day) }),
    isDone: (data) => data.tasks.length === 0,
    build: (job, { tasks }) => ({ ...text(tasks, job.day), link: LINK, facts: { kind, day: job.day, open: tasks.map((t) => t.title) } }),
    planDay: async ({ user, dayKey }) => {
      const at = when(dayKey);
      if (!at) return [];
      if ((await openTasks(user.team, user._id, kind, dayKey)).length === 0) return [];
      return [{ key: [code, user._id, dayKey].join(':'), sendAt: zonedDateTime(dayKey, at), tag: `${code}:${dayKey}`, link: LINK }];
    },
  });
}

staleType({
  code: 'C.semanal-parada',
  kind: 'semanal',
  when: (dayKey) => {
    const dow = dayOfWeekFromKey(dayKey);
    if (dow === THURSDAY) return TIMES.staleTasks;
    if (dow === SUNDAY) return TIMES.staleTasksLast;
    return null;
  },
  text: (tasks, day) => ({
    title: `${plural(tasks.length, 'tarefa da semana aberta', 'tarefas da semana abertas')}`,
    body: `A semana fecha ${dayOfWeekFromKey(day) === SUNDAY ? 'hoje' : 'no domingo'}: ${joinList(tasks.map((t) => t.title))}.`,
  }),
});

staleType({
  code: 'C.mensal-parada',
  kind: 'mensal',
  when: (dayKey) => {
    if (dayKey === lastDayOfMonth(dayKey)) return TIMES.staleTasksLast;
    if (dayKey.slice(8, 10) === '25') return TIMES.staleTasks;
    return null;
  },
  text: (tasks, day) => {
    const left = daysBetweenKeys(day, lastDayOfMonth(day));
    return {
      title: `${plural(tasks.length, 'tarefa do mês aberta', 'tarefas do mês abertas')}`,
      body: `${left === 0 ? 'O mês fecha hoje' : `Faltam ${plural(left, 'dia', 'dias')}`}: ${joinList(tasks.map((t) => t.title))}.`,
    };
  },
});

const STALE_DAYS = [7, 14, 30];
defineType({
  code: 'C.unica-parada',
  family: 'C',
  soundGroup: 'sistema',
  priority: PRIORITY.routine,
  validityMs: 3 * HOUR,
  load: (job) => TaskItem.findById(job.itemId),
  isDone: (task, job) => task.completed || Boolean(job.day && isPausedOn(task, job.day)),
  build: (job, task) => ({
    title: `Há ${job.basis.days} dias na lista`,
    body: `${task.title}.`,
    link: `${LINK}?item=${task._id}`,
    facts: { task: task.title, days: job.basis.days },
  }),
  planDay: async ({ user, dayKey }) => {
    const tasks = await TaskItem.find({ team: user.team, belongsTo: user._id, kind: 'unica', completed: false, ...notPausedOn(dayKey) });
    return tasks
      .map((t) => ({ t, days: daysBetweenKeys(dayKeyFromDate(t.createdAt), dayKey) }))
      .filter(({ days }) => STALE_DAYS.includes(days))
      .map(({ t, days }) => ({
        key: ['C.unica-parada', user._id, t._id, days].join(':'),
        itemType: 'TaskItem',
        itemId: t._id,
        basis: { days },
        sendAt: zonedDateTime(dayKey, TIMES.staleTasks),
        tag: `C.unica-parada:${t._id}`,
        link: `${LINK}?item=${t._id}`,
      }));
  },
});
