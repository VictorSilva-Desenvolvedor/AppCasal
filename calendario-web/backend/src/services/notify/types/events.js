// Família A: compromissos (avisos-essenciais).
//
// - A.1h, A.15min, A.na-hora: hora marcada (os únicos que tocam no silêncio)
// - A.vespera: às 19h do dia anterior
// - A.contagem: às 9h30, nos dias de antecedência maiores que 1
//
// Todos os avisos de uma mesma data de um compromisso usam a mesma etiqueta:
// o mais novo substitui o anterior na tela. Compromisso que repete por dia ou
// por semana tem só o "em 1 hora" (e a linha no resumo da manhã).
const Event = require('../../../models/Event');
const { PRIORITY, defineType } = require('../catalog');
const { normalizeRule, occurrenceDays, occursOn, occurrenceInstant } = require('../../../utils/recurrence');
const { addDaysToKey, daysBetweenKeys, dayKeyFromDate, zonedDateTime } = require('../../../utils/dayKey');
const { isEventForUser } = require('../eventRecipients');
const { itemLink } = require('../itemLink');
const { TIMES } = require('../timetable');
const { hourLabel, weekdayDate, weekdayName, inLabel, rotate } = require('../wording');

const MIN = 60 * 1000;
const DEFAULT_OFFSETS = Event.DEFAULT_REMINDER_OFFSETS;

function repeatsOften(event) {
  const { frequency } = normalizeRule(event);
  return frequency === 'daily' || frequency === 'weekly';
}

function offsetsOf(event) {
  return event.reminderOffsets?.length ? event.reminderOffsets : DEFAULT_OFFSETS;
}

// Compromissos da pessoa: os do casal sem dono e os só dela. O compromisso de
// uma rotina fica de fora: quem avisa é a rotina (types/routines.js).
function eventsFor(user) {
  return Event.find({ team: user.team, routine: null, $or: [{ onlyFor: null }, { onlyFor: user._id }] });
}

const tagFor = (eventId, day) => `A:${eventId}:${day}`;
const load = (job) => Event.findById(job.itemId);

// A base de um aviso de compromisso: o dia, a hora e se ainda vale para a
// pessoa (o compromisso cai naquele dia, é dela e o tipo se aplica a ele).
function basisFor(event, day, userId, applies) {
  return {
    day,
    time: event.time || '',
    ok: isEventForUser(event, userId) && occursOn(event, day) && applies(event),
  };
}

function entryFor(code, event, user, day, sendAt, { applies, keyExtra = event.time || '', ...extra }) {
  return {
    key: [code, user._id, event._id, day, keyExtra].join(':'),
    itemType: 'Event',
    itemId: event._id,
    basis: basisFor(event, day, user._id, applies),
    sendAt,
    tag: tagFor(event._id, day),
    link: itemLink('event', event._id, day),
    ...extra,
  };
}

// --- Hora marcada -----------------------------------------------------------

// O título traz o fato principal (o nome e a hora), para a segunda linha
// poder ser escrita pela IA (texto-por-ia); a reserva tem três variações.
const TIMED = [
  {
    code: 'A.1h',
    beforeMin: 60,
    validityMin: 40, // vale até 20 minutos antes
    planGraceMs: 5 * MIN, // não nasce atrasado: a 30 minutos, "em 1 hora" é mentira
    applies: () => true,
    text: (event, minutesLeft, day) => ({
      title: `${event.title} às ${hourLabel(event.time)}, em ${inLabel(minutesLeft)}`,
      body: rotate(day, [`Começa às ${hourLabel(event.time)}.`, `Marcado para as ${hourLabel(event.time)}.`, 'Dá tempo de se preparar.']),
    }),
  },
  {
    code: 'A.15min',
    beforeMin: 15,
    validityMin: 15,
    applies: (event) => !repeatsOften(event),
    text: (event, minutesLeft, day) => ({
      title: `${event.title} às ${hourLabel(event.time)}, em ${inLabel(Math.min(15, minutesLeft))}`,
      body: rotate(day, [`Começa às ${hourLabel(event.time)}.`, 'Falta pouco.', 'Hora de ir se ajeitando.']),
    }),
  },
  {
    code: 'A.na-hora',
    beforeMin: 0,
    validityMin: 15,
    applies: (event) => !repeatsOften(event),
    text: (event, minutesLeft, day) => ({
      title: `${event.title} às ${hourLabel(event.time)}: é agora`,
      body: rotate(day, [`Marcado para as ${hourLabel(event.time)}.`, 'Chegou a hora.', 'Começa agora.']),
    }),
  },
];

// Os fatos que a IA pode usar: o nome e a hora (os mesmos do título).
const timedFacts = (job, event) => ({ item: event.title, time: hourLabel(event.time) });

for (const spec of TIMED) {
  defineType({
    code: spec.code,
    family: 'A',
    soundGroup: 'atencao',
    priority: PRIORITY.timed,
    validityMs: spec.validityMin * MIN,
    planGraceMs: spec.planGraceMs,
    timed: true,
    load,
    basisOf: (event, job) => basisFor(event, job.basis.day, job.user, spec.applies),
    build: (job, event, now) => {
      const at = occurrenceInstant(event, job.basis.day);
      const minutesLeft = Math.round((at.getTime() - now.getTime()) / MIN);
      return spec.text(event, minutesLeft, job.day || job.basis.day);
    },
    ai: { facts: timedFacts },
    // Avisos que SAEM neste dia: o compromisso pode ser hoje ou amanhã cedo
    // (o "em 1 hora" de um compromisso à 0h30 sai às 23h30 da véspera).
    planDay: async ({ user, dayKey }) => {
      const entries = [];
      for (const event of await eventsFor(user)) {
        if (!event.time || !spec.applies(event)) continue;
        for (const day of occurrenceDays(event, dayKey, addDaysToKey(dayKey, 1))) {
          const sendAt = new Date(occurrenceInstant(event, day).getTime() - spec.beforeMin * MIN);
          if (dayKeyFromDate(sendAt) !== dayKey) continue;
          entries.push(entryFor(spec.code, event, user, day, sendAt, { applies: spec.applies }));
        }
      }
      return entries;
    },
  });
}

// --- Véspera ----------------------------------------------------------------

const eveApplies = (event) => !repeatsOften(event);

defineType({
  code: 'A.vespera',
  family: 'A',
  soundGroup: 'atencao',
  priority: PRIORITY.routine,
  validityMs: 150 * MIN,
  load,
  basisOf: (event, job) => basisFor(event, job.basis.day, job.user, eveApplies),
  build: (job, event) => {
    const date = weekdayDate(job.basis.day);
    const day = job.day || job.basis.day;
    return event.time
      ? { title: `Amanhã: ${event.title} às ${hourLabel(event.time)}`, body: rotate(day, [`${date}.`, `Na agenda: ${date.toLowerCase()}.`, `Fica para ${date.toLowerCase()}.`]) }
      : { title: `Amanhã: ${event.title}`, body: rotate(day, ['O dia todo.', 'Sem hora marcada.', 'Vale o dia inteiro.']) };
  },
  ai: {
    facts: (job, event) => ({ item: event.title, time: event.time ? hourLabel(event.time) : null, day: 'amanhã', weekday: weekdayName(job.basis.day) }),
  },
  planDay: async ({ user, dayKey }) => {
    const tomorrow = addDaysToKey(dayKey, 1);
    const entries = [];
    for (const event of await eventsFor(user)) {
      if (!eveApplies(event) || !occursOn(event, tomorrow)) continue;
      entries.push(
        entryFor('A.vespera', event, user, tomorrow, zonedDateTime(dayKey, TIMES.eve), {
          applies: eveApplies,
          expiresAt: zonedDateTime(dayKey, TIMES.eveUntil),
        })
      );
    }
    return entries;
  },
});

// --- Contagem regressiva ----------------------------------------------------

// Antecedência de 1 dia é a véspera; a contagem fica com as maiores.
const countdownOffsets = (event) => offsetsOf(event).filter((n) => n > 1);

defineType({
  code: 'A.contagem',
  family: 'A',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 630 * MIN,
  load,
  basisOf: (event, job) => {
    const n = daysBetweenKeys(job.day, job.basis.day);
    return { ...basisFor(event, job.basis.day, job.user, eveApplies), n: countdownOffsets(event).includes(n) ? n : null };
  },
  build: (job, event) => {
    const date = weekdayDate(job.basis.day);
    return {
      title: `Faltam ${job.basis.n} dias: ${event.title}`,
      body: rotate(job.day || job.basis.day, [`${date}.`, `Na agenda: ${date.toLowerCase()}.`, `Marcado para ${date.toLowerCase()}.`]),
    };
  },
  ai: {
    facts: (job, event) => ({ item: event.title, daysLeft: job.basis.n, weekday: weekdayName(job.basis.day) }),
  },
  planDay: async ({ user, dayKey }) => {
    const entries = [];
    for (const event of await eventsFor(user)) {
      const offsets = countdownOffsets(event);
      if (!eveApplies(event) || offsets.length === 0) continue;
      const days = occurrenceDays(event, addDaysToKey(dayKey, 2), addDaysToKey(dayKey, Math.max(...offsets)));
      for (const day of days) {
        const n = daysBetweenKeys(dayKey, day);
        if (!offsets.includes(n)) continue;
        const entry = entryFor('A.contagem', event, user, day, zonedDateTime(dayKey, TIMES.countdown), {
          applies: eveApplies,
          keyExtra: n,
          expiresAt: zonedDateTime(dayKey, TIMES.countdownUntil),
        });
        entry.basis.n = n;
        entries.push(entry);
      }
    }
    return entries;
  },
});

module.exports = { repeatsOften, eventsFor };
