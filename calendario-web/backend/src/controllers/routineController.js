const Routine = require('../models/Routine');
const Habit = require('../models/Habit');
const { appActor } = require('../services/actions/actor');
const { createRoutine, updateRoutine, deleteRoutine, skipRoutineWeek, unskipRoutineWeek } = require('../services/actions/routine');
const { weekStates } = require('../services/routineState');
const { todayKeyInTimezone } = require('../utils/dayKey');

const idOf = (v) => (v ? String(v._id || v) : null);

// A rotina como as telas leem: a regra, as peças, a semana corrente e a
// sequência (do hábito, em semanas).
function present(routine, state, habit) {
  return {
    id: String(routine._id),
    name: routine.name,
    daysOfWeek: routine.daysOfWeek,
    time: routine.time,
    owner: idOf(routine.owner),
    startDay: routine.startDay,
    skippedWeeks: routine.skippedWeeks,
    event: idOf(routine.event),
    habit: idOf(routine.habit),
    task: idOf(routine.task),
    week: state
      ? { start: state.weekStart, expected: state.expected, done: state.done, skipped: state.skipped, doneToday: state.doneToday }
      : null,
    streak: { current: habit?.currentStreak || 0, best: habit?.bestStreak || 0 },
  };
}

async function presentAll(routines) {
  const today = todayKeyInTimezone();
  const states = await weekStates(routines, today);
  const habits = await Habit.find({ _id: { $in: routines.map((r) => r.habit).filter(Boolean) } }, 'currentStreak bestStreak');
  const byId = new Map(habits.map((h) => [String(h._id), h]));
  return routines.map((r) => present(r, states.get(String(r._id)), byId.get(String(r.habit))));
}

async function list(req, res) {
  const routines = await Routine.find({ team: req.userTeam, archived: false }).sort({ time: 1, createdAt: 1 });
  res.json(await presentAll(routines));
}

async function create(req, res) {
  const { routine } = await createRoutine(appActor(req), req.body);
  const [out] = await presentAll([routine]);
  res.status(201).json(out);
}

async function remove(req, res) {
  await deleteRoutine(appActor(req), { routineId: req.params.id });
  res.status(204).send();
}

// Mudar nome, dias ou hora: { name?, daysOfWeek?, time? }.
async function update(req, res) {
  const { name, daysOfWeek, time } = req.body || {};
  const { routine } = await updateRoutine(appActor(req), { routineId: req.params.id, changes: { name, daysOfWeek, time } });
  const [out] = await presentAll([routine]);
  res.json(out);
}

// Pular uma semana: { day } opcional (padrão: esta semana).
async function skip(req, res) {
  const { routine } = await skipRoutineWeek(appActor(req), { routineId: req.params.id, day: req.body?.day });
  const [out] = await presentAll([routine]);
  res.json(out);
}

// Desfazer o pulo: { week } (a segunda-feira, ou qualquer dia da semana).
async function unskip(req, res) {
  const { routine } = await unskipRoutineWeek(appActor(req), { routineId: req.params.id, week: req.body?.week });
  const [out] = await presentAll([routine]);
  res.json(out);
}

module.exports = { list, create, update, remove, skip, unskip, presentAll };
