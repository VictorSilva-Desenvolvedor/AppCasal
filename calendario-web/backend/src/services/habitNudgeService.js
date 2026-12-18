const User = require('../models/User');
const HabitCheckin = require('../models/HabitCheckin');
const { partnerDid } = require('./notify/partnerActivity');

// O que marcar um hábito avisa ao par, pela porta única (catalogo-completo):
// - hábito de casal ou espelhado: se o par ainda não fez hoje, o empurrão
//   (E.empurrao); se já fez, "vocês dois fizeram" para quem fez primeiro
//   (E.os-dois)
// - colaborativo: o empurrão enquanto faltarem etapas
// - individual: entra no agrupado do "parceiro fez"
// "Parceiro" = outro usuário marcado com includeInHabits (contas extras, como
// a de teste, não contam).
async function partnerOf(checkin, habit) {
  return User.findOne({ _id: { $ne: checkin.user }, includeInHabits: true, team: habit.team });
}

const habitLink = (habit) => `/app/habitos?item=${habit._id}`;

async function notifyPartnerNudge(checkin, habit) {
  const partner = await partnerOf(checkin, habit);
  if (!partner) return;
  const alreadyDone = await HabitCheckin.exists({ habit: habit._id, user: partner._id, day: checkin.day });
  await partnerDid({
    actorId: checkin.user,
    recipientId: partner._id,
    kind: alreadyDone ? 'habit-both' : 'habit-nudge',
    name: habit.name,
    itemType: 'Habit',
    itemId: habit._id,
    day: checkin.day,
    // Um por hábito por dia.
    key: `${habit._id}:${checkin.day}`,
    tag: `${alreadyDone ? 'E.os-dois' : 'E.empurrao'}:${habit._id}`,
    link: habitLink(habit),
  });
}

async function notifyCollaborativeNudge(checkin, habit) {
  const partner = await partnerOf(checkin, habit);
  if (!partner) return;
  const activeSubtasks = habit.subtasks.filter((s) => s.active);
  const dayCheckins = await HabitCheckin.find({ habit: habit._id, day: checkin.day });
  const doneSubtaskIds = new Set(dayCheckins.map((c) => String(c.subtask)));
  if (activeSubtasks.every((s) => doneSubtaskIds.has(String(s._id)))) return;
  await partnerDid({
    actorId: checkin.user,
    recipientId: partner._id,
    kind: 'habit-nudge',
    name: habit.name,
    itemType: 'Habit',
    itemId: habit._id,
    day: checkin.day,
    // Cada etapa nova troca o aviso anterior na tela.
    key: `${habit._id}:${checkin.day}:${doneSubtaskIds.size}`,
    tag: `E.empurrao:${habit._id}`,
    link: habitLink(habit),
  });
}

async function notifyIndividualCheckin(checkin, habit) {
  await partnerDid({
    actorId: checkin.user,
    kind: 'habit-checkin',
    name: habit.name,
    itemType: 'HabitCheckin',
    itemId: checkin._id,
    link: habitLink(habit),
  });
}

module.exports = { notifyPartnerNudge, notifyCollaborativeNudge, notifyIndividualCheckin };
