// Quem recebe os avisos de um compromisso (avisos-essenciais).
//
// Todo compromisso é dos dois do casal. A exceção é o compromisso "só de
// fulano" (`Event.onlyFor`): só aquela pessoa recebe. O convite não conta mais.
// Quem silenciou os lembretes (`Settings.remindersMuted`) não recebe.
const User = require('../../models/User');
const Settings = require('../../models/Settings');

function isEventForUser(event, userId) {
  if (!event.onlyFor) return true;
  const onlyFor = event.onlyFor._id || event.onlyFor;
  return String(onlyFor) === String(userId);
}

async function eventRecipients(event) {
  const people = (await User.find({ team: event.team })).filter((u) => isEventForUser(event, u._id));
  const muted = await Settings.find({ user: { $in: people.map((u) => u._id) }, remindersMuted: true }).select('user');
  const mutedIds = new Set(muted.map((s) => String(s.user)));
  return people.filter((u) => !mutedIds.has(String(u._id)));
}

module.exports = { isEventForUser, eventRecipients };
