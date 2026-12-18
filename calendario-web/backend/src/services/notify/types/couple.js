// Família E: casal (avisos-essenciais).
//
// - E.direto (provisório): os avisos ao parceiro de hoje (`notifyPartner`)
//   passando pela fila, com o mesmo texto. `catalogo-completo` troca pelos
//   tipos de verdade da família E.
const Notification = require('../../../models/Notification');
const { PRIORITY, defineType } = require('../catalog');

const MIN = 60 * 1000;

defineType({
  code: 'E.direto',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 30 * MIN,
  // O texto mora no registro do sino (Notification) gravado por notifyPartner.
  load: (job) => (job.notification ? Notification.findById(job.notification) : null),
  build: (job, record) => ({ title: record.title, body: record.body, link: record.link || job.link }),
});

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
const { plural } = require('../wording');

const PARTNER_OFF = { field: 'notifyOnPartnerActivity', offWhen: false };
const HOUR = 60 * MIN;

const resetFirst = () =>
  ensureTaskItemsReset().catch((err) => console.error('[avisos] virada das tarefas falhou:', err.message));

// O bloco de uma pessoa: as diárias do período e, se todas feitas, a última.
async function blockState({ team, ownerId, period }) {
  await resetFirst();
  const tasks = await TaskItem.find({ team, belongsTo: ownerId, kind: 'diaria', period });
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
  offSwitch: PARTNER_OFF,
  load: async (job) => {
    const owner = await User.findById(job.basis.owner, 'name');
    if (!owner) return null;
    return { owner, ...(await blockState({ team: job.team, ownerId: owner._id, period: job.basis.period })) };
  },
  // Alguma tarefa voltou a ficar pendente, ou quem fechou foi quem receberia.
  isDone: (data, job) => !data.closed || sameUser(data.last.completedBy, job.user),
  build: (job, data) => ({
    title: `${data.owner.name} fechou a ${PERIODS[job.basis.period].label.toLowerCase()}`,
    body: `${data.tasks.length} de ${plural(data.tasks.length, 'tarefa feita', 'tarefas feitas')}.`,
    link: '/app/tarefas',
  }),
  planDay: async ({ user, dayKey }) => {
    const owners = await User.find({ team: user.team, _id: { $ne: user._id } }, 'name');
    const entries = [];
    for (const owner of owners) {
      for (const period of PERIOD_KEYS) {
        const { closed, last } = await blockState({ team: user.team, ownerId: owner._id, period });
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
  offSwitch: PARTNER_OFF,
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
