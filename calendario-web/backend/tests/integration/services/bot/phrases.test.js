// UC16 (cerebro-do-robo) e UC18 (acoes-restantes): as frases de evals/phrases.js passam pelo motor inteiro (banco de
// mentira com o cenário fixo; IA de mentira que devolve o resultado esperado
// de cada frase) e produzem no banco exatamente o que a tabela diz. Nenhuma
// chamada de IA de verdade.
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const TaskItem = require('../../../../src/models/TaskItem');
const Event = require('../../../../src/models/Event');
const Routine = require('../../../../src/models/Routine');
const Vehicle = require('../../../../src/models/Vehicle');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const EmotionEntry = require('../../../../src/models/EmotionEntry');
const VehicleMaintenance = require('../../../../src/models/VehicleMaintenance');
const Settings = require('../../../../src/models/Settings');
const posterSearch = require('../../../../src/services/posterSearch');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, aiSpy } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { ACTION_TYPES } = require('../../../../src/services/bot/actionTypes');
const { eventDayKey } = require('../../../../src/utils/recurrence');
const scenario = require('../../../../evals/scenario');
const phrases = require('../../../../evals/phrases');

const NOW = new Date('2026-12-17T13:00:00Z'); // quinta, 10:00 em São Paulo
const isE2 = (type) => ACTION_TYPES[type] && ACTION_TYPES[type].delivery === 2;

let users; // 'victor' | 'maria' -> User
let byScenarioId; // H1/T1/C1/P1 do cenário -> documento do banco

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await BotPending.init();
});

beforeEach(async () => {
  // Só o Date é falso: as ações conferem "hoje" pelo relógio (check-in só hoje
  // ou ontem). Os timers do driver do banco continuam de verdade.
  jest.useFakeTimers({
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'nextTick', 'queueMicrotask'],
    now: NOW,
  });
  jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([]);
  users = {};
  byScenarioId = {};
  for (const p of scenario.couple) {
    users[p.id] = await User.create({ name: p.name, password: 'x', team: 'principal', aliases: p.aliases || [] });
  }
  for (const h of scenario.habits) {
    byScenarioId[h.id] = await Habit.create({
      name: h.name,
      type: h.owner ? 'individual' : 'casal',
      owner: h.owner ? users[h.owner]._id : null,
      goalType: h.mode === 'quantity' ? 'quantitativo' : 'binario',
      targetValue: h.mode === 'quantity' ? 8 : null,
      createdBy: users.victor._id,
      team: 'principal',
    });
  }
  for (const t of scenario.tasks) {
    byScenarioId[t.id] = await TaskItem.create({
      title: t.title,
      kind: t.kind,
      period: t.period,
      belongsTo: users[t.owner || 'victor']._id,
      createdBy: users.victor._id,
      team: 'principal',
    });
  }
  for (const e of scenario.events) {
    byScenarioId[e.id] = await Event.create({ title: e.title, date: e.date, time: e.time, creator: users.victor._id, team: 'principal' });
  }
  for (const v of scenario.vehicles) {
    const vehicle = await Vehicle.create({ name: v.name, currentOdometer: v.odometer || 0, creator: users.victor._id, team: 'principal' });
    byScenarioId[v.id] = vehicle;
    for (const p of v.payments) {
      byScenarioId[p.id] = await VehiclePayment.create({
        vehicle: vehicle._id,
        description: p.label,
        amount: p.amount,
        dueDate: new Date(`${p.dueDate}T00:00:00Z`),
        creator: users.victor._id,
        team: 'principal',
      });
    }
  }
  // acoes-completas: W1 e G1 são os mais novos, então nascem por último.
  for (const w of [...scenario.watchlist].reverse()) {
    byScenarioId[w.id] = await WatchlistItem.create({ title: w.title, type: w.mediaType, creator: users.victor._id, team: 'principal' });
  }
  for (const g of [...scenario.expenses].reverse()) {
    byScenarioId[g.id] = await FinanceEntry.create({
      type: 'despesa',
      description: g.label,
      amount: 50,
      paidAmount: 50,
      date: new Date(`${g.date}T00:00:00Z`),
      paidBy: users[g.paidBy]._id,
      creator: users.victor._id,
      team: 'principal',
    });
  }
});

afterEach(async () => {
  jest.useRealTimers();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// O ID curto que o contexto montado do banco deu ao item do cenário.
function contextIdFor(context, scenarioId) {
  if (scenarioId === undefined) return undefined;
  if (/^Q/.test(scenarioId)) return context.pending && context.pending.id;
  const doc = byScenarioId[scenarioId];
  const lists = [context.habits, context.tasks, context.events, ...context.vehicles.map((v) => v.payments), context.vehicles, context.watchlist, context.expenses];
  const pick = (h) => {
    if (scenarioId.startsWith('H')) {
      const want = scenario.habits.find((x) => x.id === scenarioId);
      return h.name === want.name && h.owner === want.owner;
    }
    if (scenarioId.startsWith('T')) return h.title === doc.title && h.period === doc.period;
    if (scenarioId.startsWith('C')) return h.title === doc.title;
    if (scenarioId.startsWith('V')) return h.name === doc.name && Array.isArray(h.payments);
    if (scenarioId.startsWith('W')) return h.title === doc.title && h.mediaType !== undefined;
    return h.label === doc.description;
  };
  for (const list of lists) {
    const found = list.find((item) => pick(item));
    if (found) return found.id;
  }
  throw new Error(`item ${scenarioId} não está no contexto`);
}

function toAiAction(expected, confidence, context) {
  const out = { confidence };
  for (const [k, v] of Object.entries(expected)) {
    if (k === 'titleWord') continue;
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && v.anyOf ? v.anyOf[0] : v;
  }
  if (out.itemId) out.itemId = contextIdFor(context, out.itemId);
  delete out.optional;
  return out;
}

function fakeAiFor(phrase) {
  aiReturns(({ context }) => {
    const e = phrase.expect;
    if (e.decision === 'ask') {
      const guess = (e.guess || []).map((a) => toAiAction(a, 'medium', context));
      return { decision: 'ask', actions: guess, question: 'Pergunta da IA?', missing: guess.length ? [] : ['dia'] };
    }
    return { decision: e.decision, actions: (e.actions || []).map((a) => toAiAction(a, 'high', context)) };
  });
}

async function seedPending(phrase) {
  if (!phrase.pending) return;
  const p = phrase.pending;
  const msg = await BotMessage.create({ team: 'principal', author: users[p.from]._id, text: 'antes', clientId: `antes-${phrase.n}` });
  const { type, ...fields } = p.draft;
  await BotPending.create({
    team: 'principal',
    user: users[p.from]._id,
    message: msg._id,
    draft: p.draft,
    missing: ['recurrence'],
    question: p.question,
    guess: { type, ...fields, recurrence: 'yearly', ids: { onlyForUserId: null } },
    expiresAt: new Date(NOW.getTime() + 30 * 60 * 1000),
  });
}

function expectedOutcome(e) {
  if (e.decision === 'ask') return 'asked';
  if (e.decision === 'ignore') return 'not_understood';
  if (e.decision === 'refuse') return 'refused';
  const actions = e.actions || [];
  if (actions.some((a) => !isE2(a.type) && a.type !== 'query')) return 'done';
  // Consulta (consultas-do-robo): responde sem mudar nada.
  return actions.some((a) => a.type === 'query') ? 'answered' : 'refused';
}

const plain = (v) => (v && typeof v === 'object' && v.anyOf ? v.anyOf[0] : v);

async function expectDone(a, phrase) {
  if (a.type === 'createEvent' || a.type === 'answerPending') {
    const title = a.type === 'answerPending' ? phrase.pending.draft.title : a.title;
    const event = await Event.findOne({ title });
    expect(event).not.toBeNull();
    expect(eventDayKey(event.date)).toBe(a.date || phrase.pending.draft.date);
    if (a.time !== undefined) expect(event.time).toBe(a.time);
    if (a.recurrence) expect(event.recurrenceRule.frequency).toBe(a.recurrence);
    if (a.daysOfWeek) expect(event.recurrenceRule.daysOfWeek).toEqual(a.daysOfWeek);
    if (a.category) expect(event.category).toBe(a.category);
    expect(event.onlyFor ? String(event.onlyFor) : null).toBe(a.onlyFor ? String(users[a.onlyFor]._id) : null);
  } else if (a.type === 'createTask') {
    const task = await TaskItem.findOne({ title: a.title });
    expect(task).toMatchObject({ kind: a.taskKind });
    expect(String(task.belongsTo)).toBe(String(users[a.owner]._id));
    if (a.period) expect(task.period).toBe(a.period);
  } else if (a.type === 'completeTask') {
    expect((await TaskItem.findById(byScenarioId[a.itemId]._id)).completed).toBe(true);
  } else if (a.type === 'checkinHabit') {
    const habit = byScenarioId[plain(a.itemId)];
    const checkin = await HabitCheckin.findOne({ habit: habit._id, user: users[a.person]._id, day: a.day });
    expect(checkin).not.toBeNull();
    if (a.quantity) expect(checkin.value).toBe(a.quantity);
  } else if (a.type === 'payVehiclePayment') {
    expect((await VehiclePayment.findById(byScenarioId[a.itemId]._id)).status).toBe('pago');
  } else if (a.type === 'saveWatchlistItem') {
    expect(await WatchlistItem.findOne({ title: a.title, type: a.mediaType })).not.toBeNull();
  } else if (a.type === 'createFinanceEntry') {
    const entry = await FinanceEntry.findOne({ amount: a.amount, ...(a.entryType ? { type: a.entryType } : { description: a.description }) });
    expect(entry).not.toBeNull();
    expect(entry.paidAmount).toBe(a.paidAmount ?? a.amount);
    if (a.date) expect(entry.date.toISOString().slice(0, 10)).toBe(a.date);
  } else if (a.type === 'updateEvent') {
    const event = await Event.findById(byScenarioId[a.itemId]._id);
    if (a.time !== undefined) expect(event.time).toBe(a.time);
    if (a.date) expect(eventDayKey(event.date)).toBe(a.date);
  } else if (a.type === 'deleteEvent') {
    expect(await Event.findById(byScenarioId[a.itemId]._id)).toBeNull();
  } else if (a.type === 'createHabit') {
    expect(await Habit.findOne({ name: a.title, routine: null })).not.toBeNull();
  } else if (a.type === 'createRoutine') {
    // Rotina (habito-tarefa): "casal" cria uma para cada.
    const owners = a.owner === 'casal' ? ['victor', 'maria'] : [a.owner];
    for (const owner of owners) {
      const routine = await Routine.findOne({ name: a.title, owner: users[owner]._id });
      expect(routine).toMatchObject({ time: a.time, daysOfWeek: a.daysOfWeek });
    }
  } else if (a.type === 'createEmotionEntry') {
    const entry = await EmotionEntry.findOne({ user: users[a.person]._id, emotion: a.emotion });
    expect(entry).toMatchObject({ day: a.day, period: a.period });
  } else if (a.type === 'createRecurringBill') {
    const entries = await FinanceEntry.find({ description: a.description }).sort({ date: 1 });
    expect(entries).toHaveLength(a.months);
    expect(entries.every((e) => e.amount === a.amount && e.paidAmount === 0)).toBe(true);
    expect(entries[0].date.toISOString().slice(0, 10)).toBe(plain(a.date));
  } else if (a.type === 'deleteTask') {
    expect(await TaskItem.findById(byScenarioId[a.itemId]._id)).toBeNull();
  } else if (a.type === 'updateTask') {
    const task = await TaskItem.findById(byScenarioId[a.itemId]._id);
    if (a.period) expect(task.period).toBe(a.period);
  } else if (a.type === 'pauseItem') {
    const id = byScenarioId[plain(a.itemId)]._id;
    const doc = (await Habit.findById(id)) || (await TaskItem.findById(id));
    expect(doc.pauses).toEqual([expect.objectContaining({ from: '2026-12-17', to: a.until })]);
  } else if (a.type === 'archiveHabit') {
    expect((await Habit.findById(byScenarioId[a.itemId]._id)).active).toBe(false);
  } else if (a.type === 'deleteHabit') {
    expect(await Habit.findById(byScenarioId[a.itemId]._id)).toBeNull();
  } else if (a.type === 'updateHabit') {
    if (a.quantity) expect((await Habit.findById(byScenarioId[a.itemId]._id)).targetValue).toBe(a.quantity);
  } else if (a.type === 'updateFinanceEntry') {
    expect((await FinanceEntry.findById(byScenarioId[a.itemId]._id)).amount).toBe(a.amount);
  } else if (a.type === 'markWatched') {
    expect((await WatchlistItem.findById(byScenarioId[a.itemId]._id)).status).toBe('visto_ouvido');
  } else if (a.type === 'updateOdometer') {
    expect((await Vehicle.findById(byScenarioId[a.itemId]._id)).currentOdometer).toBe(a.odometer);
  } else if (a.type === 'registerMaintenance') {
    expect(await VehicleMaintenance.findOne({ vehicle: byScenarioId[a.itemId]._id, cost: a.amount, completedOdometer: a.odometer })).not.toBeNull();
  } else if (a.type === 'updateNoticeSettings') {
    const settings = await Settings.findOne({ user: users[phrase.from]._id });
    expect(settings.notify.savedAt).toEqual(expect.any(Date));
    if (a.noticeLevel) expect(settings.notify.level).toBe(a.noticeLevel);
  } else if (a.type === 'updateAppearance') {
    expect((await Settings.findOne({ user: users[phrase.from]._id })).theme).toBe(a.themeMode === 'escuro' ? 'dark' : 'light');
  }
}

const cases = phrases.map((p) => [p.n, p.text, p]);

test.each(cases)('frase %i: %s', async (_n, _text, phrase) => {
  await seedPending(phrase);
  fakeAiFor(phrase);
  const pendingsBefore = await BotPending.countDocuments();
  const eventsBefore = await Event.countDocuments();
  const tasksBefore = await TaskItem.countDocuments();

  const out = await receive({
    team: 'principal',
    authorId: users[phrase.from]._id,
    text: phrase.text,
    clientId: `frase-${phrase.n}`,
    now: NOW,
  });

  const e = phrase.expect;
  expect(out.outcome).toBe(expectedOutcome(e));

  if (e.decision === 'do') {
    const e1 = (e.actions || []).filter((a) => !isE2(a.type) && a.type !== 'query');
    if (e.actions.some((a) => a.type === 'query')) expect(out.reply).toEqual(expect.any(String));
    for (const a of e1) await expectDone(a, phrase);
    // Rotina "dos dois" grava uma de cada; cada rotina traz compromisso e tarefa.
    const routines = e1.filter((a) => a.type === 'createRoutine').reduce((sum, a) => sum + (a.owner === 'casal' ? 2 : 1), 0);
    const plainActions = e1.filter((a) => a.type !== 'createRoutine').length;
    expect(await BotAction.countDocuments()).toBe(plainActions + routines);
    const newEvents = e1.filter((a) => a.type === 'createEvent' || a.type === 'answerPending').length + routines;
    const deleted = e1.filter((a) => a.type === 'deleteEvent').length;
    expect(await Event.countDocuments()).toBe(eventsBefore + newEvents - deleted);
    const tasksGone = e1.filter((a) => a.type === 'deleteTask').length;
    expect(await TaskItem.countDocuments()).toBe(tasksBefore + e1.filter((a) => a.type === 'createTask').length + routines - tasksGone);
    if (e.actions.some((a) => isE2(a.type))) expect(out.reply).toMatch(/Ainda não faço isso por aqui/);
  } else if (e.decision === 'ask') {
    expect(await BotAction.countDocuments()).toBe(0);
    const pending = await BotPending.findOne({ user: users[phrase.from]._id });
    expect(pending).not.toBeNull();
    const [guess] = e.guess || [];
    if (guess) {
      expect(pending.guess).toMatchObject({ type: guess.type, date: guess.date });
      if (guess.recurrence) expect(pending.guess.recurrence).toBe(guess.recurrence);
    } else {
      expect(pending.guess).toBeNull();
    }
    expect(await Event.countDocuments()).toBe(eventsBefore);
  } else {
    expect(await BotAction.countDocuments()).toBe(0);
    expect(await BotPending.countDocuments()).toBe(pendingsBefore);
    expect(await Event.countDocuments()).toBe(eventsBefore);
    expect(await HabitCheckin.countDocuments()).toBe(0);
  }

  // "sim"/"não" curtos nunca gastam IA.
  if (['sim', 'não'].includes(phrase.text)) expect(aiSpy()).not.toHaveBeenCalled();
  else expect(aiSpy()).toHaveBeenCalledTimes(1);
});
