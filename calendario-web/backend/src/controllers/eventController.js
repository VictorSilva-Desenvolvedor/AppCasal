const Event = require('../models/Event');
const { logActivity, formatDate } = require('../services/activityLogger');
const { normalizeRule, getOccurrencesInRange, toUTCDateOnly } = require('../utils/recurrence');
const { notifyPartner } = require('../services/notificationService');
const { createEvent, DEFAULT_REMINDER_OFFSETS } = require('../services/actions/createEvent');
const { appActor } = require('../services/actions/actor');
const { updateEvent } = require('../services/actions/updateEvent');
const { itemLink } = require('../services/notify/itemLink');
const { announceItemChanged } = require('../services/actions/announce');

async function list(req, res) {
  const events = await Event.find({ team: req.userTeam }).populate('creator', 'name').sort({ date: 1 });
  res.json(events);
}

async function upcomingReminders(req, res) {
  const todayUTC = toUTCDateOnly(new Date());
  const events = await Event.find({ team: req.userTeam });

  const maxOffset = events.reduce((max, event) => {
    const offsets = event.reminderOffsets?.length ? event.reminderOffsets : DEFAULT_REMINDER_OFFSETS;
    return Math.max(max, ...offsets);
  }, Math.max(...DEFAULT_REMINDER_OFFSETS));
  const rangeEnd = new Date(todayUTC.getTime() + maxOffset * 86400000);

  const reminders = [];
  for (const event of events) {
    const offsets = event.reminderOffsets?.length ? event.reminderOffsets : DEFAULT_REMINDER_OFFSETS;
    const rule = normalizeRule(event);

    for (const occurrence of getOccurrencesInRange(event.date, rule, todayUTC, rangeEnd)) {
      const diffDays = Math.round((occurrence.getTime() - todayUTC.getTime()) / 86400000);
      if (!offsets.includes(diffDays)) continue;

      reminders.push({
        eventId: event._id,
        title: event.title,
        category: event.category,
        occurrenceDate: occurrence,
        diffDays,
      });
    }
  }

  reminders.sort((a, b) => a.diffDays - b.diffDays);
  res.json(reminders);
}

async function create(req, res) {
  const { event } = await createEvent(appActor(req), req.body);
  res.status(201).json(event);
}

// A tela manda o compromisso inteiro e a edição substitui tudo, como sempre:
// o que não vier volta ao padrão (hora vazia, sem cor, lembretes 10, 5, 3 e 1).
// A regra mora em updateEvent, que muda só o que recebe.
async function update(req, res) {
  const { title, description, date, time, attachments, recurrenceRule, category, color, reminderOffsets, hideWhenPast } =
    req.body;

  const changes = {
    title,
    description,
    date,
    time: time || '',
    attachments,
    recurrenceRule,
    category: category || null,
    color: color || null,
    reminderOffsets: Array.isArray(reminderOffsets) && reminderOffsets.length ? reminderOffsets : DEFAULT_REMINDER_OFFSETS,
    hideWhenPast: Boolean(hideWhenPast),
  };
  // "É só de fulano" só muda quando o pedido traz o campo: as telas de hoje não
  // o enviam, e editar por elas não pode apagar o que o robô marcou.
  if (req.body.onlyFor !== undefined) changes.onlyFor = req.body.onlyFor;

  const { event } = await updateEvent(appActor(req), { eventId: req.params.id, changes });
  res.json(event);
}

async function remove(req, res) {
  const event = await Event.findOneAndDelete({ _id: req.params.id, team: req.userTeam });

  if (!event) {
    return res.status(404).json({ message: 'Evento não encontrado' });
  }

  await logActivity({
    actor: req.userId,
    action: 'deleted',
    itemTitle: event.title,
    details: `Excluiu o evento de ${formatDate(event.date)}`,
    team: req.userTeam,
  });

  await announceItemChanged(appActor(req), { itemType: 'Event', itemId: event._id, change: 'deleted' });

  res.status(204).send();

  notifyPartner({
    actorId: req.userId,
    title: 'Evento excluído',
    body: `📅 O evento "${event.title}" foi excluído.`,
    link: '/app/calendario',
    category: 'event',
  }).catch((err) => console.error('Falha ao notificar exclusão de evento:', err.message));
}

module.exports = { list, create, update, remove, upcomingReminders };
