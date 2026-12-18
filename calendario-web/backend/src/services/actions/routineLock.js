const Routine = require('../../models/Routine');
const { actionError } = require('./errors');
const { eventDayKey } = require('../../utils/recurrence');

// As peças de uma rotina não são mexidas por fora (habito-tarefa): dia, hora e
// nome do compromisso, do hábito e da tarefa só mudam pela rotina. Cor,
// descrição, anexos e emoji continuam livres.

// A rotina viva a que a peça pertence, ou null (peça solta ou rotina apagada).
async function activeRoutineOf(doc) {
  if (!doc?.routine) return null;
  const routine = await Routine.findById(doc.routine);
  return routine && !routine.archived ? routine : null;
}

function lockedError(routine) {
  return actionError(409, `Isto faz parte da rotina "${routine.name}": mude ou apague pela rotina`);
}

function has(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function sameDays(a = [], b = []) {
  return JSON.stringify([...a].map(Number).sort()) === JSON.stringify([...b].map(Number).sort());
}

// Recusa a mudança de título, dia, hora ou repetição de um compromisso de
// rotina e tira da mudança o que a rotina decide sozinha (lembretes vazios e
// "só do dono"). A tela manda o compromisso inteiro, então só conta o que
// mudou de verdade. Devolve as mudanças que podem seguir.
async function guardEventChanges(event, changes) {
  const routine = await activeRoutineOf(event);
  if (!routine) return changes;
  const differs =
    (has(changes, 'title') && changes.title !== event.title) ||
    (has(changes, 'time') && (changes.time || '') !== (event.time || '')) ||
    (has(changes, 'date') && changes.date && eventDayKey(new Date(changes.date)) !== eventDayKey(event.date)) ||
    (has(changes, 'recurrenceRule') &&
      ((changes.recurrenceRule?.frequency || 'none') !== event.recurrenceRule.frequency ||
        !sameDays(changes.recurrenceRule?.daysOfWeek, event.recurrenceRule.daysOfWeek)));
  if (differs) throw lockedError(routine);
  const allowed = { ...changes };
  for (const key of ['title', 'date', 'time', 'recurrenceRule', 'reminderOffsets', 'onlyFor']) delete allowed[key];
  return allowed;
}

module.exports = { activeRoutineOf, lockedError, guardEventChanges, sameDays };
