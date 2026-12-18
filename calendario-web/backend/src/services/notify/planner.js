// Planejador do dia (catalogo-completo; costuras.md "planner"): a conta da
// manhã, o piso e o teto, e a regra do dia parado.
const NotifyDayPlan = require('../../models/NotifyDayPlan');

async function dayPlanFor(user, day) {
  return NotifyDayPlan.findOne({ user, day }).lean();
}

module.exports = { dayPlanFor };
