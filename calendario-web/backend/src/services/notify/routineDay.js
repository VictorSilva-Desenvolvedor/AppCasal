// "Que rotinas esta pessoa tem neste dia, e já fez?" (habito-tarefa). Usado
// pelo aviso da rotina e pelos dois resumos do dia.
const Routine = require('../../models/Routine');
const { dayOfWeekFromKey } = require('../../utils/dayKey');
const { weekStates } = require('../routineState');

// A rotina vale no dia: viva, num dos dias dela e já começada.
function plannedOn(routine, dayKey) {
  return Boolean(routine && !routine.archived && routine.daysOfWeek.includes(dayOfWeekFromKey(dayKey)) && routine.startDay <= dayKey);
}

// Estado de uma rotina no dia: { routine, done, skipped }. "Feita" é marcada
// no dia ou com a semana já completa em outros dias.
async function routineStateOn(routine, dayKey) {
  const state = (await weekStates([routine], dayKey)).get(String(routine._id));
  return { routine, done: state.doneToday || state.complete, skipped: state.skipped };
}

// As rotinas da pessoa (dona) que valem no dia, sem as de semana pulada.
async function routinesForUserOnDay(user, dayKey) {
  const routines = await Routine.find({ team: user.team, owner: user._id, archived: false }).sort({ time: 1, createdAt: 1 });
  const out = [];
  for (const routine of routines.filter((r) => plannedOn(r, dayKey))) {
    const state = await routineStateOn(routine, dayKey);
    if (!state.skipped) out.push(state);
  }
  return out;
}

module.exports = { plannedOn, routineStateOn, routinesForUserOnDay };
