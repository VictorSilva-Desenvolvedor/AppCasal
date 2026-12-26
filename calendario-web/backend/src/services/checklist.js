// Listas marcáveis (consultas-do-robo e botoes-no-aviso): a resposta do robô a
// "quais minhas tarefas?" e a folha aberta pelo "Ver todas" do aviso. Um item
// é { kind: 'task' | 'habit', id, title, note, done, checkable }. Marcar e
// desmarcar passam pelas mesmas ações da tela (services/actions/):
// - tarefa: completeTask, que NÃO alterna (pede o estado desejado);
// - hábito de um toque: checkinHabit para marcar, uncheckHabitDay para
//   desmarcar (só a marcação de quem pede, só hoje).
// Repetir o mesmo pedido dá o mesmo resultado.
const TaskItem = require('../models/TaskItem');
const Habit = require('../models/Habit');
const User = require('../models/User');
const { todayKeyInTimezone } = require('../utils/dayKey');
const { actionError } = require('./actions/errors');

const TASK_NOTE = { diaria: 'hoje', semanal: 'esta semana', mensal: 'este mês' };
const PERIOD_LABEL = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
const ONE_TAP_TYPES = ['individual', 'casal', 'espelhado'];

// Marca/desmarca com um toque: o simples (sim ou não). Quantidade e etapas
// precisam da tela de hábitos.
const isOneTapHabit = (habit) => habit.goalType !== 'quantitativo' && ONE_TAP_TYPES.includes(habit.type);

function taskItem(t) {
  return { kind: 'task', id: String(t._id), title: t.title, note: TASK_NOTE[t.kind] || '', done: Boolean(t.completed), checkable: true };
}

// O hábito feito pela pessoa no dia (no do casal, a parte dela).
async function habitDone(habit, personId, day, users) {
  const { resolveTargetUsersAndCompletion } = require('./habitStreakService');
  const targets = await resolveTargetUsersAndCompletion(habit, day, users);
  const mine = targets.find((t) => String(t.user._id) === String(personId));
  return mine ? Boolean(mine.done) : null;
}

function habitItem(habit, done, { day, today }) {
  return {
    kind: 'habit',
    id: String(habit._id),
    title: habit.name,
    note: habit.currentStreak ? `sequência de ${habit.currentStreak}` : '',
    done,
    // Só o dia de hoje marca por aqui.
    checkable: isOneTapHabit(habit) && day === today,
  };
}

// Relê o estado dos itens (alguém marcou pela tela, pelo aviso ou pelo grupo
// depois da resposta). Item apagado sai da lista.
async function refreshChecklist(team, checklist, { today = todayKeyInTimezone() } = {}) {
  if (!checklist || !Array.isArray(checklist.items) || !checklist.items.length) return checklist;
  const ids = checklist.items.map((i) => i.id);
  if (checklist.list === 'tasks') {
    const found = new Map((await TaskItem.find({ _id: { $in: ids }, team })).map((t) => [String(t._id), t]));
    const items = checklist.items.filter((i) => found.has(i.id)).map((i) => ({ ...i, done: Boolean(found.get(i.id).completed) }));
    return { ...checklist, items };
  }
  if (checklist.list === 'habits') {
    const habits = new Map((await Habit.find({ _id: { $in: ids }, team, active: true })).map((h) => [String(h._id), h]));
    const users = await User.find({ team }).select('name');
    const items = [];
    for (const item of checklist.items) {
      const habit = habits.get(item.id);
      if (!habit) continue;
      const done = await habitDone(habit, checklist.personId, checklist.day, users);
      items.push({ ...item, done: done === null ? item.done : done, checkable: item.checkable && checklist.day === today });
    }
    return { ...checklist, items };
  }
  return checklist;
}

// Marca (done: true) ou desmarca (false) um item. Devolve { done, changed }.
async function markItem(actor, { kind, id, done, now = new Date() }) {
  const wanted = done !== false;
  if (kind === 'task') {
    const { completeTask } = require('./actions/completeTask');
    const out = await completeTask(actor, { taskId: id, completed: wanted });
    return { done: wanted, changed: out.changed };
  }
  if (kind === 'habit') {
    const habit = await Habit.findById(id);
    if (!habit || !habit.active || String(habit.team) !== actor.team) throw actionError(404, 'Hábito não encontrado');
    if (!isOneTapHabit(habit)) throw actionError(400, 'Esse hábito se marca na tela de Hábitos');
    const { dayKeyFromDate } = require('../utils/dayKey');
    const day = dayKeyFromDate(now);
    if (!wanted) {
      const { uncheckHabitDay } = require('./actions/uncheckHabit');
      const out = await uncheckHabitDay(actor, { habit: habit._id, day });
      return { done: false, changed: out.changed };
    }
    const { checkinHabit } = require('./actions/checkinHabit');
    try {
      await checkinHabit(actor, { habit: String(habit._id), day }, { now });
      return { done: true, changed: true };
    } catch (err) {
      if (err.status === 409) return { done: true, changed: false };
      throw err;
    }
  }
  throw actionError(400, 'Tipo de item inválido');
}

// A folha aberta pelo aviso ("Ver todas"). `lista`: 'tarefas' (as diárias de
// hoje da pessoa, de um período ou todas) ou 'habitos' (os de hoje).
async function noticeChecklist({ user, lista, periodo = null, now = new Date() }) {
  const { dayKeyFromDate } = require('../utils/dayKey');
  const today = dayKeyFromDate(now);
  if (lista === 'habitos') {
    const { habitsForUserOnDay } = require('./notify/habitDay');
    const states = await habitsForUserOnDay(user, today);
    return {
      list: 'habits',
      title: 'Hábitos de hoje',
      day: today,
      personId: String(user._id),
      items: states.map((s) => habitItem(s.habit, Boolean(s.done), { day: today, today })),
    };
  }
  if (lista !== 'tarefas') throw actionError(400, 'Lista inválida');
  const { ensureTaskItemsReset } = require('./taskItemResetService');
  await ensureTaskItemsReset().catch((err) => console.error('[lista] virada das tarefas falhou:', err.message));
  const { notPausedOn } = require('../utils/pause');
  const filter = { team: user.team, belongsTo: user._id, kind: 'diaria', routine: null, ...notPausedOn(today) };
  if (PERIOD_LABEL[periodo]) filter.period = periodo;
  const tasks = await TaskItem.find(filter).sort({ order: 1, createdAt: 1 });
  return {
    list: 'tasks',
    title: PERIOD_LABEL[periodo] ? `${PERIOD_LABEL[periodo]}: tarefas` : 'Tarefas de hoje',
    day: today,
    personId: String(user._id),
    items: tasks.map((t) => ({ ...taskItem(t), note: '' })),
  };
}

module.exports = { isOneTapHabit, taskItem, habitItem, refreshChecklist, markItem, noticeChecklist, PERIOD_LABEL };
