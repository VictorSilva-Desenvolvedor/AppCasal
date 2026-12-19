const Event = require('../models/Event');
const { normalizeRule, getOccurrencesInRange, toUTCDateOnly } = require('../utils/recurrence');
const { createEvent, DEFAULT_REMINDER_OFFSETS } = require('../services/actions/createEvent');
const { appActor } = require('../services/actions/actor');
const { updateEvent, EDITABLE } = require('../services/actions/updateEvent');
const { deleteEvent } = require('../services/actions/deleteEvent');
const { changeOccurrence } = require('../services/actions/eventOccurrence');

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

// Mudança parcial (calendario-enxuto): só os campos que vierem mudam. É o que
// a edição simples por toque e o arrastar usam; cor, anexos e lembretes que não
// vierem ficam como estão.
async function patch(req, res) {
  const body = req.body || {};
  const changes = {};
  for (const key of EDITABLE) {
    if (body[key] !== undefined) changes[key] = body[key];
  }
  if (Object.prototype.hasOwnProperty.call(changes, 'time')) changes.time = changes.time || '';
  if (Object.prototype.hasOwnProperty.call(changes, 'color')) changes.color = changes.color || null;
  if (Object.prototype.hasOwnProperty.call(changes, 'category')) changes.category = changes.category || null;

  const { event } = await updateEvent(appActor(req), { eventId: req.params.id, changes });
  res.json(event);
}

// Uma vez de um compromisso que se repete: "só este dia" ou "este e os
// próximos", para mudar ou apagar. Corpo: { day, scope, remove?, changes? }.
async function occurrence(req, res) {
  const { day, scope, remove: shouldRemove, changes } = req.body || {};
  const picked = {};
  for (const key of EDITABLE) {
    if (changes && changes[key] !== undefined) picked[key] = changes[key];
  }
  const result = await changeOccurrence(appActor(req), {
    eventId: req.params.id,
    day,
    scope,
    remove: Boolean(shouldRemove),
    changes: picked,
  });
  res.json({ event: result.event || null, created: result.created || null });
}

async function remove(req, res) {
  await deleteEvent(appActor(req), { eventId: req.params.id });
  res.status(204).send();
}

module.exports = { list, create, update, patch, occurrence, remove, upcomingReminders };
