// Quem recebe os avisos de um compromisso (avisos-essenciais).
//
// Todo compromisso é dos dois do casal. A exceção é o compromisso "só de
// fulano" (`Event.onlyFor`): só aquela pessoa recebe. O convite não conta mais.
// Quem desligou a família Compromissos (ajustes-de-avisos; antes,
// `Settings.remindersMuted`) não recebe.
const User = require('../../models/User');
const Settings = require('../../models/Settings');
const preferences = require('./preferences');

function isEventForUser(event, userId) {
  if (!event.onlyFor) return true;
  const onlyFor = event.onlyFor._id || event.onlyFor;
  return String(onlyFor) === String(userId);
}

async function eventRecipients(event) {
  const people = (await User.find({ team: event.team })).filter((u) => isEventForUser(event, u._id));
  const all = await Settings.find({ user: { $in: people.map((u) => u._id) } }).lean();
  const mutedIds = new Set(all.filter((s) => preferences.effective(s).families.A === false).map((s) => String(s.user)));
  return people.filter((u) => !mutedIds.has(String(u._id)));
}

module.exports = { isEventForUser, eventRecipients };
