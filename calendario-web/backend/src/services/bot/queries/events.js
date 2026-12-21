// Consulta de compromissos (consultas-do-robo): uma entrada por dia em que o
// compromisso cai, em ordem de dia e hora. Respeita repetição e dias pulados.
// No app, tudo do espaço do casal (como o Calendário). No grupo, só os dos
// dois e os "só de" quem perguntou.
const Event = require('../../../models/Event');
const { occurrencesBetween } = require('../../../utils/recurrence');
const { addDaysToKey } = require('../../../utils/dayKey');

async function queryEvents({ team, from, to, audience }) {
  const candidates = await Event.find({
    team,
    date: { $lt: new Date(`${addDaysToKey(to, 1)}T00:00:00Z`) },
    $or: [
      { date: { $gte: new Date(`${from}T00:00:00Z`) } },
      { recurring: true },
      { 'recurrenceRule.frequency': { $in: ['daily', 'weekly', 'monthly', 'yearly'] } },
    ],
  });
  const visible =
    audience && audience.where === 'group'
      ? candidates.filter((e) => !e.onlyFor || String(e.onlyFor) === String(audience.askerId))
      : candidates;
  const items = occurrencesBetween(visible, from, to).map(({ event, day }) => ({
    title: event.title,
    day,
    time: event.time || '',
    onlyFor: event.onlyFor ? String(event.onlyFor) : null,
  }));
  return { items };
}

module.exports = { queryEvents };
