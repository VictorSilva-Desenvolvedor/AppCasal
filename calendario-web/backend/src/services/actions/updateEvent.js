const Event = require('../../models/Event');
const { logActivity, buildUpdateDetails } = require('../activityLogger');
const { notifyPartner } = require('../notificationService');
const { actionError } = require('./errors');
const { resolveOnlyFor } = require('./eventRules');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { isBot } = require('./actor');
const { itemLink } = require('../notify/itemLink');
const { guardEventChanges } = require('./routineLock');

// Campos que se corrigem num compromisso.
const EDITABLE = [
  'title',
  'description',
  'date',
  'time',
  'attachments',
  'recurrenceRule',
  'category',
  'color',
  'reminderOffsets',
  'hideWhenPast',
  'onlyFor',
];

function has(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

async function findEventInTeam(eventId, team) {
  const event = await Event.findById(eventId);
  if (!event || String(event.team) !== team) throw actionError(404, 'Evento não encontrado');
  return event;
}

// Corrigir compromisso. Muda SÓ os campos que vierem em `changes`: "muda o
// dentista para 16h" não apaga a cor nem os lembretes. A rota PUT
// /api/events/:id monta o conjunto completo (a tela substitui tudo, como
// sempre) e chama esta mesma função.
//
// Compromisso que se repete tem uma regra só: mudar a hora muda todas as
// ocorrências, inclusive as passadas.
async function updateEvent(actor, { eventId, changes: requested = {} } = {}) {
  const current = await findEventInTeam(eventId, actor.team);
  // Compromisso de rotina: dia, hora e nome só pela rotina (habito-tarefa).
  const changes = await guardEventChanges(current, requested);
  const beforeDoc = current.toObject({ depopulate: true });

  const update = {};
  for (const key of EDITABLE) {
    if (has(changes, key)) update[key] = changes[key];
  }
  if (has(update, 'onlyFor')) update.onlyFor = await resolveOnlyFor(update.onlyFor, actor.team);
  if (has(update, 'recurrenceRule')) update.recurring = (update.recurrenceRule?.frequency || 'none') !== 'none';

  // O valor de antes de cada campo mudado: é o que o desfazer põe de volta.
  const before = {};
  for (const key of Object.keys(update)) before[key] = beforeDoc[key] === undefined ? null : beforeDoc[key];

  const event = await Event.findByIdAndUpdate(current._id, update, { returnDocument: 'after', runValidators: true }).populate(
    'creator',
    'name'
  );

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    item: event,
    details: buildUpdateDetails(current, event),
    team: actor.team,
  });

  // Dia, hora ou "de quem é" mudou: a fila refaz os avisos do compromisso.
  await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'updated' });

  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Evento atualizado',
      body: `📅 O evento "${event.title}" foi atualizado.`,
      link: itemLink('event', event._id, event.date.toISOString().slice(0, 10)),
      category: 'event',
    }).catch((err) => console.error('Falha ao notificar atualização de evento:', err.message));
  }

  const fresh = await Event.findById(event._id);
  const botAction = await recordBotAction(actor, { kind: 'updateEvent', itemType: 'Event', item: fresh, before });

  return { event, before, botAction };
}

module.exports = { updateEvent, findEventInTeam, EDITABLE };
