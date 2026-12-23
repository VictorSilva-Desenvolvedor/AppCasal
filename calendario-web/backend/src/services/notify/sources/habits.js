// Família B, o que falta além de "na hora" e "sequência em risco"
// (catalogo-completo). Vai só para a pessoa do hábito.
//
// - B.marco: o check-in que completa o dia leva a sequência a 3, 7, 14, 21,
//   30, 60, 100, 200 ou 365 ("sequência confirmada até ontem mais hoje")
// - B.recorde: a sequência passa o recorde, se o recorde era 7 ou mais
// - B.desafio: metade, faltam 7, faltam 3, falta 1 e concluído. Em dia parado,
//   "N de M" uma vez por dia (planner.js)
// - B.recuperacao: manhã seguinte à quebra de uma sequência de 3 ou mais, e a
//   cada dia cumprido da recuperação
// - B.parcial: 12h e 17h, meta em quantidade ainda não batida; em dia parado
//   também 10h, 15h e 19h. Só sai se o número mudou
// - B.parcial-semana: quarta e sexta, 12h, hábito "vezes por semana"
const Habit = require('../../../models/Habit');
const HabitCheckin = require('../../../models/HabitCheckin');
const { PRIORITY, BUTTONS, defineType } = require('../catalog');
const { habitStateFor, habitsForUserOnDay, isWeekly } = require('../habitDay');
const { addDaysToKey, dayOfWeekFromKey, zonedDateTime } = require('../../../utils/dayKey');
const { TIMES, PARTNER_DELAY_MS } = require('../timetable');
const { plural } = require('../wording');

const HOUR = 60 * 60 * 1000;
const MILESTONES = [3, 7, 14, 21, 30, 60, 100, 200, 365];
const RECORD_FROM = 7;
const LINK = (habit) => `/app/habitos?item=${habit._id}`;

const MILESTONE_LINE = { 7: 'Uma semana inteira.', 14: 'Duas semanas seguidas.', 21: 'Três semanas seguidas.', 30: 'Um mês inteiro.', 100: 'Cem dias.', 365: 'Um ano inteiro.' };

// O que o dia de hoje faz com a sequência: a confirmada até ontem mais hoje.
const streakWithToday = (habit) => (habit.currentStreak || 0) + 1;

// Hora de um aviso de reação ao check-in: 2 minutos depois do último check-in
// do dia da pessoa (nunca antes das 7h).
async function afterLastCheckin(habit, user, dayKey) {
  const last = await HabitCheckin.findOne({ habit: habit._id, user: user._id || user, day: dayKey }).sort({ createdAt: -1 });
  const base = last ? last.createdAt.getTime() + PARTNER_DELAY_MS : Date.now();
  return new Date(Math.max(base, zonedDateTime(dayKey, '07:00').getTime()));
}

// Reler: o hábito ainda está completo hoje para a pessoa?
async function loadDoneToday(job) {
  const habit = await Habit.findById(job.itemId);
  if (!habit) return null;
  const state = await habitStateFor(habit, job.user, job.day);
  return { habit, done: Boolean(state?.done) };
}

function reactionType({ code, pick, text }) {
  defineType({
    code,
    family: 'B',
    soundGroup: 'sistema',
    priority: PRIORITY.routine,
    validityMs: 4 * HOUR,
    load: loadDoneToday,
    isDone: (data) => !data.done,
    build: (job, { habit }) => ({ ...text(habit, job.basis), link: LINK(habit), facts: { habit: habit.name, ...job.basis } }),
    planDay: async ({ user, dayKey }) => {
      const entries = [];
      for (const state of await habitsForUserOnDay(user, dayKey)) {
        if (!state.done || isWeekly(state.habit)) continue;
        const basis = pick(state.habit);
        if (!basis) continue;
        entries.push({
          key: [code, user._id, state.habit._id, dayKey].join(':'),
          itemType: 'Habit',
          itemId: state.habit._id,
          basis,
          sendAt: await afterLastCheckin(state.habit, user, dayKey),
          tag: `B.marco:${state.habit._id}`,
          link: LINK(state.habit),
        });
      }
      return entries;
    },
  });
}

reactionType({
  code: 'B.marco',
  pick: (habit) => (MILESTONES.includes(streakWithToday(habit)) ? { streak: streakWithToday(habit) } : null),
  text: (habit, { streak }) => ({
    title: `${habit.name}: ${streak} dias seguidos`,
    body: MILESTONE_LINE[streak] ? `Com o de hoje, ${MILESTONE_LINE[streak].charAt(0).toLowerCase()}${MILESTONE_LINE[streak].slice(1)}` : 'Contando com o de hoje.',
  }),
});

reactionType({
  code: 'B.recorde',
  // O marco do mesmo dia já fala da sequência: o recorde só sai fora dos marcos.
  pick: (habit) => {
    const streak = streakWithToday(habit);
    const best = habit.bestStreak || 0;
    if (best < RECORD_FROM || streak <= best || MILESTONES.includes(streak)) return null;
    return { streak, previous: best };
  },
  text: (habit, { streak, previous }) => ({ title: `${habit.name}: novo recorde, ${streak} dias`, body: `O anterior era ${previous}.` }),
});

function challengeStep(habit) {
  if (habit.durationType !== 'desafio' || !habit.challengeDays || habit.challengeCompletedAt) return null;
  const total = habit.challengeDays;
  const n = streakWithToday(habit);
  const left = total - n;
  if (left <= 0) return { n: total, total, step: 'done' };
  if (left === 7) return { n, total, step: 'left7' };
  if (left === 3) return { n, total, step: 'left3' };
  if (left === 1) return { n, total, step: 'left1' };
  if (n === Math.ceil(total / 2)) return { n, total, step: 'half' };
  return null;
}
const CHALLENGE_LINE = {
  half: 'Metade do desafio.',
  left7: 'Falta uma semana.',
  left3: 'Faltam 3 dias.',
  left1: 'Amanhã é o último dia.',
  done: 'Desafio concluído.',
  count: 'Os dias contam seguidos.',
};

defineType({
  code: 'B.desafio',
  family: 'B',
  soundGroup: 'sistema',
  priority: PRIORITY.routine,
  validityMs: 4 * HOUR,
  load: async (job) => {
    const habit = await Habit.findById(job.itemId);
    if (!habit || !habit.active) return null;
    if (job.basis.step === 'count') return { habit, done: !habit.challengeCompletedAt };
    return loadDoneToday(job);
  },
  isDone: (data) => !data.done,
  build: (job, { habit }) => ({
    title: `${habit.name}: ${job.basis.n} de ${job.basis.total} dias seguidos`,
    body: CHALLENGE_LINE[job.basis.step],
    link: LINK(habit),
    facts: { habit: habit.name, n: job.basis.n, total: job.basis.total },
  }),
  planDay: async ({ user, dayKey }) => {
    const entries = [];
    for (const state of await habitsForUserOnDay(user, dayKey)) {
      if (!state.done) continue;
      const step = challengeStep(state.habit);
      if (!step) continue;
      entries.push({
        key: ['B.desafio', user._id, state.habit._id, dayKey].join(':'),
        itemType: 'Habit',
        itemId: state.habit._id,
        basis: step,
        sendAt: await afterLastCheckin(state.habit, user, dayKey),
        tag: `B.desafio:${state.habit._id}`,
        link: LINK(state.habit),
      });
    }
    return entries;
  },
  // Dia parado: "N de M" (a sequência confirmada até ontem), uma vez por dia.
  light: 'facts',
  lightPlan: async ({ user, dayKey }) => {
    const habits = await Habit.find({ team: user.team, active: true, durationType: 'desafio', challengeCompletedAt: null });
    const entries = [];
    for (const habit of habits) {
      if (!(await habitStateFor(habit, user, dayKey)) || !habit.currentStreak) continue;
      entries.push({
        key: ['B.desafio', user._id, habit._id, dayKey, 'count'].join(':'),
        itemType: 'Habit',
        itemId: habit._id,
        basis: { n: habit.currentStreak, total: habit.challengeDays, step: 'count' },
        tag: `B.desafio:${habit._id}`,
        link: LINK(habit),
      });
    }
    return entries;
  },
});

defineType({
  code: 'B.recuperacao',
  family: 'B',
  soundGroup: 'sistema',
  priority: PRIORITY.routine,
  validityMs: 6 * HOUR,
  load: async (job) => {
    const habit = await Habit.findById(job.itemId);
    return habit && habit.active ? { habit } : null;
  },
  isDone: ({ habit }, job) => !habit.recoveryChallenge?.active || habit.recoveryChallenge.daysCompleted !== job.basis.daysCompleted,
  build: (job, { habit }) => {
    const r = habit.recoveryChallenge;
    const back = r.restoredAmount + 3;
    const left = 3 - r.daysCompleted;
    if (r.daysCompleted === 0) {
      return {
        title: `${habit.name} parou em ${r.brokenStreakLength} dias`,
        body: `3 dias seguidos e a sequência volta para ${back}.`,
        link: LINK(habit),
        facts: { habit: habit.name, broken: r.brokenStreakLength, done: 0 },
      };
    }
    return {
      title: `${habit.name}: recuperação, ${r.daysCompleted} de 3`,
      body: `Mais ${plural(left, 'dia', 'dias')} e a sequência volta para ${back}.`,
      link: LINK(habit),
      facts: { habit: habit.name, broken: r.brokenStreakLength, done: r.daysCompleted },
    };
  },
  planDay: async ({ user, dayKey }) => {
    const entries = [];
    for (const { habit } of await habitsForUserOnDay(user, dayKey)) {
      const r = habit.recoveryChallenge;
      if (!r?.active || (r.brokenStreakLength || 0) < 3) continue;
      entries.push({
        key: ['B.recuperacao', user._id, habit._id, r.startDay, r.daysCompleted].join(':'),
        itemType: 'Habit',
        itemId: habit._id,
        basis: { daysCompleted: r.daysCompleted },
        sendAt: zonedDateTime(dayKey, TIMES.recovery),
        tag: `B.recuperacao:${habit._id}`,
        link: LINK(habit),
      });
    }
    return entries;
  },
});

// Meta em quantidade: a soma do dia da pessoa.
async function amountToday(habit, user, dayKey) {
  const checkins = await HabitCheckin.find({ habit: habit._id, user: user._id || user, day: dayKey });
  return checkins.reduce((sum, c) => sum + (c.value || 0), 0);
}
const isAmount = (habit) => habit.goalType === 'quantitativo' && habit.targetValue > 0;

const minutesOf = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const nearReminder = (habit, time) =>
  Boolean(habit.reminderTime) && Math.abs(minutesOf(habit.reminderTime) - minutesOf(time)) <= 60;

function partialEntries(times, tag) {
  return async ({ user, dayKey }) => {
    const entries = [];
    for (const state of await habitsForUserOnDay(user, dayKey)) {
      if (!isAmount(state.habit) || state.done) continue;
      for (const time of times) {
        // O lembrete na hora do próprio hábito já cobre esse ponto.
        if (nearReminder(state.habit, time)) continue;
        entries.push({
          key: ['B.parcial', user._id, state.habit._id, dayKey, time].join(':'),
          itemType: 'Habit',
          itemId: state.habit._id,
          sendAt: zonedDateTime(dayKey, time),
          tag: `B.parcial:${state.habit._id}`,
          link: LINK(state.habit),
        });
      }
    }
    return entries;
  };
}

defineType({
  code: 'B.parcial',
  family: 'B',
  soundGroup: 'sistema',
  priority: PRIORITY.routine,
  validityMs: 90 * 60 * 1000,
  planGraceMs: 30 * 60 * 1000,
  flexible: true,
  load: async (job) => {
    const habit = await Habit.findById(job.itemId);
    if (!habit || !habit.active) return null;
    return { habit, amount: await amountToday(habit, job.user, job.day) };
  },
  // Meta batida não cobra. O número igual ao do último parcial: o fato repete
  // e a fila não manda (factKey).
  isDone: ({ habit, amount }) => amount >= habit.targetValue,
  build: (job, { habit, amount }) => {
    const unit = habit.unit ? ` ${habit.unit}` : '';
    return {
      title: `${habit.name}: ${amount} de ${habit.targetValue}${unit}`,
      body: `Faltam ${habit.targetValue - amount} até o fim do dia.`,
      link: LINK(habit),
      facts: { habit: habit.name, amount, target: habit.targetValue },
    };
  },
  // "+1" (23/12/2026): soma um à meta do dia, pela mesma ação da tela. Tocar
  // de novo devolve a mesma resposta (regra da rota), sem somar outra vez.
  buttons: (job, { habit }) => [{ code: `plus1:${habit._id}`, label: habit.unit ? `+1 ${habit.unit}` : '+1' }, BUTTONS.open],
  onAction: {
    plus1: async ({ actor, job, item, now }) => {
      const { checkinHabit } = require('../../actions/checkinHabit');
      const { habit } = item;
      await checkinHabit(actor, { habit: String(habit._id), day: job.day, value: 1 }, { now });
      const amount = await amountToday(habit, job.user, job.day);
      return { message: `${habit.name}: ${amount} de ${habit.targetValue}${habit.unit ? ` ${habit.unit}` : ''}.` };
    },
  },
  planDay: partialEntries(TIMES.partial),
  // Dia parado: mais três pontos (10h, 15h, 19h), cada um só se o número mudou.
  light: 'extra',
  lightPlan: partialEntries(TIMES.partialExtra),
});

const WEDNESDAY = 3;
const FRIDAY = 5;
defineType({
  code: 'B.parcial-semana',
  family: 'B',
  soundGroup: 'sistema',
  priority: PRIORITY.routine,
  validityMs: 4 * HOUR,
  flexible: true,
  load: async (job) => {
    const habit = await Habit.findById(job.itemId);
    if (!habit || !habit.active) return null;
    return { habit, state: await habitStateFor(habit, job.user, job.day) };
  },
  // Meta da semana batida: o hábito some da lista do dia.
  isDone: ({ state }) => !state || !state.week,
  build: (job, { habit, state }) => {
    const { done, goal, daysLeft } = state.week;
    const lastDay = addDaysToKey(job.day, daysLeft - 1);
    return {
      title: `${habit.name}: ${done} de ${goal} nesta semana`,
      body: daysLeft <= 1 ? 'Hoje é o último dia da semana.' : `Restam ${daysLeft} dias, até ${dayOfWeekFromKey(lastDay) === 6 ? 'sábado' : 'domingo'}.`,
      link: LINK(habit),
      facts: { habit: habit.name, done, goal },
    };
  },
  planDay: async ({ user, dayKey }) => {
    if (![WEDNESDAY, FRIDAY].includes(dayOfWeekFromKey(dayKey))) return [];
    return (await habitsForUserOnDay(user, dayKey))
      .filter((s) => s.week)
      .map((s) => ({
        key: ['B.parcial-semana', user._id, s.habit._id, dayKey].join(':'),
        itemType: 'Habit',
        itemId: s.habit._id,
        sendAt: zonedDateTime(dayKey, TIMES.weekPartial),
        tag: `B.parcial-semana:${s.habit._id}`,
        link: LINK(s.habit),
      }));
  },
});

module.exports = { MILESTONES, challengeStep };
