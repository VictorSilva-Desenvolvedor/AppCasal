// Família E: casal (avisos-essenciais). Os demais tipos da família, e a porta
// única do "parceiro fez", são de catalogo-completo (sources/couple.js e
// partnerActivity.js).
const { PRIORITY, defineType } = require('../catalog');
const { notPausedOn } = require('../../../utils/pause');

const MIN = 60 * 1000;

// - E.bloco-fechado: quando todas as tarefas diárias de um bloco (manhã,
//   tarde ou noite) da lista de alguém foram feitas, o par recebe um aviso só,
//   2 minutos depois (tempo de desmarcar um toque errado). Uma vez por pessoa,
//   bloco e dia. Quem concluiu a última tarefa não recebe.
// - E.tarefa-feita: concluir uma tarefa sem bloco ("o dia todo", avulsa,
//   semanal, mensal) avisa o par, uma por tarefa, 2 minutos depois. Quem
//   concluiu não recebe.
const TaskItem = require('../../../models/TaskItem');
const User = require('../../../models/User');
const { ensureTaskItemsReset } = require('../../taskItemResetService');
const { dayKeyFromDate } = require('../../../utils/dayKey');
const { PERIODS, PERIOD_KEYS, PARTNER_DELAY_MS } = require('../timetable');
const { plural, rotate } = require('../wording');

const HOUR = 60 * MIN;

const resetFirst = () =>
  ensureTaskItemsReset().catch((err) => console.error('[avisos] virada das tarefas falhou:', err.message));

// O bloco de uma pessoa: as diárias do período e, se todas feitas, a última.
// A pausada no dia (acoes-completas) não conta no bloco.
async function blockState({ team, ownerId, period, day = dayKeyFromDate(new Date()) }) {
  await resetFirst();
  const tasks = await TaskItem.find({ team, belongsTo: ownerId, kind: 'diaria', period, ...notPausedOn(day) });
  const closed = tasks.length > 0 && tasks.every((t) => t.completed && t.completedAt);
  if (!closed) return { tasks, closed: false, last: null };
  const last = tasks.reduce((a, b) => (b.completedAt > a.completedAt ? b : a));
  return { tasks, closed: true, last };
}

const sameUser = (a, b) => Boolean(a) && Boolean(b) && String(a._id || a) === String(b._id || b);

defineType({
  code: 'E.bloco-fechado',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 2 * HOUR,
  load: async (job) => {
    const owner = await User.findById(job.basis.owner, 'name');
    if (!owner) return null;
    return { owner, ...(await blockState({ team: job.team, ownerId: owner._id, period: job.basis.period, day: job.day || undefined })) };
  },
  // Alguma tarefa voltou a ficar pendente, ou quem fechou foi quem receberia.
  isDone: (data, job) => !data.closed || sameUser(data.last.completedBy, job.user),
  build: (job, data) => {
    const n = data.tasks.length;
    return {
      title: `${data.owner.name} fechou a ${PERIODS[job.basis.period].label.toLowerCase()}`,
      body: rotate(job.day || dayKeyFromDate(new Date()), [
        `${n} de ${plural(n, 'tarefa feita', 'tarefas feitas')}.`,
        n === 1 ? 'A única tarefa do bloco está feita.' : `Todas as ${n} tarefas do bloco feitas.`,
        n === 1 ? 'Bloco com 1 tarefa, feita.' : `Bloco completo: ${n} tarefas.`,
      ]),
      link: '/app/tarefas',
    };
  },
  ai: {
    facts: (job, data) => ({ partner: data.owner.name, period: PERIODS[job.basis.period].label.toLowerCase(), tasks: data.tasks.length }),
  },
  planDay: async ({ user, dayKey }) => {
    const owners = await User.find({ team: user.team, _id: { $ne: user._id } }, 'name');
    const entries = [];
    for (const owner of owners) {
      for (const period of PERIOD_KEYS) {
        const { closed, last } = await blockState({ team: user.team, ownerId: owner._id, period, day: dayKey });
        if (!closed || dayKeyFromDate(last.completedAt) !== dayKey || sameUser(last.completedBy, user)) continue;
        entries.push({
          key: ['E.bloco-fechado', user._id, owner._id, dayKey, period].join(':'),
          basis: { owner: String(owner._id), period },
          sendAt: new Date(last.completedAt.getTime() + PARTNER_DELAY_MS),
          tag: `E.bloco-fechado:${owner._id}:${period}:${dayKey}`,
          link: '/app/tarefas',
        });
      }
    }
    return entries;
  },
});

const hasNoBlock = (task) => task.kind !== 'diaria' || !task.period || task.period === 'dia-todo';

defineType({
  code: 'E.tarefa-feita',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 2 * HOUR,
  load: (job) => TaskItem.findById(job.itemId).populate('completedBy', 'name'),
  isDone: (task, job) => !task.completed || sameUser(task.completedBy, job.user),
  basisOf: (task) => ({ completedAt: task.completedAt ? task.completedAt.toISOString() : null }),
  build: (job, task) => ({
    title: `${task.completedBy?.name ?? 'Seu par'} concluiu uma tarefa`,
    body: `${task.title}.`,
    link: '/app/tarefas',
  }),
  planDay: async ({ user, dayKey }) => {
    const tasks = await TaskItem.find({
      team: user.team,
      completed: true,
      completedAt: { $ne: null },
      completedBy: { $nin: [null, user._id] },
    });
    return tasks
      .filter((t) => hasNoBlock(t) && dayKeyFromDate(t.completedAt) === dayKey)
      .map((t) => ({
        key: ['E.tarefa-feita', user._id, t._id, dayKey].join(':'),
        itemType: 'TaskItem',
        itemId: t._id,
        basis: { completedAt: t.completedAt.toISOString() },
        sendAt: new Date(t.completedAt.getTime() + PARTNER_DELAY_MS),
        tag: `E.tarefa-feita:${t._id}`,
        link: '/app/tarefas',
      }));
  },
});
