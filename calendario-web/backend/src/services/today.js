// O dia de hoje de um casal numa chamada só: compromissos, hábitos e tarefas
// (faixa "hoje" da tela inicial, chat-inicio). Fica separada da rota para o
// resumo da manhã (catalogo-completo) poder usar a mesma conta.
// Todo "hoje" é o dia de São Paulo.
const User = require('../models/User');
const Habit = require('../models/Habit');
const HabitCheckin = require('../models/HabitCheckin');
const TaskItem = require('../models/TaskItem');
const Event = require('../models/Event');
const { dayKeyFromDate, addDaysToKey } = require('../utils/dayKey');
const { occurrencesBetween } = require('../utils/recurrence');
const { isDayExpected, resolveTargetUsersAndCompletion } = require('./habitStreakService');
const { ensureTaskItemsReset } = require('./taskItemResetService');
const { toReview, openPendingFor } = require('./bot/conversation');
const Routine = require('../models/Routine');
const { weekStates } = require('./routineState');
const { dayOfWeekFromKey } = require('../utils/dayKey');
const { notPausedOn } = require('../utils/pause');

const idOf = (v) => (v ? String(v._id || v) : null);

async function eventsOn(team, day) {
  // A data do compromisso é gravada no dia em horário universal, à meia-noite
  // ou ao meio-dia (formulário do calendário): vale qualquer hora daquele dia.
  const candidates = await Event.find({
    team,
    date: { $lt: new Date(`${addDaysToKey(day, 1)}T00:00:00Z`) },
    $or: [
      { date: { $gte: new Date(`${day}T00:00:00Z`) } },
      { recurring: true },
      { 'recurrenceRule.frequency': { $in: ['daily', 'weekly', 'monthly', 'yearly'] } },
    ],
  });
  // O compromisso de uma rotina aparece pela linha da rotina (habito-tarefa).
  return occurrencesBetween(candidates.filter((e) => !e.routine), day, day).map(({ event }) => ({
    id: String(event._id),
    title: event.title,
    day,
    time: event.time || '',
    onlyFor: idOf(event.onlyFor),
    category: event.category || null,
  }));
}

async function habitsOn(team, day, users) {
  const habits = (await Habit.find({ team, active: true, routine: null }).sort({ createdAt: 1 })).filter((h) =>
    isDayExpected(h, day)
  );
  if (!habits.length) return [];
  const checkins = await HabitCheckin.find({ habit: { $in: habits.map((h) => h._id) }, day }).sort({ createdAt: 1 });

  const out = [];
  for (const habit of habits) {
    const mine = checkins.filter((c) => String(c.habit) === String(habit._id));
    const targets = await resolveTargetUsersAndCompletion(habit, day, users);
    out.push({
      id: String(habit._id),
      name: habit.name,
      emoji: habit.emoji,
      type: habit.type,
      goalType: habit.goalType,
      targetValue: habit.targetValue,
      unit: habit.unit,
      // A hora do lembrete põe o hábito na faixa do dia ("Meu dia" no Início).
      reminderTime: habit.reminderTime || null,
      frequency: habit.frequency.kind,
      owner: habit.type === 'individual' ? idOf(habit.owner) : null,
      people: targets.map(({ user, done }) => {
        const own = mine.filter((c) => String(c.user) === String(user._id));
        return {
          userId: String(user._id),
          done,
          value: own.reduce((acc, c) => acc + (c.value || 0), 0),
          checkinIds: own.map((c) => String(c._id)),
        };
      }),
    });
  }
  return out;
}

// As diárias (feitas ou não) e as avulsas abertas ou concluídas hoje; a
// avulsa concluída hoje fica para a pessoa ver o ponto-cruz até amanhã.
// A pausada no dia fica de fora (acoes-completas).
async function tasksOn(team, day) {
  const tasks = await TaskItem.find({ team, kind: { $in: ['diaria', 'unica'] }, ...notPausedOn(day) }).sort({ kind: 1, period: 1, order: 1, createdAt: 1 });
  return tasks
    .filter((t) => t.kind === 'diaria' || !t.completed || (t.completedAt && dayKeyFromDate(t.completedAt) === day))
    .map((t) => ({
      id: String(t._id),
      title: t.title,
      kind: t.kind,
      period: t.period || 'dia-todo',
      belongsTo: idOf(t.belongsTo),
      completed: Boolean(t.completed),
      completedBy: idOf(t.completedBy),
      completedAt: t.completedAt || null,
    }));
}

// As rotinas do dia (habito-tarefa): uma linha por rotina que vale hoje, com
// a sequência (em semanas) e se já está feita. Feita = marcada hoje ou com a
// semana já completa em outros dias. Semana pulada não aparece.
async function routinesOn(team, day) {
  const dow = dayOfWeekFromKey(day);
  const routines = await Routine.find({ team, archived: false, daysOfWeek: dow, startDay: { $lte: day } }).sort({ time: 1, createdAt: 1 });
  if (!routines.length) return [];
  const states = await weekStates(routines, day);
  const visible = routines.filter((r) => !states.get(String(r._id)).skipped);
  const habits = await Habit.find({ _id: { $in: visible.map((r) => r.habit) } }, 'currentStreak');
  const streakOf = new Map(habits.map((h) => [String(h._id), h.currentStreak || 0]));
  const todays = await HabitCheckin.find({ habit: { $in: visible.map((r) => r.habit) }, day }, 'habit user');

  return visible.map((r) => {
    const state = states.get(String(r._id));
    const mine = todays.find((c) => String(c.habit) === String(r.habit) && String(c.user) === String(r.owner));
    return {
      id: String(r._id),
      name: r.name,
      time: r.time,
      owner: idOf(r.owner),
      habitId: idOf(r.habit),
      taskId: idOf(r.task),
      eventId: idOf(r.event),
      streak: streakOf.get(String(r.habit)) || 0,
      done: state.doneToday || state.complete,
      checkinId: mine ? String(mine._id) : null,
      week: { done: state.done, expected: state.expected },
    };
  });
}

async function getToday({ team, userId, now = new Date() }) {
  // Sem isto, quem abre o app antes de alguém abrir a tela de Tarefas veria a
  // diária de ontem ainda feita.
  await ensureTaskItemsReset().catch((err) => console.error('[hoje] virada das tarefas falhou:', err.message));

  const day = dayKeyFromDate(now);
  const users = await User.find({ team }).sort({ createdAt: 1 }).select('name includeInHabits');
  const habitUsers = users.filter((u) => u.includeInHabits !== false);

  const [events, habits, tasks, review, pending, routines] = await Promise.all([
    eventsOn(team, day),
    habitsOn(team, day, habitUsers),
    tasksOn(team, day),
    // O contador "confira" do casal e a pergunta em aberto de quem abriu
    // (a do par não aparece aqui; ela está na conversa).
    toReview({ team }),
    openPendingFor({ team, userId, now }),
    routinesOn(team, day),
  ]);

  return {
    day,
    me: idOf(userId),
    people: users.map((u) => ({ id: String(u._id), name: u.name })),
    events,
    habits,
    tasks,
    routines,
    review,
    pending,
  };
}

module.exports = { getToday };
