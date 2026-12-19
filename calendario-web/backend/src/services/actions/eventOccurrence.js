const Event = require('../../models/Event');
const { actionError } = require('./errors');
const { activeRoutineOf, lockedError } = require('./routineLock');
const { findEventInTeam } = require('./updateEvent');
const { skipEventDate } = require('./skipEventDate');
const { normalizeRule, occursOn, getOccurrencesInRange, eventDayKey } = require('../../utils/recurrence');
const { addDaysToKey, daysBetweenKeys } = require('../../utils/dayKey');
const { updateEvent } = require('./updateEvent');
const { deleteEvent } = require('./deleteEvent');
const { logActivity, formatDate } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { announceItemChanged } = require('./announce');
const { resolveOnlyFor } = require('./eventRules');
const { itemLink } = require('../notify/itemLink');

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const SCOPES = ['one', 'following'];

// Uma vez de um compromisso que se repete (calendario-enxuto): "só este dia"
// (scope 'one') ou "este e os próximos" (scope 'following'), para mudar
// (`changes`) ou apagar (`remove`). O passado nunca é reescrito.
//
// Compromisso de rotina não passa por aqui: dia e hora são da rotina.
async function changeOccurrence(actor, { eventId, day, scope, remove = false, changes = {} } = {}) {
  if (!DAY_KEY.test(String(day || ''))) throw actionError(400, 'Dia inválido');
  if (!SCOPES.includes(scope)) throw actionError(400, 'Alcance inválido');

  const event = await findEventInTeam(eventId, actor.team);
  const routine = await activeRoutineOf(event);
  if (routine) throw lockedError(routine);
  if (normalizeRule(event).frequency === 'none') throw actionError(400, 'O compromisso não se repete');

  if (scope === 'one' && remove) return skipEventDate(actor, { eventId: event._id, day });

  if (!occursOn(event, day)) throw actionError(400, 'O compromisso não acontece nesse dia');
  if (scope === 'one') return changeOneDay(actor, event, day, changes);
  return splitSeries(actor, event, day, { remove, changes });
}

function has(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

// Os dados da série que um compromisso derivado dela leva, com as mudanças.
async function derivedFields(actor, event, changes) {
  const base = event.toObject({ depopulate: true });
  const fields = {
    title: base.title,
    description: base.description,
    time: base.time,
    attachments: base.attachments,
    category: base.category,
    color: base.color,
    reminderOffsets: base.reminderOffsets,
    hideWhenPast: base.hideWhenPast,
    onlyFor: base.onlyFor,
  };
  for (const key of Object.keys(fields)) {
    if (has(changes, key)) fields[key] = changes[key];
  }
  fields.time = fields.time || '';
  if (has(changes, 'onlyFor')) fields.onlyFor = await resolveOnlyFor(changes.onlyFor, actor.team);
  return fields;
}

// "Só este dia": a data tocada é pulada na série e nasce um compromisso avulso
// com os mesmos dados, na data e hora novas. Devolve a série e o avulso.
async function changeOneDay(actor, event, day, changes) {
  if (!Object.keys(changes).length) throw actionError(400, 'Nada para mudar');
  const fields = await derivedFields(actor, event, changes);

  event.skippedDates = [...new Set([...(event.skippedDates || []), day])].sort();
  await event.save();

  const created = await Event.create({
    ...fields,
    date: changes.date || day,
    recurring: false,
    recurrenceRule: { frequency: 'none' },
    seriesOf: event._id,
    creator: actor.userId,
    team: actor.team,
  });

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    item: created,
    details: `Mudou só o dia ${day.slice(8, 10)}/${day.slice(5, 7)} para ${formatDate(created.date)}`,
    team: actor.team,
  });

  await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'updated' });
  await announceItemChanged(actor, { itemType: 'Event', itemId: created._id, change: 'created' });
  await partnerDid({
    actorId: actor.userId,
    kind: 'event-updated',
    name: created.title,
    itemType: 'Event',
    itemId: created._id,
    onlyFor: created.onlyFor,
    link: itemLink('event', created._id, created.date.toISOString().slice(0, 10)),
  });

  return { event: await Event.findById(event._id), created: await created.populate('creator', 'name') };
}

// Mudar o dia de uma série semanal leva os dias da semana junto: "toda quarta"
// movida um dia para a frente vira "toda quinta".
function shiftedRule(rule, fromDay, toDay) {
  const next = {
    frequency: rule.frequency,
    interval: rule.interval,
    daysOfWeek: [...rule.daysOfWeek],
    endDate: rule.endDate,
    endCount: rule.endCount,
  };
  const delta = daysBetweenKeys(fromDay, toDay);
  if (rule.frequency === 'weekly' && delta && next.daysOfWeek.length) {
    next.daysOfWeek = [...new Set(next.daysOfWeek.map((d) => (((d + delta) % 7) + 7) % 7))].sort((a, b) => a - b);
  }
  return next;
}

function movedDay(changes, day) {
  return changes.date ? eventDayKey(new Date(changes.date)) : day;
}

// "Este e os próximos": a série antiga termina na véspera do dia tocado e nasce
// uma série nova a partir dele, com a mudança. As vezes passadas ficam como
// foram. Apagar só termina a série. Tocando a primeira vez, vale para a série
// inteira (sem criar outra).
async function splitSeries(actor, event, day, { remove, changes }) {
  if (!remove && !Object.keys(changes).length) throw actionError(400, 'Nada para mudar');
  const rule = normalizeRule(event);
  const eve = addDaysToKey(day, -1);
  const before = getOccurrencesInRange(event.date, rule, event.date, new Date(`${eve}T00:00:00.000Z`)).length;
  const newDay = movedDay(changes, day);

  if (eventDayKey(event.date) >= day || before === 0) {
    if (remove) {
      await deleteEvent(actor, { eventId: event._id });
      return { event: null, created: null };
    }
    const whole = { ...changes };
    if (!has(whole, 'recurrenceRule') && newDay !== day) whole.recurrenceRule = shiftedRule(rule, day, newDay);
    const { event: updated } = await updateEvent(actor, { eventId: event._id, changes: whole });
    return { event: updated, created: null };
  }

  const skipped = event.skippedDates || [];
  event.recurrenceRule = { ...rule, endDate: new Date(`${eve}T00:00:00.000Z`) };
  event.recurring = true;
  event.skippedDates = skipped.filter((d) => d < day);
  await event.save();

  if (remove) {
    await logActivity({
      actor: actor.userId,
      action: 'updated',
      item: event,
      details: `Encerrou a repetição antes de ${day.slice(8, 10)}/${day.slice(5, 7)}`,
      team: actor.team,
    });
    await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'updated' });
    await partnerDid({ actorId: actor.userId, kind: 'event-updated', name: event.title, itemType: 'Event', itemId: event._id, onlyFor: event.onlyFor, link: '/app/calendario' });
    return { event: await Event.findById(event._id), created: null };
  }

  const fields = await derivedFields(actor, event, changes);
  const nextRule = has(changes, 'recurrenceRule') && changes.recurrenceRule ? { ...changes.recurrenceRule } : shiftedRule(rule, day, newDay);
  if (!has(changes, 'recurrenceRule') && rule.endCount) nextRule.endCount = Math.max(1, rule.endCount - before);
  const created = await Event.create({
    ...fields,
    date: newDay,
    recurrenceRule: nextRule,
    recurring: (nextRule.frequency || 'none') !== 'none',
    skippedDates: newDay === day ? skipped.filter((d) => d >= day) : [],
    seriesOf: event.seriesOf || event._id,
    creator: actor.userId,
    team: actor.team,
  });

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    item: created,
    details: `Mudou a partir de ${day.slice(8, 10)}/${day.slice(5, 7)}`,
    team: actor.team,
  });
  await announceItemChanged(actor, { itemType: 'Event', itemId: event._id, change: 'updated' });
  await announceItemChanged(actor, { itemType: 'Event', itemId: created._id, change: 'created' });
  await partnerDid({
    actorId: actor.userId,
    kind: 'event-updated',
    name: created.title,
    itemType: 'Event',
    itemId: created._id,
    onlyFor: created.onlyFor,
    link: itemLink('event', created._id, newDay),
  });

  return { event: await Event.findById(event._id), created: await created.populate('creator', 'name') };
}

module.exports = { changeOccurrence, SCOPES };
