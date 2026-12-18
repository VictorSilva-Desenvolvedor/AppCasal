const Habit = require('../../models/Habit');
const { logActivity } = require('../activityLogger');
const { notifyPartner } = require('../notificationService');
const { actionError } = require('./errors');
const { resolveOnlyFor } = require('./eventRules');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { isBot } = require('./actor');

// Criar hábito sem hora (habito-tarefa, "beber água todo dia"): só o hábito,
// sem compromisso nem tarefa. De uma pessoa (individual) ou dos dois
// (`owner: 'casal'`, o tipo "Sincronizado"). Com dias, vale só neles; sem, todo dia.
async function createHabit(actor, { name, owner, daysOfWeek } = {}) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) throw actionError(400, 'Dê um nome ao hábito');
  const both = owner === 'casal';
  const ownerId = both ? null : (await resolveOnlyFor(owner || actor.userId, actor.team)) || actor.userId;
  const days = Array.isArray(daysOfWeek) ? [...new Set(daysOfWeek)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort() : [];

  const habit = await Habit.create({
    name: cleanName,
    type: both ? 'casal' : 'individual',
    owner: ownerId,
    frequency: days.length && days.length < 7 ? { kind: 'dias_semana', daysOfWeek: days } : { kind: 'diario' },
    createdBy: actor.userId,
    team: actor.team,
  });

  await logActivity({ actor: actor.userId, action: 'created', module: 'habito', item: habit, itemTitle: habit.name, team: actor.team });
  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Novo hábito',
      body: `🎯 Novo hábito criado: "${habit.name}".`,
      link: '/app/habitos',
      category: 'habit',
    }).catch((err) => console.error('Falha ao notificar novo hábito:', err.message));
  }
  const botAction = await recordBotAction(actor, { kind: 'createHabit', itemType: 'Habit', item: habit });
  await announceItemChanged(actor, { itemType: 'Habit', itemId: habit._id, change: 'created' });
  return { habit, botAction };
}

module.exports = { createHabit };
