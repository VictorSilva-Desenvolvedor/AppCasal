// Os dois resumos do dia (avisos-essenciais): `buildMorningSummary` e
// `buildNightSummary`. Devolvem as linhas separadas, cada uma com o assunto,
// para `catalogo-completo` acrescentar as suas (contas) e `resumo-no-grupo`
// tirar o que é pessoal. Sem nada para dizer, devolvem null.
const TaskItem = require('../../models/TaskItem');
const { occursOn } = require('../../utils/recurrence');
const { ensureTaskItemsReset } = require('../taskItemResetService');
const { habitsForUserOnDay } = require('./habitDay');
const { routinesForUserOnDay } = require('./routineDay');
const { hourLabel, joinList, plural } = require('./wording');
const { notPausedOn } = require('../../utils/pause');

// A pausada no dia (acoes-completas) não entra no resumo.
async function dailyTasks(user, dayKey) {
  await ensureTaskItemsReset().catch((err) => console.error('[avisos] virada das tarefas falhou:', err.message));
  return TaskItem.find({ team: user.team, belongsTo: user._id, kind: 'diaria', ...notPausedOn(dayKey) }).sort({ order: 1, createdAt: 1 });
}

// Compromissos do dia da pessoa: com hora primeiro, em ordem; depois os do dia todo.
async function eventsOfDay(user, dayKey) {
  // Exigido aqui: types/events registra tipos no catalog, que exige os tipos.
  const { eventsFor } = require('./types/events');
  const events = (await eventsFor(user)).filter((e) => occursOn(e, dayKey));
  return events.sort((a, b) => {
    if (!a.time !== !b.time) return a.time ? -1 : 1;
    return (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title);
  });
}

async function buildMorningSummary({ user, dayKey }) {
  const events = await eventsOfDay(user, dayKey);
  const habits = await habitsForUserOnDay(user, dayKey);
  const tasks = (await dailyTasks(user, dayKey)).filter((t) => !t.completed);
  const routines = await routinesForUserOnDay(user, dayKey);

  const counts = { events: events.length, habits: habits.length, tasks: tasks.length, routines: routines.length };
  const parts = [
    counts.routines && plural(counts.routines, 'rotina', 'rotinas'),
    counts.events && plural(counts.events, 'compromisso', 'compromissos'),
    counts.habits && plural(counts.habits, 'hábito', 'hábitos'),
    counts.tasks && plural(counts.tasks, 'tarefa', 'tarefas'),
  ].filter(Boolean);
  if (parts.length === 0) return null;

  const lines = [];
  if (routines.length) {
    lines.push({ subject: 'routines', text: routines.map(({ routine }) => `${hourLabel(routine.time)} ${routine.name}`).join(' · ') });
  }
  if (events.length) {
    lines.push({ subject: 'events', text: events.map((e) => (e.time ? `${hourLabel(e.time)} ${e.title}` : e.title)).join(' · ') });
  }
  if (habits.length) lines.push({ subject: 'habits', text: joinList(habits.map((h) => h.habit.name)) });
  if (tasks.length) lines.push({ subject: 'tasks', text: joinList(tasks.map((t) => t.title)) });

  // As tarefas abertas, com o id: os botões "✓" do aviso (botoes-no-aviso).
  const taskItems = tasks.filter((t) => !t.routine).map((t) => ({ id: String(t._id), title: t.title }));
  return { counts, lines, taskItems, title: `Hoje: ${parts.join(', ')}`, body: `${lines[0].text}.` };
}

async function buildNightSummary({ user, dayKey }) {
  const habits = await habitsForUserOnDay(user, dayKey);
  const tasks = await dailyTasks(user, dayKey);
  const routines = await routinesForUserOnDay(user, dayKey);
  if (habits.length === 0 && tasks.length === 0 && routines.length === 0) return null;

  const tasksDone = tasks.filter((t) => t.completed).length;
  const habitsDone = habits.filter((h) => h.done).length;
  const parts = [
    tasks.length && `${tasksDone} de ${plural(tasks.length, 'tarefa', 'tarefas')}`,
    habits.length && `${habitsDone} de ${plural(habits.length, 'hábito', 'hábitos')}`,
  ].filter(Boolean);
  const open = [
    ...tasks.filter((t) => !t.completed).map((t) => t.title),
    ...habits.filter((h) => !h.done).map((h) => h.habit.name),
    ...routines.filter((r) => !r.done).map((r) => r.routine.name),
  ];
  const lines = [
    { subject: 'tasks', text: `${tasksDone} de ${tasks.length}` },
    { subject: 'habits', text: `${habitsDone} de ${habits.length}` },
    { subject: 'open', text: open.length ? `Ficou aberto: ${joinList(open)}` : 'Tudo feito' },
  ];
  return {
    counts: { tasks: tasks.length, tasksDone, habits: habits.length, habitsDone, routines: routines.length, open: open.length },
    lines,
    title: `Hoje: ${parts.join(', ')}`,
    body: `${lines[2].text}.`,
  };
}

module.exports = { buildMorningSummary, buildNightSummary, eventsOfDay };
