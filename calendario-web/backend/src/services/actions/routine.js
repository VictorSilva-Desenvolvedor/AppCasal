const Routine = require('../../models/Routine');
const Event = require('../../models/Event');
const Habit = require('../../models/Habit');
const TaskItem = require('../../models/TaskItem');
const { logActivity } = require('../activityLogger');
const { notifyPartner } = require('../notificationService');
const { actionError } = require('./errors');
const { resolveOnlyFor } = require('./eventRules');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { isBot } = require('./actor');
const { dayKeyFromDate, mondayStartKey, addDaysToKey } = require('../../utils/dayKey');
const { occurrenceDays } = require('../../utils/recurrence');

// A rotina conectada (habito-tarefa): um pedido só cria o compromisso semanal,
// o hábito e a tarefa, ligados pela Routine. As três criações internas não
// avisam ninguém; a rotina avisa uma vez.

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

// "quarta", "segunda, quarta e sexta" (na ordem da semana, começando na segunda).
function daysLabel(daysOfWeek) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const names = order.filter((d) => daysOfWeek.includes(d)).map((d) => WEEKDAYS[d]);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

// Confere e normaliza nome, dias e hora. Usada ao criar e ao mudar a regra.
function validateRule({ name, daysOfWeek, time }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) throw actionError(400, 'Dê um nome à rotina');
  const valid = Array.isArray(daysOfWeek) && daysOfWeek.length > 0 && daysOfWeek.every((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  if (!valid) throw actionError(400, 'Escolha ao menos um dia da semana');
  if (typeof time !== 'string' || !TIME.test(time)) throw actionError(400, 'Informe a hora da rotina (HH:MM)');
  return { name: cleanName, daysOfWeek: [...new Set(daysOfWeek)].sort((a, b) => a - b), time };
}

// As peças nascem do jeito que a rotina pede: compromisso sem contagem
// regressiva e só do dono; hábito individual sem horário de lembrete e sem
// faltas toleradas (o que absorve imprevisto é outro dia da semana ou pular a
// semana); tarefa semanal na lista do dono.
function eventFields(routine, actor, { name, daysOfWeek, time }, fromDay) {
  return {
    title: name,
    date: new Date(`${fromDay}T00:00:00.000Z`),
    time,
    recurring: true,
    recurrenceRule: { frequency: 'weekly', interval: 1, daysOfWeek },
    reminderOffsets: [],
    onlyFor: routine.owner,
    creator: actor.userId,
    team: actor.team,
    routine: routine._id,
  };
}

async function removeQuietly(created) {
  await Promise.all(
    created.map(([Model, id]) => Model.deleteOne({ _id: id }).catch((err) => console.error('Falha ao limpar a rotina:', err.message)))
  );
}

// Um compromisso semanal que já existe vira rotina sem duplicar (UC23): a
// regra vem dele, e ele passa a ser o compromisso da rotina.
async function existingWeeklyEvent(eventId, team) {
  const event = require('mongoose').isValidObjectId(eventId) ? await Event.findById(eventId) : null;
  if (!event || String(event.team) !== team) throw actionError(404, 'Evento não encontrado');
  const rule = event.recurrenceRule || {};
  if (rule.frequency !== 'weekly' || (rule.interval || 1) !== 1 || !event.time) {
    throw actionError(400, 'Só um compromisso que repete toda semana, com hora, vira rotina');
  }
  if (event.routine) throw actionError(409, 'Esse compromisso já é de uma rotina');
  return event;
}

async function createRoutine(actor, input = {}, { now = new Date() } = {}) {
  const fromEvent = input.fromEvent ? await existingWeeklyEvent(input.fromEvent, actor.team) : null;
  const rule = fromEvent
    ? validateRule({
        name: input.name || fromEvent.title,
        daysOfWeek: fromEvent.recurrenceRule.daysOfWeek.length ? fromEvent.recurrenceRule.daysOfWeek : [fromEvent.date.getUTCDay()],
        time: fromEvent.time,
      })
    : validateRule(input);
  const owner = (await resolveOnlyFor(input.owner || fromEvent?.onlyFor || actor.userId, actor.team)) || actor.userId;
  const today = dayKeyFromDate(now);
  // O que o compromisso que já existia era antes (para o desfazer devolver).
  const eventBefore = fromEvent
    ? { id: String(fromEvent._id), reminderOffsets: [...fromEvent.reminderOffsets], onlyFor: fromEvent.onlyFor ? String(fromEvent.onlyFor) : null }
    : null;

  // Não é uma operação só no banco: se uma peça falhar, as que já nasceram
  // saem e o erro sobe.
  const created = [];
  let routine;
  try {
    routine = await Routine.create({
      team: actor.team,
      owner,
      ...rule,
      startDay: today,
      createdBy: actor.userId,
    });
    created.push([Routine, routine._id]);

    let event;
    if (fromEvent) {
      fromEvent.routine = routine._id;
      fromEvent.reminderOffsets = [];
      fromEvent.onlyFor = owner;
      event = await fromEvent.save();
    } else {
      event = await Event.create(eventFields(routine, actor, rule, today));
      created.push([Event, event._id]);
    }

    const habit = await Habit.create({
      name: rule.name,
      type: 'individual',
      owner,
      frequency: { kind: 'dias_semana', daysOfWeek: rule.daysOfWeek },
      reminderTime: null,
      maxMissesPerWeek: 0,
      createdBy: actor.userId,
      team: actor.team,
      routine: routine._id,
    });
    created.push([Habit, habit._id]);

    const task = await TaskItem.create({
      title: rule.name,
      kind: 'semanal',
      period: 'dia-todo',
      belongsTo: owner,
      createdBy: actor.userId,
      lastResetKey: today,
      team: actor.team,
      routine: routine._id,
    });
    created.push([TaskItem, task._id]);

    routine.event = event._id;
    routine.habit = habit._id;
    routine.task = task._id;
    await routine.save();
  } catch (err) {
    await removeQuietly(created);
    if (eventBefore) {
      await Event.updateOne({ _id: eventBefore.id }, { routine: null, reminderOffsets: eventBefore.reminderOffsets, onlyFor: eventBefore.onlyFor });
    }
    throw err;
  }

  await logActivity({
    actor: actor.userId,
    action: 'created',
    module: 'habito',
    item: routine,
    itemTitle: routine.name,
    details: `Criou a rotina: ${daysLabel(routine.daysOfWeek)} às ${routine.time}`,
    team: actor.team,
  });

  // Um aviso ao par, não três. Pelo robô quem avisa é a fila (costuras.md).
  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Nova rotina',
      body: `🔁 Nova rotina: "${routine.name}" (${daysLabel(routine.daysOfWeek)} às ${routine.time}).`,
      link: '/app/habitos',
      category: 'habit',
    }).catch((err) => console.error('Falha ao notificar nova rotina:', err.message));
  }

  const botAction = await recordBotAction(actor, {
    kind: 'createRoutine',
    itemType: 'Routine',
    item: routine,
    before: eventBefore ? { fromEvent: eventBefore } : null,
  });
  await announceItemChanged(actor, { itemType: 'Routine', itemId: routine._id, change: 'created' });

  return { routine, botAction };
}

async function findRoutineInTeam(routineId, team) {
  const routine = require('mongoose').isValidObjectId(routineId) ? await Routine.findById(routineId) : null;
  if (!routine || routine.team !== team || routine.archived) throw actionError(404, 'Rotina não encontrada');
  return routine;
}

// Tira a rotina: os compromissos (atual e anteriores) e a tarefa saem; o
// hábito é arquivado com todas as marcações, que são o histórico da rotina.
async function dismantle(routine) {
  await Event.deleteMany({ _id: { $in: [routine.event, ...routine.pastEvents].filter(Boolean) } });
  if (routine.task) await TaskItem.deleteOne({ _id: routine.task });
  if (routine.habit) await Habit.updateOne({ _id: routine.habit }, { active: false });
  routine.archived = true;
  await routine.save();
}

async function deleteRoutine(actor, { routineId } = {}) {
  const routine = await findRoutineInTeam(routineId, actor.team);
  await dismantle(routine);

  await logActivity({
    actor: actor.userId,
    action: 'deleted',
    module: 'habito',
    itemTitle: routine.name,
    details: 'Apagou a rotina; o hábito ficou arquivado com o histórico',
    team: actor.team,
  });

  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Rotina apagada',
      body: `🔁 A rotina "${routine.name}" foi apagada. O histórico ficou nos hábitos arquivados.`,
      link: '/app/habitos',
      category: 'habit',
    }).catch((err) => console.error('Falha ao notificar rotina apagada:', err.message));
  }

  await announceItemChanged(actor, { itemType: 'Routine', itemId: routine._id, change: 'deleted' });
  return { routine };
}

function weekLabel(week) {
  return `${week.slice(8, 10)}/${week.slice(5, 7)}`;
}

// Os dias da semana em que o compromisso atual cairia, sem contar os pulos.
function eventDaysInWeek(event, week) {
  const plain = { ...event.toObject(), skippedDates: [] };
  return occurrenceDays(plain, week, addDaysToKey(week, 6));
}

async function refreshStreak(routine, todayKey) {
  const { recalcRoutineStreak } = require('../routineStreakRecalc');
  if (routine.habit) await recalcRoutineStreak(routine.habit, { todayKey });
}

// Pular uma semana (habito-tarefa): não conta nem quebra a sequência. A semana
// fica na rotina; os dias dela saem da repetição do compromisso (é o que o
// calendário e o Google leem) e o aviso pendente cai.
async function skipRoutineWeek(actor, { routineId, day } = {}, { now = new Date() } = {}) {
  const routine = await findRoutineInTeam(routineId, actor.team);
  const today = dayKeyFromDate(now);
  const week = mondayStartKey(day || today);
  if (week < mondayStartKey(today)) throw actionError(400, 'Só dá para pular esta semana ou uma das próximas');

  const added = !routine.skippedWeeks.includes(week);
  let addedDays = [];
  if (added) {
    routine.skippedWeeks = [...routine.skippedWeeks, week].sort();
    await routine.save();
    const event = routine.event ? await Event.findById(routine.event) : null;
    if (event) {
      addedDays = eventDaysInWeek(event, week).filter((d) => !event.skippedDates.includes(d));
      event.skippedDates = [...event.skippedDates, ...addedDays].sort();
      await event.save();
    }
    await refreshStreak(routine, today);
    await logActivity({
      actor: actor.userId,
      action: 'updated',
      module: 'habito',
      itemTitle: routine.name,
      details: `Pulou a semana de ${weekLabel(week)} da rotina`,
      team: actor.team,
    });
  }

  const botAction = await recordBotAction(actor, {
    kind: 'skipRoutineWeek',
    itemType: 'Routine',
    item: routine,
    before: { week, added, days: addedDays },
  });
  await announceItemChanged(actor, { itemType: 'Routine', itemId: routine._id, change: 'updated' });
  return { routine, week, added, botAction };
}

// Desfaz o pulo de uma semana: a semana volta a contar e os dias voltam ao
// compromisso.
async function unskipRoutineWeek(actor, { routineId, week, days } = {}, { now = new Date() } = {}) {
  const routine = await findRoutineInTeam(routineId, actor.team);
  const monday = week ? mondayStartKey(week) : null;
  if (!monday || !routine.skippedWeeks.includes(monday)) throw actionError(400, 'Essa semana não está pulada');

  routine.skippedWeeks = routine.skippedWeeks.filter((w) => w !== monday);
  await routine.save();
  const event = routine.event ? await Event.findById(routine.event) : null;
  if (event) {
    const back = new Set(days || eventDaysInWeek(event, monday));
    event.skippedDates = event.skippedDates.filter((d) => !back.has(d));
    await event.save();
  }
  await refreshStreak(routine, dayKeyFromDate(now));
  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'habito',
    itemTitle: routine.name,
    details: `A semana de ${weekLabel(monday)} da rotina voltou a valer`,
    team: actor.team,
  });
  await announceItemChanged(actor, { itemType: 'Routine', itemId: routine._id, change: 'updated' });
  return { routine };
}

const sameList = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// Mudar a rotina sem mexer no passado (habito-tarefa). Nome: hábito, tarefa e
// compromisso atual acompanham. Dia ou hora: o compromisso tem uma regra só,
// então o atual termina ontem (as quartas passadas continuam às 15h) e nasce
// um novo a partir de hoje, com a cor, a descrição e os anexos do antigo. As
// marcações do hábito são por dia e não mudam; a sequência é refeita.
async function updateRoutine(actor, { routineId, changes = {} } = {}, { now = new Date() } = {}) {
  const routine = await findRoutineInTeam(routineId, actor.team);
  const rule = validateRule({
    name: changes.name ?? routine.name,
    daysOfWeek: changes.daysOfWeek ?? routine.daysOfWeek,
    time: changes.time ?? routine.time,
  });
  const today = dayKeyFromDate(now);
  const ruleChanged = !sameList(rule.daysOfWeek, routine.daysOfWeek) || rule.time !== routine.time;
  const renamed = rule.name !== routine.name;
  if (!ruleChanged && !renamed) return { routine };

  if (ruleChanged) {
    const old = routine.event ? await Event.findById(routine.event) : null;
    const fresh = await Event.create({
      ...eventFields(routine, actor, rule, today),
      description: old?.description || '',
      attachments: old?.attachments || [],
      category: old?.category || null,
      color: old?.color || null,
      // As semanas já puladas daqui para a frente continuam puladas.
      skippedDates: [],
    });
    const ahead = routine.skippedWeeks.filter((w) => w >= mondayStartKey(today));
    fresh.skippedDates = ahead.flatMap((w) => eventDaysInWeek(fresh, w)).sort();
    await fresh.save();
    if (old) {
      // Começou hoje: não tem passado a guardar.
      if (old.date.toISOString().slice(0, 10) >= today) {
        await Event.deleteOne({ _id: old._id });
      } else {
        old.recurrenceRule.endDate = new Date(`${addDaysToKey(today, -1)}T00:00:00.000Z`);
        await old.save();
        routine.pastEvents = [...routine.pastEvents, old._id];
      }
    }
    routine.event = fresh._id;
  } else if (routine.event) {
    await Event.updateOne({ _id: routine.event }, { title: rule.name });
  }

  routine.name = rule.name;
  routine.daysOfWeek = rule.daysOfWeek;
  routine.time = rule.time;
  await routine.save();
  if (routine.habit) {
    await Habit.updateOne({ _id: routine.habit }, { name: rule.name, frequency: { kind: 'dias_semana', daysOfWeek: rule.daysOfWeek, timesPerWeek: null } });
  }
  if (routine.task) await TaskItem.updateOne({ _id: routine.task }, { title: rule.name });
  if (ruleChanged) await refreshStreak(routine, today);

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'habito',
    itemTitle: routine.name,
    details: `Mudou a rotina: ${daysLabel(routine.daysOfWeek)} às ${routine.time}`,
    team: actor.team,
  });
  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Rotina alterada',
      body: `🔁 A rotina "${routine.name}" agora é ${daysLabel(routine.daysOfWeek)} às ${routine.time}.`,
      link: '/app/habitos',
      category: 'habit',
    }).catch((err) => console.error('Falha ao notificar rotina alterada:', err.message));
  }
  await announceItemChanged(actor, { itemType: 'Routine', itemId: routine._id, change: 'updated' });
  return { routine };
}

module.exports = { createRoutine, updateRoutine, deleteRoutine, skipRoutineWeek, unskipRoutineWeek, weekLabel, findRoutineInTeam, dismantle, validateRule, daysLabel, eventFields, WEEKDAYS };
