// Família H: resumos (avisos-essenciais). Chegam em silêncio (`sistema`).
// - H.manha: às 7h, o que a pessoa tem hoje
// - H.fechamento: às 21h45, o que foi feito e o que ficou aberto
const User = require('../../../models/User');
const { PRIORITY, defineType, itemButtons } = require('../catalog');
const { doneTask } = require('../doneActions');
const { zonedDateTime } = require('../../../utils/dayKey');
const { buildMorningSummary, buildNightSummary } = require('../summaries');
const Settings = require('../../../models/Settings');
const { summaryTimesFor } = require('../timetable');

// Resumo da manhã com tarefas abertas (23/12/2026): um "✓" por tarefa e
// "Ver todas", que abre a folha marcável das tarefas de hoje.
const morningButtons = {
  buttons: (job, data) => itemButtons(data.summary.taskItems || []),
  onAction: { done: ({ actor, arg }) => doneTask(actor, arg) },
};
const linkOf = (summary) => (summary && summary.taskItems && summary.taskItems.length ? '/app?marcar=tarefas' : '/app');

function summaryType({ code, build, at, until, validityMs, extra = {} }) {
  defineType({
    code,
    family: 'H',
    soundGroup: 'sistema',
    priority: PRIORITY.summary,
    validityMs,
    // Remontado na hora de enviar; sem nada para dizer, não sai.
    load: async (job) => {
      const user = await User.findById(job.user);
      return user ? { summary: await build({ user, dayKey: job.day }) } : null;
    },
    isDone: (data) => !data.summary,
    build: (job, data) => ({ title: data.summary.title, body: data.summary.body, link: linkOf(data.summary) }),
    ...extra,
    planDay: async ({ user, dayKey }) => {
      const summary = await build({ user, dayKey });
      if (!summary) return [];
      // A hora acompanha o silêncio da pessoa (ajustes-de-avisos).
      const times = summaryTimesFor(await Settings.findOne({ user: user._id }).lean());
      return [
        {
          key: [code, user._id, dayKey].join(':'),
          sendAt: zonedDateTime(dayKey, times[at]),
          expiresAt: zonedDateTime(dayKey, times[until]),
          tag: `${code}:${dayKey}`,
          link: linkOf(summary),
        },
      ];
    },
  });
}

summaryType({ code: 'H.manha', build: buildMorningSummary, at: 'morning', until: 'morningUntil', validityMs: 4 * 60 * 60 * 1000, extra: morningButtons });
summaryType({ code: 'H.fechamento', build: buildNightSummary, at: 'night', until: 'nightUntil', validityMs: 105 * 60 * 1000 });
