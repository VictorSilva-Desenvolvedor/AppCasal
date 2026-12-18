const Event = require('../../models/Event');
const { logActivity } = require('../activityLogger');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { findEventInTeam } = require('./updateEvent');
const { occursOn } = require('../../utils/recurrence');

// "Só a próxima não tem": pula um dia de um compromisso que se repete. A série
// continua nos outros dias; o dia vai para Event.skippedDates. Pular um dia já
// pulado não muda nada (e o desfazer não tira o que já estava lá).
async function skipEventDate(actor, { eventId, day } = {}) {
  const event = await findEventInTeam(eventId, actor.team);
  const already = (event.skippedDates || []).includes(day);
  if (!already && !occursOn(event, day)) throw actionError(400, 'O compromisso não acontece nesse dia');

  if (!already) {
    event.skippedDates = [...(event.skippedDates || []), day].sort();
    await event.save();
    await logActivity({
      actor: actor.userId,
      action: 'updated',
      item: event,
      details: `Pulou o dia ${day.slice(8, 10)}/${day.slice(5, 7)}`,
      team: actor.team,
    });
  }

  const botAction = await recordBotAction(actor, {
    kind: 'skipEventDate',
    itemType: 'Event',
    item: event,
    before: { day, added: !already },
  });
  await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'updated' });
  return { event: await Event.findById(event._id), added: !already, botAction };
}

module.exports = { skipEventDate };
