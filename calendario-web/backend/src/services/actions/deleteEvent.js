const Event = require('../../models/Event');
const { logActivity, formatDate } = require('../activityLogger');
const { notifyPartner } = require('../notificationService');
const { actionError } = require('./errors');
const { recordBotAction, snapshot } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { isBot } = require('./actor');
const { activeRoutineOf, lockedError } = require('./routineLock');

// Apagar compromisso. Mesmas regras da rota DELETE /api/events/:id: só do
// espaço do casal, histórico e aviso "Evento excluído" ao par (só pelo app).
// Os anexos ficam no serviço de fotos: apagar o compromisso não os apaga, e o
// desfazer recria o compromisso com eles.
//
// Pelo robô, a foto inteira do compromisso (inclusive `onlyFor`) vai para o
// BotAction: é dela que o desfazer recria o registro, com o mesmo identificador.
async function deleteEvent(actor, { eventId } = {}) {
  const routine = await activeRoutineOf(await Event.findOne({ _id: eventId, team: actor.team }, 'routine'));
  if (routine) throw lockedError(routine);
  const event = await Event.findOneAndDelete({ _id: eventId, team: actor.team });
  if (!event) throw actionError(404, 'Evento não encontrado');

  await logActivity({
    actor: actor.userId,
    action: 'deleted',
    itemTitle: event.title,
    details: `Excluiu o evento de ${formatDate(event.date)}`,
    team: actor.team,
  });

  await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'deleted' });

  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Evento excluído',
      body: `📅 O evento "${event.title}" foi excluído.`,
      link: '/app/calendario',
      category: 'event',
    }).catch((err) => console.error('Falha ao notificar exclusão de evento:', err.message));
  }

  const botAction = await recordBotAction(actor, { kind: 'deleteEvent', itemType: 'Event', item: event, before: snapshot(event) });
  return { event, botAction };
}

module.exports = { deleteEvent };
