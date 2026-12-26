// Família B: hábitos (avisos-essenciais).
//
// - B.na-hora: no horário do hábito (ou na hora de costume aprendida), só nos
//   dias em que ele vale e só para quem ainda não fez a sua parte.
// - B.sequencia-em-risco: às 21h, um aviso por pessoa juntando o que falta.
const Habit = require('../../../models/Habit');
const HabitCheckin = require('../../../models/HabitCheckin');
const Settings = require('../../../models/Settings');
const User = require('../../../models/User');
const { PRIORITY, BUTTONS, defineType, itemButtons } = require('../catalog');
const { doneHabit } = require('../doneActions');
const { addDaysToKey, dayOfWeekFromKey, zonedDateTime } = require('../../../utils/dayKey');
const { habitStateFor, habitsForUserOnDay, isWeekly } = require('../habitDay');
const { learnUsualSchedule, USUAL } = require('../habitUsualTime');
const { itemLink } = require('../itemLink');
const { plural, joinList, rotate } = require('../wording');
const { TIMES } = require('../timetable');

const HOUR = 60 * 60 * 1000;

// Pelo módulo e na hora do uso: queue -> catalog -> types -> queue seria circular.
const isQuiet = (...args) => require('../queue').isQuiet(...args);

async function checkinsOf(habit, user, dayKey) {
  return HabitCheckin.find({
    habit: habit._id,
    user: user._id,
    day: { $gte: addDaysToKey(dayKey, -USUAL.windowDays), $lt: dayKey },
  }).select('day createdAt');
}

// A hora do aviso: a do hábito, ou a de costume. null = sem B.na-hora hoje.
async function reminderTimeFor(habit, user, dayKey, settings) {
  if (habit.reminderTime) return habit.reminderTime;
  const usual = learnUsualSchedule(await checkinsOf(habit, user, dayKey), dayKey);
  if (!usual.time) return null;
  if (isWeekly(habit) && !usual.weekdays.includes(dayOfWeekFromKey(dayKey))) return null;
  if (isQuiet(zonedDateTime(dayKey, usual.time), settings)) return null;
  return usual.time;
}

// "Feito" com um toque só no hábito simples (marca sim ou não) individual, de
// casal ou espelhado. Quantidade e etapas não fecham com um toque: "Abrir".
const ONE_TAP_TYPES = ['individual', 'casal', 'espelhado'];
const isOneTap = (habit) => habit.goalType !== 'quantitativo' && ONE_TAP_TYPES.includes(habit.type);

// A reserva do texto da IA (texto-por-ia): três variações, uma por dia.
function streakLine(habit, day) {
  if (!habit.currentStreak) return rotate(day, ['Hoje ainda não foi marcado.', 'Ainda falta marcar hoje.', 'Ainda sem marcação hoje.']);
  const n = habit.currentStreak;
  const unit = isWeekly(habit) ? ['semana', 'semanas'] : ['dia', 'dias'];
  const row = isWeekly(habit) ? ['semana seguida', 'semanas seguidas'] : ['dia seguido', 'dias seguidos'];
  return rotate(day, [`Sequência de ${plural(n, ...unit)}.`, `${plural(n, ...row)} até agora.`, `Vem de ${plural(n, ...row)}.`]);
}

const SHARED = ['casal', 'espelhado', 'colaborativo'];

// O que a IA pode usar no lembrete: o hábito, a sequência e, no hábito dos
// dois, o nome do par e se ele já fez hoje. Mudou (o par marcou): a linha
// escrita antes não vale mais.
async function habitFacts(job, habit) {
  const facts = { habit: habit.name, streak: habit.currentStreak || 0, unit: isWeekly(habit) ? 'semanas' : 'dias' };
  if (!SHARED.includes(habit.type)) return facts;
  const partner = await User.findOne({ team: habit.team, _id: { $ne: job.user }, includeInHabits: true }, 'name');
  if (!partner) return facts;
  const done = await HabitCheckin.exists({ habit: habit._id, user: partner._id, day: job.day });
  return { ...facts, partner: partner.name, partnerDone: Boolean(done) };
}

defineType({
  code: 'B.na-hora',
  family: 'B',
  soundGroup: 'atencao',
  priority: PRIORITY.routine,
  validityMs: 2 * HOUR,
  load: async (job) => {
    const habit = await Habit.findById(job.itemId);
    return habit && habit.active ? habit : null;
  },
  // Já fez (por qualquer um dos dois, quando vale para os dois), dia congelado,
  // ou o hábito deixou de valer hoje.
  isDone: async (habit, job) => {
    const state = await habitStateFor(habit, job.user, job.day);
    return !state || state.done;
  },
  basisOf: (habit) => ({ reminderTime: habit.reminderTime || null }),
  build: (job, habit) => ({ title: `Hora de ${habit.name}`, body: streakLine(habit, job.day), link: itemLink('habit', habit._id) }),
  ai: { facts: habitFacts },
  buttons: (job, habit) => [isOneTap(habit) ? BUTTONS.done : BUTTONS.open, BUTTONS.snooze],
  // Adiar vale até o fim do dia (o silêncio da noite a rota confere).
  snoozeUntil: (job) => zonedDateTime(job.day, '23:59'),
  onAction: { done: ({ actor, item, job, now }) => doneHabit(actor, item._id, job.day, now) },
  planDay: async ({ user, dayKey }) => {
    const settings = await Settings.findOne({ user: user._id }).lean();
    const entries = [];
    for (const { habit, done } of await habitsForUserOnDay(user, dayKey)) {
      if (done) continue;
      const time = await reminderTimeFor(habit, user, dayKey, settings);
      if (!time) continue;
      entries.push({
        key: ['B.na-hora', user._id, habit._id, dayKey].join(':'),
        itemType: 'Habit',
        itemId: habit._id,
        basis: { reminderTime: habit.reminderTime || null },
        sendAt: zonedDateTime(dayKey, time),
        tag: `B:${habit._id}:${dayKey}`,
        link: itemLink('habit', habit._id),
      });
    }
    return entries;
  },
});

module.exports = { reminderTimeFor, checkinsOf };

// A lista mudou entre o envio e o toque: não dá para saber qual marcar.
function openApp() {
  const err = new Error('A lista mudou. Abra o app para marcar.');
  err.status = 409;
  err.code = 'OPEN_APP';
  return err;
}

// --- Sequência em risco -----------------------------------------------------

// Os hábitos da pessoa em risco hoje: valem hoje, ela ainda não fez e têm
// sequência de 2 ou mais (o semanal, quando os dias que restam na semana não
// sobram para a meta). O hábito sem horário e sem histórico entra mesmo sem
// sequência: é o único aviso que ele tem além do resumo da manhã.
async function habitsAtRisk(user, dayKey) {
  const atRisk = [];
  for (const { habit, done, week } of await habitsForUserOnDay(user, dayKey)) {
    if (done) continue;
    if (week && week.needed < week.daysLeft) continue;
    if ((habit.currentStreak || 0) >= 2) {
      atRisk.push({ habit, streak: habit.currentStreak });
      continue;
    }
    if (!habit.reminderTime && !learnUsualSchedule(await checkinsOf(habit, user, dayKey), dayKey).time) {
      atRisk.push({ habit, streak: null });
    }
  }
  return atRisk;
}

function riskText(items, day) {
  if (items.length === 1) {
    const [{ habit, streak }] = items;
    if (!streak) {
      return {
        title: `${habit.name}: ainda não foi marcado hoje`,
        body: rotate(day, ['Vale até meia-noite.', 'Ainda dá tempo hoje.', 'Dá para marcar até meia-noite.']),
      };
    }
    const unit = isWeekly(habit) ? ['semana', 'semanas'] : ['dia', 'dias'];
    return {
      title: `${habit.name}: ${plural(streak, ...unit)} em risco`,
      body: rotate(day, ['Ainda não foi marcado hoje. Vale até meia-noite.', 'Ainda dá tempo: vale até meia-noite.', 'Falta marcar hoje, até meia-noite.']),
    };
  }
  const labels = items.map(({ habit, streak }) => (streak ? `${habit.name} (${streak})` : habit.name));
  const allStreaks = items.every((i) => i.streak);
  return {
    title: allStreaks ? `${items.length} sequências em risco` : `${items.length} hábitos por marcar hoje`,
    body: `${joinList(labels, items.length)}.`,
  };
}

defineType({
  code: 'B.sequencia-em-risco',
  family: 'B',
  soundGroup: 'atencao',
  priority: PRIORITY.routine,
  validityMs: 179 * 60 * 1000,
  // Sem item: relê a lista da pessoa na hora de enviar e remonta o texto só
  // com os que ainda faltam.
  load: async (job) => {
    const user = await User.findById(job.user);
    return user ? { items: await habitsAtRisk(user, job.day) } : null;
  },
  isDone: (data) => data.items.length === 0,
  build: (job, data) => ({ ...riskText(data.items, job.day), link: '/app?marcar=habitos' }),
  // Só com um hábito: com vários, a segunda linha é a lista (fica fixa).
  ai: {
    facts: (job, data) => {
      if (data.items.length !== 1) return null;
      const [{ habit, streak }] = data.items;
      return { habit: habit.name, streak: streak || 0, unit: isWeekly(habit) ? 'semanas' : 'dias', until: 'meia-noite' };
    },
  },
  // Um "✓" por hábito de um toque (23/12/2026), com o id no código; "Ver
  // todas" abre a folha dos hábitos de hoje. Às 21h, adiar 1h cai no
  // silêncio: sem "Adiar". Marcado um, o aviso volta só com o que falta.
  buttons: (job, data) =>
    itemButtons(
      data.items.filter((i) => isOneTap(i.habit)).map((i) => ({ id: String(i.habit._id), title: i.habit.name })),
      { total: data.items.length }
    ),
  followUp: true,
  onAction: {
    // `arg`: o hábito do botão. Sem `arg`: o "Feito" dos avisos de antes.
    done: ({ actor, item, job, arg, now }) => {
      if (arg) return doneHabit(actor, arg, job.day, now);
      if (item.items.length !== 1) throw openApp();
      return doneHabit(actor, item.items[0].habit._id, job.day, now);
    },
  },
  planDay: async ({ user, dayKey }) => {
    if ((await habitsAtRisk(user, dayKey)).length === 0) return [];
    return [
      {
        key: ['B.sequencia-em-risco', user._id, dayKey].join(':'),
        sendAt: zonedDateTime(dayKey, TIMES.streakRisk),
        expiresAt: zonedDateTime(dayKey, TIMES.streakRiskUntil),
        tag: `B.sequencia-em-risco:${dayKey}`,
        link: '/app?marcar=habitos',
      },
    ];
  },
});

module.exports.habitsAtRisk = habitsAtRisk;
