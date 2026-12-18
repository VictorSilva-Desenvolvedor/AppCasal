// "Foi?" (habito-tarefa).
//
// - A.foi: 1 hora depois do horário de um compromisso comum com hora, para
//   quem recebe o compromisso (os dois, ou só a pessoa de onlyFor). Vale 3
//   horas e não é de hora marcada: não toca dentro do silêncio. Compromisso que
//   repete por dia ou por semana não tem (seria um por dia); o da rotina tem o
//   seu (types/routines.js). Botões "Fui" e "Não fui" (código `no`).
const Event = require('../../../models/Event');
const EventAttendance = require('../../../models/EventAttendance');
const { PRIORITY, defineType } = require('../catalog');
const { occurrenceDays, occursOn, occurrenceInstant } = require('../../../utils/recurrence');
const { addDaysToKey, dayKeyFromDate } = require('../../../utils/dayKey');
const { isEventForUser } = require('../eventRecipients');
const { itemLink } = require('../itemLink');
const { hourLabel } = require('../wording');
const { repeatsOften, eventsFor } = require('./events');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const OFF_SWITCH = { field: 'remindersMuted', offWhen: true };
const BUTTONS = [
  { code: 'done', label: 'Fui' },
  { code: 'no', label: 'Não fui' },
];

const applies = (event) => Boolean(event.time) && !repeatsOften(event) && !event.routine;
const basisFor = (event, day, userId) => ({
  day,
  time: event.time || '',
  ok: isEventForUser(event, userId) && occursOn(event, day) && applies(event),
});

defineType({
  code: 'A.foi',
  family: 'A',
  soundGroup: 'sistema',
  priority: PRIORITY.routine,
  validityMs: 3 * HOUR,
  offSwitch: OFF_SWITCH,
  load: (job) => Event.findById(job.itemId),
  isDone: async (event, job) => Boolean(await EventAttendance.exists({ event: event._id, day: job.basis.day, user: job.user })),
  basisOf: (event, job) => basisFor(event, job.basis.day, job.user),
  build: (job, event) => ({ title: `${event.title}: foi?`, body: `Era às ${hourLabel(event.time)}.` }),
  buttons: () => BUTTONS,
  onAction: {
    done: async ({ job, item, actor }) => {
      const { recordAttendance } = require('../../attendance');
      await recordAttendance(actor, { eventId: item._id, day: job.basis.day, answer: 'fui' });
      return { message: 'Anotado: você foi.' };
    },
    no: async ({ job, item, actor, now }) => {
      const { recordAttendance, askAfterMissed, rescheduleQuestion } = require('../../attendance');
      await recordAttendance(actor, { eventId: item._id, day: job.basis.day, answer: 'nao-fui' });
      await askAfterMissed({
        actor,
        question: rescheduleQuestion(item),
        draft: { type: 'updateEvent', title: item.title, eventId: String(item._id), day: job.basis.day },
        now,
      });
      return { message: 'Anotado. Quer remarcar? Responda na conversa.' };
    },
  },
  // Avisos que SAEM neste dia (o compromisso das 23h30 pergunta à 0h30).
  planDay: async ({ user, dayKey }) => {
    const entries = [];
    for (const event of await eventsFor(user)) {
      if (!applies(event)) continue;
      for (const day of occurrenceDays(event, addDaysToKey(dayKey, -1), dayKey)) {
        const sendAt = new Date(occurrenceInstant(event, day).getTime() + HOUR);
        if (dayKeyFromDate(sendAt) !== dayKey) continue;
        if (await EventAttendance.exists({ event: event._id, day, user: user._id })) continue;
        entries.push({
          key: ['A.foi', user._id, event._id, day, event.time].join(':'),
          itemType: 'Event',
          itemId: event._id,
          basis: basisFor(event, day, user._id),
          sendAt,
          tag: `A:${event._id}:${day}`,
          link: itemLink('event', event._id, day),
        });
      }
    }
    return entries;
  },
});
