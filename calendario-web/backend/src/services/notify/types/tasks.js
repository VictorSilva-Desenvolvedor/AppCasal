// Família C: tarefas (avisos-essenciais). Só tarefas diárias com período
// (manhã, tarde, noite); um aviso por pessoa, por período, por dia, para a
// dona da lista.
//
// - C.abre-periodo: quando o período abre, se há pendente
// - C.fecha-periodo: perto do fim do período, se sobrou pendente
const TaskItem = require('../../../models/TaskItem');
const { PRIORITY, defineType, getType, canSnooze, itemButtons } = require('../catalog');
const { doneTask } = require('../doneActions');
const { ensureTaskItemsReset } = require('../../taskItemResetService');
const { zonedDateTime, todayKeyInTimezone } = require('../../../utils/dayKey');
const { notPausedOn } = require('../../../utils/pause');
const { PERIODS, PERIOD_KEYS } = require('../timetable');
const { plural, joinList, inLabel } = require('../wording');

const MIN = 60 * 1000;

// Pendentes da lista da pessoa num período, na ordem da tela. Antes de contar,
// garante a virada do dia: um servidor que passou a meia-noite fora do ar
// diria "0 tarefas" (ou contaria as de ontem). A pausada no dia não conta
// (acoes-completas).
async function pendingTasks({ team, userId, period, day = todayKeyInTimezone() }) {
  await ensureTaskItemsReset().catch((err) => console.error('[avisos] virada das tarefas falhou:', err.message));
  return TaskItem.find({ team, belongsTo: userId, kind: 'diaria', period, completed: false, ...notPausedOn(day) }).sort({ order: 1, createdAt: 1 });
}

const loadPending = async (job) => ({
  tasks: await pendingTasks({ team: job.team, userId: job.user, period: job.basis.period, day: job.day || undefined }),
});

// A lista mudou entre o envio e o toque: não dá para saber qual concluir.
function openApp() {
  const err = new Error('A lista mudou. Abra o app para concluir.');
  err.status = 409;
  err.code = 'OPEN_APP';
  return err;
}

// A folha marcável das tarefas do período (o "Ver todas" e o toque no aviso).
const sheetLink = (period) => `/app?marcar=tarefas-${period}`;

// Botões na abertura e no fim do período (23/12/2026): um "✓" por tarefa,
// com o id no código, até caber em três ("Feito" + "Adiar 1h" com uma só;
// as duas primeiras + "Ver todas" com três ou mais). O "Adiar" sai enquanto
// a volta cabe no período. Marcada uma, o aviso volta só com as que faltam.
const periodButtons = {
  buttons: (job, data, now) =>
    itemButtons(
      data.tasks.map((t) => ({ id: String(t._id), title: t.title })),
      { snooze: canSnooze(getType(job.type), job, now) }
    ),
  snoozeUntil: (job) => zonedDateTime(job.day, PERIODS[job.basis.period].end),
  followUp: true,
  onAction: {
    // `arg`: a tarefa do botão. Sem `arg`: o "Feito" dos avisos de antes
    // (só com uma tarefa na lista).
    done: ({ actor, item, arg }) => {
      if (arg) return doneTask(actor, arg);
      if (item.tasks.length !== 1) throw openApp();
      return doneTask(actor, item.tasks[0]._id);
    },
  },
};

function periodType({ code, soundGroup, at, until, text, validityMs, extra = {} }) {
  defineType({
    code,
    family: 'C',
    soundGroup,
    priority: PRIORITY.routine,
    validityMs,
    // Tarefa criada depois da hora não gera o aviso atrasado.
    planGraceMs: 5 * MIN,
    load: loadPending,
    ...extra,
    isDone: (data) => data.tasks.length === 0,
    build: (job, data, now) => ({ ...text(PERIODS[job.basis.period], data.tasks, job, now), link: sheetLink(job.basis.period) }),
    planDay: async ({ user, dayKey }) => {
      const entries = [];
      for (const period of PERIOD_KEYS) {
        const tasks = await pendingTasks({ team: user.team, userId: user._id, period, day: dayKey });
        if (tasks.length === 0) continue;
        entries.push({
          key: [code, user._id, dayKey, period].join(':'),
          basis: { period },
          sendAt: zonedDateTime(dayKey, PERIODS[period][at]),
          expiresAt: until ? zonedDateTime(dayKey, PERIODS[period][until]) : undefined,
          tag: `C:${period}:${dayKey}`,
          link: sheetLink(period),
        });
      }
      return entries;
    },
  });
}

const titles = (tasks) => `${joinList(tasks.map((t) => t.title))}.`;

periodType({
  code: 'C.abre-periodo',
  soundGroup: 'sistema',
  at: 'opens',
  extra: periodButtons,
  validityMs: 2 * 60 * MIN,
  text: (period, tasks) => ({ title: `${period.label}: ${plural(tasks.length, 'tarefa', 'tarefas')}`, body: titles(tasks) }),
});

periodType({
  code: 'C.fecha-periodo',
  soundGroup: 'atencao',
  at: 'closes',
  until: 'end',
  extra: periodButtons,
  validityMs: 90 * MIN,
  text: (period, tasks, job, now) => {
    const left = Math.round((zonedDateTime(job.day, period.end).getTime() - now.getTime()) / MIN);
    return { title: `${period.label} termina em ${inLabel(left)}: faltam ${tasks.length}`, body: titles(tasks) };
  },
});

module.exports = { pendingTasks };
