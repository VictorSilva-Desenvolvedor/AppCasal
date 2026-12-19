const Event = require('../../models/Event');
const { actionError } = require('./errors');
const { activeRoutineOf, lockedError } = require('./routineLock');
const { findEventInTeam } = require('./updateEvent');
const { skipEventDate } = require('./skipEventDate');
const { normalizeRule, occursOn } = require('../../utils/recurrence');
const { logActivity, formatDate } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { announceItemChanged } = require('./announce');
const { resolveOnlyFor } = require('./eventRules');
const { itemLink } = require('../notify/itemLink');

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const SCOPES = ['one', 'following'];

// Uma vez de um compromisso que se repete (calendario-enxuto): "só este dia"
// (scope 'one') ou "este e os próximos" (scope 'following'), para mudar
// (`changes`) ou apagar (`remove`). O passado nunca é reescrito.
//
// Compromisso de rotina não passa por aqui: dia e hora são da rotina.
async function changeOccurrence(actor, { eventId, day, scope, remove = false, changes = {} } = {}) {
  if (!DAY_KEY.test(String(day || ''))) throw actionError(400, 'Dia inválido');
  if (!SCOPES.includes(scope)) throw actionError(400, 'Alcance inválido');

  const event = await findEventInTeam(eventId, actor.team);
  const routine = await activeRoutineOf(event);
  if (routine) throw lockedError(routine);
  if (normalizeRule(event).frequency === 'none') throw actionError(400, 'O compromisso não se repete');

  if (scope === 'one' && remove) return skipEventDate(actor, { eventId: event._id, day });

  if (!occursOn(event, day)) throw actionError(400, 'O compromisso não acontece nesse dia');
  if (scope === 'one') return changeOneDay(actor, event, day, changes);
  throw actionError(400, 'Ainda não');
}

function has(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

// Os dados da série que um compromisso derivado dela leva, com as mudanças.
async function derivedFields(actor, event, changes) {
  const base = event.toObject({ depopulate: true });
  const fields = {
    title: base.title,
    description: base.description,
    time: base.time,
    attachments: base.attachments,
    category: base.category,
    color: base.color,
    reminderOffsets: base.reminderOffsets,
    hideWhenPast: base.hideWhenPast,
    onlyFor: base.onlyFor,
  };
  for (const key of Object.keys(fields)) {
    if (has(changes, key)) fields[key] = changes[key];
  }
  fields.time = fields.time || '';
  if (has(changes, 'onlyFor')) fields.onlyFor = await resolveOnlyFor(changes.onlyFor, actor.team);
  return fields;
}

// "Só este dia": a data tocada é pulada na série e nasce um compromisso avulso
// com os mesmos dados, na data e hora novas. Devolve a série e o avulso.
async function changeOneDay(actor, event, day, changes) {
  if (!Object.keys(changes).length) throw actionError(400, 'Nada para mudar');
  const fields = await derivedFields(actor, event, changes);

  event.skippedDates = [...new Set([...(event.skippedDates || []), day])].sort();
  await event.save();

  const created = await Event.create({
    ...fields,
    date: changes.date || day,
    recurring: false,
    recurrenceRule: { frequency: 'none' },
    seriesOf: event._id,
    creator: actor.userId,
    team: actor.team,
  });

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    item: created,
    details: `Mudou só o dia ${day.slice(8, 10)}/${day.slice(5, 7)} para ${formatDate(created.date)}`,
    team: actor.team,
  });

  await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'updated' });
  await announceItemChanged(actor, { itemType: 'Event', itemId: created._id, change: 'created' });
  await partnerDid({
    actorId: actor.userId,
    kind: 'event-updated',
    name: created.title,
    itemType: 'Event',
    itemId: created._id,
    onlyFor: created.onlyFor,
    link: itemLink('event', created._id, created.date.toISOString().slice(0, 10)),
  });

  return { event: await Event.findById(event._id), created: await created.populate('creator', 'name') };
}

module.exports = { changeOccurrence, SCOPES };
