// Família H: resumos (avisos-essenciais). Chegam em silêncio (`sistema`).
// - H.manha: às 7h, o que a pessoa tem hoje
// - H.fechamento: às 21h45, o que foi feito e o que ficou aberto
const User = require('../../../models/User');
const { PRIORITY, defineType } = require('../catalog');
const { zonedDateTime } = require('../../../utils/dayKey');
const { buildMorningSummary, buildNightSummary } = require('../summaries');
const Settings = require('../../../models/Settings');
const { summaryTimesFor } = require('../timetable');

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
      // A hora acompanha o silêncio da pessoa (ajustes-de-avisos).
      const times = summaryTimesFor(await Settings.findOne({ user: user._id }).lean());
      return [
        {
          key: [code, user._id, dayKey].join(':'),
          sendAt: zonedDateTime(dayKey, times[at]),
          expiresAt: zonedDateTime(dayKey, times[until]),
          tag: `${code}:${dayKey}`,
          link: '/app',
        },
      ];
    },
  });
}

summaryType({ code: 'H.manha', build: buildMorningSummary, at: 'morning', until: 'morningUntil', validityMs: 4 * 60 * 60 * 1000 });
summaryType({ code: 'H.fechamento', build: buildNightSummary, at: 'night', until: 'nightUntil', validityMs: 105 * 60 * 1000 });
