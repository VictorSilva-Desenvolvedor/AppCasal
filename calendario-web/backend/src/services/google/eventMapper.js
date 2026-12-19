// Traduz um compromisso do app para o evento do Google Agenda (agenda-google).
// Função pura: sem banco e sem rede. O identificador do evento no Google é o
// próprio _id do compromisso (24 caracteres 0-9a-f, aceito pela regra base32hex
// do Google), então reenviar nunca cria um segundo evento.
//
// O dia do compromisso é lido pelos dígitos universais (é gravado à meia-noite
// universal, utils/recurrence.js); só a hora é de São Paulo.

const { TIMEZONE, addDaysToKey, zonedDateTime, dayKeyFromDate, timeKeyFromDate } = require('../../utils/dayKey');
const { eventDayKey, normalizeRule, getOccurrencesInRange } = require('../../utils/recurrence');

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

const FOOTER = 'Marcado pelo AppCasal; para mudar, use o app.';
const DURATION_MS = 60 * 60 * 1000; // sempre 1 hora (pergunta 2)

function describe(event) {
  const text = (event.description || '').trim();
  return text ? `${text}\n\n${FOOTER}` : FOOTER;
}

// Início e fim no formato do Google, a partir do dia (AAAA-MM-DD) da primeira
// ocorrência.
function startEnd(event, firstKey) {
  if (!event.time) {
    return { start: { date: firstKey }, end: { date: addDaysToKey(firstKey, 1) } };
  }
  const endAt = new Date(zonedDateTime(firstKey, event.time).getTime() + DURATION_MS);
  return {
    start: { dateTime: `${firstKey}T${event.time}:00`, timeZone: TIMEZONE },
    end: { dateTime: `${dayKeyFromDate(endAt)}T${timeKeyFromDate(endAt)}:00`, timeZone: TIMEZONE },
  };
}

const compact = (key) => key.replace(/-/g, '');
const keyDate = (key) => new Date(`${key}T00:00:00.000Z`);

// O dia da regra conforme o mês: mensal e anual (os casos que não batem com o
// Google entram aqui na missão 4).
function monthlyPart(dayOfMonth) {
  return `BYMONTHDAY=${dayOfMonth}`;
}

function yearlyPart(month, dayOfMonth) {
  return `BYMONTH=${month};BYMONTHDAY=${dayOfMonth}`;
}

// O fim da série: UNTIL (data final, inclusive) ou COUNT. Com os dois, vale o
// que acaba antes, enviado como UNTIL no dia da última ocorrência.
function endPart(event, rule, firstKey) {
  let untilKey = rule.endDate ? eventDayKey(rule.endDate) : null;
  if (rule.endCount && untilKey) {
    const dates = getOccurrencesInRange(event.date, rule, keyDate(firstKey), keyDate(untilKey));
    // A conta do app já para na N-ésima: a última da lista é o fim real.
    if (dates.length) untilKey = eventDayKey(dates[dates.length - 1]);
  } else if (rule.endCount) {
    return `;COUNT=${rule.endCount}`;
  }
  if (!untilKey) return '';
  if (!event.time) return `;UNTIL=${compact(untilKey)}`;
  // Último instante daquele dia em São Paulo, em horário universal.
  const last = new Date(zonedDateTime(addDaysToKey(untilKey, 1), '00:00').getTime() - 1000);
  return `;UNTIL=${last.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
}

function rrule(event, rule, firstKey) {
  const original = eventDayKey(event.date);
  const [, month, dayOfMonth] = original.split('-').map(Number);
  let line = `RRULE:FREQ=${rule.frequency.toUpperCase()};INTERVAL=${rule.interval}`;
  if (rule.frequency === 'weekly') {
    const days = rule.daysOfWeek.length ? [...new Set(rule.daysOfWeek)].sort((a, b) => a - b) : [keyDate(original).getUTCDay()];
    // O app conta as semanas a partir do domingo; o Google, da segunda.
    line += `;BYDAY=${days.map((d) => BYDAY[d]).join(',')};WKST=SU`;
  } else if (rule.frequency === 'monthly') {
    line += `;${monthlyPart(dayOfMonth)}`;
  } else if (rule.frequency === 'yearly') {
    line += `;${yearlyPart(month, dayOfMonth)}`;
  }
  return line + endPart(event, rule, firstKey);
}

// A primeira data que acontece de verdade: o app aceita criar numa quarta um
// "toda segunda e sexta", e a primeira ocorrência é a sexta. null = a série
// não tem nenhuma data.
function firstOccurrenceKey(event, rule) {
  const original = eventDayKey(event.date);
  if (rule.frequency === 'none') return original;
  const [first] = getOccurrencesInRange(event.date, rule, keyDate(original), keyDate(addDaysToKey(original, 7 * 60)));
  return first ? eventDayKey(first) : null;
}

// O evento do Google, ou null quando não há nada para mostrar (série sem
// nenhuma data).
function toGoogleEvent(event) {
  const rule = normalizeRule(event);
  const firstKey = firstOccurrenceKey(event, rule);
  if (!firstKey) return null;
  const recurrence = rule.frequency === 'none' ? undefined : [rrule(event, rule, firstKey)];
  return {
    ...(recurrence ? { recurrence } : {}),
    id: String(event._id),
    summary: event.title,
    description: describe(event),
    ...startEnd(event, firstKey),
    reminders: { useDefault: false, overrides: [] },
    status: 'confirmed',
  };
}

module.exports = { toGoogleEvent, FOOTER };
