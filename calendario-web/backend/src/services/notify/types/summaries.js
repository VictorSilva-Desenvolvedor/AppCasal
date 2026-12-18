// Família H: resumos (avisos-essenciais). Chegam em silêncio (`sistema`).
// - H.manha: às 7h, o que a pessoa tem hoje
// - H.fechamento: às 21h45, o que foi feito e o que ficou aberto
const User = require('../../../models/User');
const { PRIORITY, defineType } = require('../catalog');
const { zonedDateTime } = require('../../../utils/dayKey');
const { buildMorningSummary, buildNightSummary } = require('../summaries');
const { TIMES } = require('../timetable');

function summaryType({ code, build, at, until, validityMs }) {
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
    build: (job, data) => ({ title: data.summary.title, body: data.summary.body, link: '/app' }),
    planDay: async ({ user, dayKey }) => {
      if (!(await build({ user, dayKey }))) return [];
      return [
        {
          key: [code, user._id, dayKey].join(':'),
          sendAt: zonedDateTime(dayKey, TIMES[at]),
          expiresAt: zonedDateTime(dayKey, TIMES[until]),
          tag: `${code}:${dayKey}`,
          link: '/app',
        },
      ];
    },
  });
}

summaryType({ code: 'H.manha', build: buildMorningSummary, at: 'morningSummary', until: 'morningSummaryUntil', validityMs: 4 * 60 * 60 * 1000 });
summaryType({ code: 'H.fechamento', build: buildNightSummary, at: 'nightSummary', until: 'nightSummaryUntil', validityMs: 105 * 60 * 1000 });
