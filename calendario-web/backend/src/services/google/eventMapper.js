// Traduz um compromisso do app para o evento do Google Agenda (agenda-google).
// Função pura: sem banco e sem rede. O identificador do evento no Google é o
// próprio _id do compromisso (24 caracteres 0-9a-f, aceito pela regra base32hex
// do Google), então reenviar nunca cria um segundo evento.
//
// O dia do compromisso é lido pelos dígitos universais (é gravado à meia-noite
// universal, utils/recurrence.js); só a hora é de São Paulo.

const { TIMEZONE, addDaysToKey, zonedDateTime, dayKeyFromDate, timeKeyFromDate } = require('../../utils/dayKey');
const { eventDayKey } = require('../../utils/recurrence');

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

function toGoogleEvent(event) {
  const firstKey = eventDayKey(event.date);
  return {
    id: String(event._id),
    summary: event.title,
    description: describe(event),
    ...startEnd(event, firstKey),
    reminders: { useDefault: false, overrides: [] },
    status: 'confirmed',
  };
}

module.exports = { toGoogleEvent, FOOTER };
