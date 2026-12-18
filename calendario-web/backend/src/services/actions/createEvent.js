const Event = require('../../models/Event');
const { logActivity, formatDate } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { actionError } = require('./errors');
const { resolveOnlyFor } = require('./eventRules');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { itemLink } = require('../notify/itemLink');

const { DEFAULT_REMINDER_OFFSETS } = Event;

// Criar compromisso. Mesmas regras da rota POST /api/events: título e data
// obrigatórios, lembretes padrão de 10, 5, 3 e 1 dia (lista vazia grava vazia), histórico de atividades e
// aviso "Novo evento" ao par. Aceita `onlyFor` ("é só de fulano").
async function createEvent(actor, input = {}) {
  const {
    title,
    description,
    date,
    time,
    attachments,
    recurrenceRule,
    category,
    color,
    reminderOffsets,
    hideWhenPast,
    onlyFor,
  } = input;

  if (!title || !date) {
    throw actionError(400, 'Título e data são obrigatórios');
  }

  const onlyForId = await resolveOnlyFor(onlyFor, actor.team);
  const frequency = recurrenceRule?.frequency || 'none';

  const event = await Event.create({
    title,
    description,
    date,
    time: time || '',
    attachments: Array.isArray(attachments) ? attachments : [],
    recurrenceRule,
    recurring: frequency !== 'none',
    category: category || null,
    color: color || null,
    // Lista vazia de verdade é "sem contagem regressiva" (a rotina nasce assim,
    // habito-tarefa); sem informar, o padrão. A tela nunca manda vazia.
    reminderOffsets: Array.isArray(reminderOffsets) ? reminderOffsets : DEFAULT_REMINDER_OFFSETS,
    hideWhenPast: Boolean(hideWhenPast),
    onlyFor: onlyForId,
    creator: actor.userId,
    team: actor.team,
  });

  await logActivity({
    actor: actor.userId,
    action: 'created',
    item: event,
    details: `Criou o evento para ${formatDate(event.date)}`,
    team: actor.team,
  });

  const populated = await event.populate('creator', 'name');

  await partnerDid({ actorId: actor.userId, kind: 'event-created', name: event.title, itemType: 'Event', itemId: event._id, onlyFor: event.onlyFor, link: itemLink('event', event._id, event.date.toISOString().slice(0, 10)) });

  const botAction = await recordBotAction(actor, { kind: 'createEvent', itemType: 'Event', item: event });
  await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'created' });

  return { event: populated, botAction };
}

module.exports = { createEvent, DEFAULT_REMINDER_OFFSETS };
