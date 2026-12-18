const Event = require('../models/Event');
const EventAttendance = require('../models/EventAttendance');
const BotPending = require('../models/BotPending');
const { actionError } = require('./actions/errors');
const { hourLabel } = require('./notify/wording');

// "Foi?" (habito-tarefa): grava a resposta de uma pessoa a um compromisso num
// dia. Uma por compromisso, dia e pessoa; responder de novo troca.
async function recordAttendance(actor, { eventId, day, answer }) {
  if (!EventAttendance.ANSWERS.includes(answer)) throw actionError(400, 'Resposta inválida');
  const event = await Event.findById(eventId, 'team');
  if (!event || String(event.team) !== actor.team) throw actionError(404, 'Evento não encontrado');
  return EventAttendance.findOneAndUpdate(
    { event: event._id, day, user: actor.userId },
    { team: actor.team, answer },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

// "Não fui": o robô pergunta na conversa se remarca (compromisso comum) ou se
// vai em outro dia ou pula a semana (rotina). Pergunta comum de 1 hora, sem
// palpite: sem resposta, nada muda. O rascunho guarda o compromisso (ou a
// rotina) para a resposta saber de qual se fala.
async function askAfterMissed({ actor, question, draft, now = new Date() }) {
  const { announce } = require('./bot/conversation');
  const { openPending } = require('./bot/pending');
  // A pergunta antiga da pessoa, se houver, fecha antes (uma por pessoa).
  const old = await BotPending.findOne({ user: actor.userId });
  if (old) await require('./bot/pending').closeWithGuess(old, { now });
  const msg = await announce({ team: actor.team, text: question, now });
  return openPending({ team: actor.team, userId: actor.userId, messageId: msg._id, action: draft, missing: [], question, guess: null, now });
}

function rescheduleQuestion(event) {
  return `Você não foi em ${event.title} (${hourLabel(event.time)}). Quer remarcar? Diga o dia e a hora.`;
}

module.exports = { recordAttendance, askAfterMissed, rescheduleQuestion };
