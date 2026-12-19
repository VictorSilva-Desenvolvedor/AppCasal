const Event = require('../../models/Event');
const { actionError } = require('./errors');
const { activeRoutineOf, lockedError } = require('./routineLock');
const { findEventInTeam } = require('./updateEvent');
const { skipEventDate } = require('./skipEventDate');
const { normalizeRule, occursOn } = require('../../utils/recurrence');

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
  throw actionError(400, 'Ainda não');
}

module.exports = { changeOccurrence, SCOPES };
