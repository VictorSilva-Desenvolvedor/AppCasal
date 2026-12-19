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

// O dia da regra no mês. O app cai no último dia dos meses curtos; o Google
// pularia o mês. Dia 31 vira "último dia"; 29 e 30 viram "o último entre 28,
// 29 (e 30)", que dá o 28 ou 29 em fevereiro e o dia certo nos outros meses.
function monthlyPart(dayOfMonth) {
  if (dayOfMonth === 31) return 'BYMONTHDAY=-1';
  if (dayOfMonth >= 29) {
    const days = [];
    for (let d = 28; d <= dayOfMonth; d += 1) days.push(d);
    return `BYMONTHDAY=${days.join(',')};BYSETPOS=-1`;
  }
  return `BYMONTHDAY=${dayOfMonth}`;
}

// 29/02: o app cai em 28/02 nos anos comuns; vira "último dia de fevereiro".
function yearlyPart(month, dayOfMonth) {
  if (month === 2 && dayOfMonth === 29) return 'BYMONTH=2;BYMONTHDAY=-1';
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

// As datas puladas da série (Event.skippedDates: semana pulada da rotina ou
// "apagar só este dia"). Num lugar só, para trocar fácil se a fonte mudar.
function skippedDaysOf(event) {
  return event.skippedDates || [];
}

// Cada data pulada vira exceção (EXDATE). Só entram as que são ocorrência da
// regra (o Google exige); com hora, no fuso de São Paulo; sem hora, como data.
function exdateLine(event, rule) {
  const days = [...new Set(skippedDaysOf(event))]
    .filter((key) => getOccurrencesInRange(event.date, rule, keyDate(key), keyDate(key)).length > 0)
    .sort();
  if (!days.length) return null;
  if (!event.time) return `EXDATE;VALUE=DATE:${days.map(compact).join(',')}`;
  const hhmm = event.time.replace(':', '');
  return `EXDATE;TZID=${TIMEZONE}:${days.map((key) => `${compact(key)}T${hhmm}00`).join(',')}`;
}

// O evento do Google, ou null quando não há nada para mostrar (série sem
// nenhuma data).
function toGoogleEvent(event) {
  const rule = normalizeRule(event);
  const firstKey = firstOccurrenceKey(event, rule);
  if (!firstKey) return null;
  const recurrence = rule.frequency === 'none' ? undefined : [rrule(event, rule, firstKey), exdateLine(event, rule)].filter(Boolean);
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
