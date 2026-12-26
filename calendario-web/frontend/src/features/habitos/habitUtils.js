export const HABIT_TYPE_LABELS = {
  casal: 'Sincronizado',
  individual: 'Individual',
  espelhado: 'Espelhado',
  colaborativo: 'Colaborativo',
};

export const HABIT_TYPE_DESCRIPTIONS = {
  casal: 'Cada um faz o hábito no seu próprio ritmo, todo dia — os dois são acompanhados lado a lado.',
  individual: 'Só uma pessoa faz esse hábito; o check-in é sempre dela.',
  espelhado: 'Como o Sincronizado: cada um faz e marca o próprio check-in todo dia.',
  colaborativo: 'Uma lista de subtarefas que vocês dividem e completam juntos.',
};

export function toDayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dayKey, delta) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + delta);
  return toDayKey(date);
}

function checkinUserId(checkin) {
  return checkin.user?._id ?? checkin.user;
}

export function groupCheckinsByHabit(checkins) {
  const map = new Map();
  checkins.forEach((checkin) => {
    const habitId = checkin.habit?._id ?? checkin.habit;
    if (!map.has(habitId)) map.set(habitId, []);
    map.get(habitId).push(checkin);
  });
  return map;
}

export function groupCheckinsByDay(checkins) {
  const map = new Map();
  checkins.forEach((checkin) => {
    if (!map.has(checkin.day)) map.set(checkin.day, []);
    map.get(checkin.day).push(checkin);
  });
  return map;
}

// Espelho, no cliente, da regra de completude de dia do backend
// (habitStreakService.isPeriodComplete) — usada só pra UI otimista ("hoje já
// está completo até agora"), nunca pra persistir/calcular a streak em si
// (isso é responsabilidade do backend, ver displayStreak).
export function isDayComplete(habit, dayKey, checkinsByDay, users) {
  if (habit.freezeDays?.some((f) => f.day === dayKey)) return true;

  const dayCheckins = checkinsByDay.get(dayKey) || [];

  if (habit.type === 'colaborativo') {
    const activeSubtaskIds = (habit.subtasks || []).filter((s) => s.active).map((s) => String(s._id));
    if (activeSubtaskIds.length === 0) return false;
    return activeSubtaskIds.every((id) => dayCheckins.some((c) => String(c.subtask?._id ?? c.subtask) === id));
  }

  const ownerId = habit.owner?._id ?? habit.owner;
  const targetUserIds = habit.type === 'individual' ? [ownerId] : users.map((u) => u._id);

  return targetUserIds.every((userId) => {
    const userCheckins = dayCheckins.filter((c) => checkinUserId(c) === userId);
    if (habit.goalType === 'quantitativo') {
      const sum = userCheckins.reduce((acc, c) => acc + (c.value || 0), 0);
      return sum >= (habit.targetValue || 0);
    }
    return userCheckins.length > 0;
  });
}

// Pausa temporária (acoes-completas, "sem academia essa semana"): trechos
// { from, to } em AAAA-MM-DD, os dois inclusive. Num dia pausado o hábito não
// conta (mesma conta de backend/src/utils/pause.js).
export function isPausedOn(habit, dayKey) {
  return (habit?.pauses || []).some((p) => p.from <= dayKey && dayKey <= p.to);
}

// "pausado até 20/12" quando o hábito está pausado no dia; senão null.
export function pausedLabel(habit, dayKey) {
  const ends = (habit?.pauses || []).filter((p) => p.from <= dayKey && dayKey <= p.to).map((p) => p.to);
  if (!ends.length) return null;
  const last = ends.sort().pop();
  return `pausado até ${last.slice(8, 10)}/${last.slice(5, 7)}`;
}

// 'complete' | 'partial' (alguém fez, mas não todos) | 'frozen' | 'paused' |
// 'missed' | 'none' (antes da criação do hábito, ou dia futuro/hoje-sem-checkin-ainda)
export function computeDayStatus(habit, dayKey, habitCheckins, users, today = new Date()) {
  const checkinsByDay = groupCheckinsByDay(habitCheckins);
  const todayKey = toDayKey(today);
  const createdKey = toDayKey(new Date(habit.createdAt));

  if (dayKey < createdKey || dayKey > todayKey) return 'none';
  if (habit.freezeDays?.some((f) => f.day === dayKey)) return 'frozen';
  if (isPausedOn(habit, dayKey) && !isDayComplete(habit, dayKey, checkinsByDay, users)) return 'paused';
  if (isDayComplete(habit, dayKey, checkinsByDay, users)) return 'complete';

  const dayCheckins = checkinsByDay.get(dayKey) || [];
  const hasPartial = ['casal', 'espelhado', 'colaborativo'].includes(habit.type) && dayCheckins.length > 0;

  if (dayKey === todayKey) return hasPartial ? 'partial' : 'none';
  return hasPartial ? 'partial' : 'missed';
}

// A streak em si é calculada e persistida pelo backend (habitStreakService,
// via cron noturno) — currentStreak/bestStreak vêm prontos da API. Isso só
// soma +1 de forma otimista quando hoje já está completo, mas só depois que o
// cron já processou "ontem" (evita contar hoje duas vezes antes do rollover).
export function displayStreak(habit, checkins, users, today = new Date()) {
  // Hábito de rotina: o servidor refaz a sequência a cada marcação (por
  // semana); a tela mostra como veio (habito-tarefa).
  if (habit.routine) return habit.currentStreak || 0;
  const todayKey = toDayKey(today);
  const yesterdayKey = addDays(todayKey, -1);
  const checkinsByDay = groupCheckinsByDay(checkins);

  // Hoje ainda não foi avaliado pelo cron noturno quando a última avaliação foi
  // ontem — ou quando nunca houve avaliação (hábito criado hoje). Sem o segundo
  // caso, o check-in do primeiro dia deixava a sequência parada em 0.
  const todayPending = !habit.lastEvaluatedDay || habit.lastEvaluatedDay === yesterdayKey;
  const todayCounted = todayPending && isDayComplete(habit, todayKey, checkinsByDay, users);
  return (habit.currentStreak || 0) + (todayCounted ? 1 : 0);
}

// Progresso da semana corrente para hábitos de frequência 'vezes_por_semana'
// (ex: "2/3 esta semana"). Retorna null pros demais tipos de frequência.
export function computeWeekProgress(habit, checkins, users, today = new Date()) {
  if (habit.frequency?.kind !== 'vezes_por_semana') return null;

  const todayKey = toDayKey(today);
  const weekStart = addDays(todayKey, -today.getDay()); // domingo local
  const checkinsByDay = groupCheckinsByDay(checkins);

  let done = 0;
  let cursor = weekStart;
  while (cursor <= todayKey) {
    if (isDayComplete(habit, cursor, checkinsByDay, users)) done += 1;
    cursor = addDays(cursor, 1);
  }

  return { done, target: habit.frequency.timesPerWeek };
}

// Associa cada parceiro a uma cor da identidade visual (coral/roxo) de forma
// determinística pela ordem em que os usuários vêm da API — o app já assume
// só 2 contas fixas, então não precisa de um campo de preferência dedicado.
export function getPartnerColor(userId, users) {
  const index = users.findIndex((u) => u._id === userId);
  return index === 0 ? 'var(--habit-coral)' : 'var(--habit-purple)';
}

export function buildHistoryDays(count = 35, today = new Date()) {
  const todayKey = toDayKey(today);
  const days = [];
  for (let i = count - 1; i >= 0; i--) {
    days.push(addDays(todayKey, -i));
  }
  return days;
}

// A semana da rotina (segunda a domingo, a mesma do servidor): os dias
// marcados na rotina, os feitos pelo dono (qualquer dia vale) e os que ainda
// dá para marcar (até hoje, sem marcação). `expected` é o número de dias da
// rotina; a semana fica completa com essa quantidade de marcações.
export function routineWeekDays(routine, checkins, today = new Date()) {
  const todayKey = toDayKey(today);
  const weekStart = addDays(todayKey, -((today.getDay() + 6) % 7));
  const ownerId = String(routine.owner?._id ?? routine.owner);
  const doneDays = new Set(checkins.filter((c) => String(checkinUserId(c)) === ownerId).map((c) => c.day));
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(weekStart, i);
    const dow = (i + 1) % 7;
    const done = doneDays.has(day);
    return { day, dow, planned: routine.daysOfWeek.includes(dow), done, isToday: day === todayKey, markable: !done && day <= todayKey };
  });
  const done = days.filter((d) => d.done).length;
  const expected = routine.daysOfWeek.length;
  return {
    weekStart,
    days,
    done,
    expected,
    complete: done >= expected,
    skipped: (routine.skippedWeeks || []).includes(weekStart),
  };
}

// Barra de quantidade do cartão ("3/8 copos"): a soma do dia de quem vê
// (no individual, de quem é o hábito). Hábito de sim/não: nulo.
export function todayQuantity(habit, checkins, viewerId, todayKey) {
  if (habit.goalType !== 'quantitativo') return null;
  const ownerId = habit.type === 'individual' ? (habit.owner?._id ?? habit.owner) : viewerId;
  const value = checkins
    .filter((c) => c.day === todayKey && String(c.user?._id ?? c.user) === String(ownerId))
    .reduce((acc, c) => acc + (Number(c.value) || 0), 0);
  return { value, target: habit.targetValue, unit: habit.unit || '' };
}
