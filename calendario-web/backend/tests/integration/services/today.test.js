// UC2 e UC4: o dia de hoje de um casal numa chamada só (faixa "hoje" da tela
// inicial). UC3 (virada do dia) fica em today-reset.test.js, porque a
// conferência de virada guarda em memória o dia em que já rodou.
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const TaskItem = require('../../../src/models/TaskItem');
const Event = require('../../../src/models/Event');
const BotMessage = require('../../../src/models/BotMessage');
const BotAction = require('../../../src/models/BotAction');
const BotPending = require('../../../src/models/BotPending');
const db = require('../../helpers/db');
const { getToday } = require('../../../src/services/today');
const { todayKeyInTimezone } = require('../../../src/utils/dayKey');

let victor;
let maria;
let stranger;

// 23:40 de sexta, 18/12, em São Paulo = 02:40 de sábado em horário universal.
const NOW = new Date('2026-12-19T02:40:00Z');
const DAY = '2026-12-18';

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'x', team: 'teste' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function today(userId = victor._id) {
  return getToday({ team: 'principal', userId, now: NOW });
}

function event(overrides) {
  return Event.create({ title: 'X', date: DAY, creator: victor._id, team: 'principal', ...overrides });
}

function task(overrides) {
  return TaskItem.create({
    title: 'X',
    kind: 'diaria',
    belongsTo: victor._id,
    createdBy: victor._id,
    // A virada das tarefas usa o relógio de verdade: carimbada com o dia real,
    // a tarefa não é zerada no meio do teste.
    lastResetKey: todayKeyInTimezone(),
    team: 'principal',
    ...overrides,
  });
}

describe('UC2 — o dia pelo horário de São Paulo', () => {
  test('o dia é o de São Paulo, não o do horário universal', async () => {
    const out = await today();
    expect(out.day).toBe(DAY);
  });

  test('as pessoas do casal, em ordem de cadastro, sem as de outro casal', async () => {
    const out = await today();
    expect(out.people).toEqual([
      { id: String(victor._id), name: 'Victor' },
      { id: String(maria._id), name: 'Maria' },
    ]);
  });

  test('compromissos de hoje: avulso, repetido e às 23h30, em ordem de hora; os de outro dia e de outro casal ficam de fora', async () => {
    await event({ title: 'Dentista', time: '14:00' });
    await event({ title: 'Ceia', time: '23:30' });
    await event({
      title: 'Psicólogo',
      date: '2026-12-04',
      time: '09:00',
      recurrenceRule: { frequency: 'weekly', interval: 1, daysOfWeek: [5] },
    });
    await event({ title: 'Amanhã', date: '2026-12-19', time: '08:00' });
    await event({ title: 'Ontem', date: '2026-12-17', time: '08:00' });
    await event({ title: 'Do outro', creator: stranger._id, team: 'teste' });

    const out = await today();

    expect(out.events.map((e) => [e.title, e.time])).toEqual([
      ['Psicólogo', '09:00'],
      ['Dentista', '14:00'],
      ['Ceia', '23:30'],
    ]);
  });

  test('compromisso salvo ao meio-dia (como o formulário do calendário grava) entra no dia', async () => {
    await event({ title: 'Almoço', date: '2026-12-18T12:00:00.000Z', time: '13:00' });
    await event({ title: 'Amanhã meio-dia', date: '2026-12-19T12:00:00.000Z' });

    const out = await today();

    expect(out.events.map((e) => e.title)).toEqual(['Almoço']);
  });

  test('compromisso só de uma pessoa diz de quem é; o dos dois vem sem dono', async () => {
    await event({ title: 'Festa da mãe', onlyFor: maria._id });
    await event({ title: 'Mercado' });

    const out = await today();

    const byTitle = Object.fromEntries(out.events.map((e) => [e.title, e]));
    expect(byTitle['Festa da mãe'].onlyFor).toBe(String(maria._id));
    expect(byTitle.Mercado.onlyFor).toBeNull();
    expect(byTitle.Mercado.day).toBe(DAY);
  });

  test('hábitos esperados hoje, com a situação de cada pessoa; os de outro dia, parados e de outro casal ficam de fora', async () => {
    const academia = await Habit.create({ name: 'Academia', type: 'casal', createdBy: victor._id, team: 'principal' });
    await Habit.create({
      name: 'Só terça',
      type: 'casal',
      frequency: { kind: 'dias_semana', daysOfWeek: [2] },
      createdBy: victor._id,
      team: 'principal',
    });
    await Habit.create({ name: 'Parado', type: 'casal', active: false, createdBy: victor._id, team: 'principal' });
    await Habit.create({ name: 'Do outro', type: 'casal', createdBy: stranger._id, team: 'teste' });
    const checkin = await HabitCheckin.create({ habit: academia._id, user: maria._id, day: DAY, team: 'principal' });
    await HabitCheckin.create({ habit: academia._id, user: victor._id, day: '2026-12-17', team: 'principal' });

    const out = await today();

    expect(out.habits.map((h) => h.name)).toEqual(['Academia']);
    const [h] = out.habits;
    expect(h).toMatchObject({ id: String(academia._id), type: 'casal', goalType: 'binario', owner: null });
    expect(h.people).toEqual([
      { userId: String(victor._id), done: false, value: 0, checkinIds: [] },
      { userId: String(maria._id), done: true, value: 0, checkinIds: [String(checkin._id)] },
    ]);
  });

  test('hábito individual traz o dono e só a situação dele; o de quantidade soma o dia', async () => {
    const agua = await Habit.create({
      name: 'Água',
      type: 'individual',
      owner: maria._id,
      goalType: 'quantitativo',
      targetValue: 8,
      unit: 'copos',
      createdBy: maria._id,
      team: 'principal',
    });
    await HabitCheckin.create({ habit: agua._id, user: maria._id, day: DAY, value: 2, team: 'principal' });
    await HabitCheckin.create({ habit: agua._id, user: maria._id, day: DAY, value: 1, team: 'principal' });

    const out = await today();

    const [h] = out.habits;
    expect(h).toMatchObject({ owner: String(maria._id), goalType: 'quantitativo', targetValue: 8, unit: 'copos' });
    expect(h.people).toHaveLength(1);
    expect(h.people[0]).toMatchObject({ userId: String(maria._id), done: false, value: 3 });
  });

  test('hábito traz a hora do lembrete (faixa do "Meu dia"); sem lembrete vem nula', async () => {
    await Habit.create({ name: 'Ler', type: 'casal', reminderTime: '21:00', createdBy: victor._id, team: 'principal' });
    await Habit.create({ name: 'Água', type: 'casal', createdBy: victor._id, team: 'principal' });

    const out = await today();

    expect(out.habits.map((h) => [h.name, h.reminderTime])).toEqual([
      ['Ler', '21:00'],
      ['Água', null],
    ]);
  });

  test('tarefas: as diárias (feitas ou não) e as avulsas abertas; as semanais, mensais e de outro casal ficam de fora', async () => {
    await task({ title: 'Levar o lixo', completed: true, completedBy: maria._id, completedAt: NOW });
    await task({ title: 'Lavar a louça', belongsTo: maria._id, period: 'noite' });
    await task({ title: 'Comprar ração', kind: 'unica', lastResetKey: null });
    await task({ title: 'Avulsa feita semana passada', kind: 'unica', completed: true, completedAt: new Date('2026-12-10T12:00:00Z') });
    await task({ title: 'Faxina', kind: 'semanal' });
    await task({ title: 'Contas', kind: 'mensal' });
    await task({ title: 'Do outro', belongsTo: stranger._id, createdBy: stranger._id, team: 'teste' });

    const out = await today();

    const titles = out.tasks.map((t) => t.title).sort();
    expect(titles).toEqual(['Comprar ração', 'Lavar a louça', 'Levar o lixo']);
    const lixo = out.tasks.find((t) => t.title === 'Levar o lixo');
    expect(lixo).toMatchObject({ kind: 'diaria', completed: true, completedBy: String(maria._id), belongsTo: String(victor._id) });
    expect(out.tasks.find((t) => t.title === 'Lavar a louça')).toMatchObject({ period: 'noite', belongsTo: String(maria._id) });
  });

  test('avulsa concluída hoje continua aparecendo, marcada', async () => {
    await task({ title: 'Comprar ração', kind: 'unica', lastResetKey: null, completed: true, completedAt: new Date('2026-12-18T15:00:00Z') });

    const out = await today();

    expect(out.tasks.map((t) => [t.title, t.completed])).toEqual([['Comprar ração', true]]);
  });
});

describe('UC4 — "confira" e a pergunta em aberto', () => {
  async function botMessage(author) {
    return BotMessage.create({ team: 'principal', role: 'person', source: 'app', author, text: 'oi', clientId: String(Math.random()) });
  }

  test('contador e lista curta dos itens "confira" do casal, sem os desfeitos, confirmados e de outro casal', async () => {
    const msg = await botMessage(victor._id);
    const base = { team: 'principal', message: msg._id, requestedBy: victor._id, kind: 'createEvent', itemType: 'Event' };
    const a = await BotAction.create({ ...base, itemId: msg._id, needsReview: true, after: { title: 'Oftalmo' } });
    await BotAction.create({ ...base, itemId: msg._id, needsReview: true, undoneAt: NOW });
    await BotAction.create({ ...base, itemId: msg._id, needsReview: false });
    await BotAction.create({ ...base, team: 'teste', itemId: msg._id, needsReview: true });

    const out = await today();

    expect(out.review.count).toBe(1);
    expect(out.review.items.map((i) => i.id)).toEqual([String(a._id)]);
  });

  test('a pergunta em aberto de quem pediu aparece; a do par não', async () => {
    const mine = await botMessage(victor._id);
    const hers = await botMessage(maria._id);
    const future = new Date(NOW.getTime() + 30 * 60000);
    await BotPending.create({ team: 'principal', user: victor._id, message: mine._id, question: 'É todo ano?', expiresAt: future });
    await BotPending.create({ team: 'principal', user: maria._id, message: hers._id, question: 'Que horas?', expiresAt: future });

    const asVictor = await today(victor._id);
    expect(asVictor.pending).toMatchObject({ question: 'É todo ano?', message: String(mine._id) });

    await BotPending.deleteMany({ user: maria._id });
    const asMaria = await today(maria._id);
    expect(asMaria.pending).toBeNull();
  });

  test('sem nada para conferir: contador zero e sem pergunta', async () => {
    const out = await today();
    expect(out.review).toEqual({ count: 0, items: [] });
    expect(out.pending).toBeNull();
  });
});

// habito-tarefa (UC11): a rotina aparece uma vez, e as três peças dela não.
describe('rotina na faixa "hoje"', () => {
  const Routine = require('../../../src/models/Routine');
  const { makeActor } = require('../../../src/services/actions/actor');
  const { createRoutine } = require('../../../src/services/actions/routine');

  // 18/12/2026 é sexta (5).
  async function routine(overrides = {}) {
    const actor = makeActor({ userId: victor._id, team: 'principal' });
    const { routine: r } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [5], time: '15:00', ...overrides }, { now: NOW });
    return r;
  }

  test('no dia dela, aparece uma vez com hora e sequência; as peças não aparecem soltas', async () => {
    const r = await routine();
    await Habit.updateOne({ _id: r.habit }, { currentStreak: 4 });

    const data = await today();

    expect(data.routines).toEqual([
      {
        id: String(r._id),
        name: 'Psicólogo',
        time: '15:00',
        owner: String(victor._id),
        habitId: String(r.habit),
        taskId: String(r.task),
        eventId: String(r.event),
        streak: 4,
        done: false,
        checkinId: null,
        week: { done: 0, expected: 1 },
      },
    ]);
    expect(data.events).toEqual([]);
    expect(data.habits).toEqual([]);
    expect(data.tasks).toEqual([]);
  });

  test('marcada hoje, aparece feita com a marcação', async () => {
    const r = await routine();
    const checkin = await HabitCheckin.create({ habit: r.habit, user: victor._id, day: DAY, team: 'principal' });

    const [row] = (await today()).routines;

    expect(row.done).toBe(true);
    expect(row.checkinId).toBe(String(checkin._id));
  });

  test('em outro dia da semana, não aparece', async () => {
    await routine({ daysOfWeek: [3] });
    expect((await today()).routines).toEqual([]);
  });

  test('semana pulada ou rotina apagada não aparecem', async () => {
    const r = await routine();
    await Routine.updateOne({ _id: r._id }, { skippedWeeks: ['2026-12-14'] });
    const other = await routine({ name: 'Academia' });
    await Routine.updateOne({ _id: other._id }, { archived: true });

    expect((await today()).routines).toEqual([]);
  });

  test('a rotina do outro casal não aparece', async () => {
    const actor = makeActor({ userId: stranger._id, team: 'teste' });
    await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [5], time: '15:00' }, { now: NOW });
    expect((await today()).routines).toEqual([]);
  });
});
