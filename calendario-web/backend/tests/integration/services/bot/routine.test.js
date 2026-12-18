// O robô e a rotina conectada (habito-tarefa, UC13; UC20 e UC24 entram depois).
// IA de mentira.
const User = require('../../../../src/models/User');
const Routine = require('../../../../src/models/Routine');
const Event = require('../../../../src/models/Event');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { undo } = require('../../../../src/services/bot/undo');

const NOW = new Date('2026-12-17T13:00:00Z'); // quinta, 10:00 em São Paulo

let victor;
let maria;
let n = 0;

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await BotPending.init();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function send(text, { from = victor, now = NOW, ...rest } = {}) {
  n += 1;
  return receive({ team: 'principal', authorId: from._id, text, clientId: `rot${n}`, now, ...rest });
}

// O id curto que o contexto deu a uma pessoa.
const personId = (context, user) => context.couple.find((p) => p.name === user.name).id;

describe('criar rotina pelo robô (UC13)', () => {
  test('"psicólogo toda quarta às 15h" cria a rotina de quem mandou, com as três peças', async () => {
    aiReturns(({ context }) => ({
      actions: [action('createRoutine', { title: 'Psicólogo', daysOfWeek: [3], time: '15:00', owner: personId(context, victor) })],
    }));

    const out = await send('psicólogo toda quarta às 15h');

    expect(out.outcome).toBe('done');
    expect(out.reply).toBe('Criei a rotina Psicólogo: toda quarta às 15h, com compromisso, hábito e tarefa ligados.');
    const routine = await Routine.findOne();
    expect(routine).toMatchObject({ name: 'Psicólogo', daysOfWeek: [3], time: '15:00', startDay: '2026-12-17' });
    expect(String(routine.owner)).toBe(String(victor._id));
    expect(await Event.countDocuments({ routine: routine._id })).toBe(1);
    expect(await Habit.countDocuments({ routine: routine._id })).toBe(1);
    expect(await TaskItem.countDocuments({ routine: routine._id })).toBe(1);
    expect(out.actions).toHaveLength(1);
    expect(out.actions[0]).toMatchObject({ kind: 'createRoutine', itemType: 'Routine' });
  });

  test('a rotina pode ser do par', async () => {
    aiReturns(({ context }) => ({
      actions: [action('createRoutine', { title: 'Pilates', daysOfWeek: [2], time: '19:00', owner: personId(context, maria) })],
    }));

    const out = await send('a maria faz pilates toda terça às 19h');

    expect(out.reply).toBe('Criei a rotina Pilates de Maria: toda terça às 19h, com compromisso, hábito e tarefa ligados.');
    expect(String((await Routine.findOne()).owner)).toBe(String(maria._id));
  });

  test('sem hora, pergunta a hora e não cria nada; a resposta completa e cria', async () => {
    aiReturns(({ context }) => ({
      actions: [action('createRoutine', { title: 'Pilates', daysOfWeek: [2], time: '', owner: personId(context, victor) })],
    }));

    const out = await send('pilates toda terça');

    expect(out.outcome).toBe('asked');
    expect(out.question.text).toBe('A que horas é Pilates?');
    expect(await Routine.countDocuments()).toBe(0);

    aiReturns(({ context }) => ({
      actions: [action('answerPending', { itemId: 'Q1', title: 'Pilates', daysOfWeek: [2], time: '19:00', owner: personId(context, victor) })],
    }));
    const answer = await send('às 19h');

    expect(answer.outcome).toBe('done');
    expect(await Routine.findOne()).toMatchObject({ name: 'Pilates', time: '19:00' });
  });

  test('sem dar para saber de quem é, a IA pergunta e nada é criado', async () => {
    aiReturns({
      decision: 'ask',
      question: 'A rotina de corrida é sua ou da Maria?',
      missing: ['owner'],
      actions: [action('createRoutine', { title: 'Corrida', daysOfWeek: [6], time: '08:00', confidence: 'medium' })],
    });

    const out = await send('corrida todo sábado às 8h');

    expect(out.outcome).toBe('asked');
    expect(await Routine.countDocuments()).toBe(0);
  });

  test('"nós dois vamos na academia seg/qua/sex às 7h" cria duas rotinas, e o desfazer apaga as duas', async () => {
    aiReturns({ actions: [action('createRoutine', { title: 'Academia', daysOfWeek: [1, 3, 5], time: '07:00', owner: 'casal' })] });

    const out = await send('nós dois vamos na academia seg/qua/sex às 7h');

    expect(out.reply).toBe('Criei a rotina Academia para cada um de vocês: toda segunda, quarta e sexta às 7h, com compromisso, hábito e tarefa ligados.');
    const routines = await Routine.find().sort({ createdAt: 1 });
    expect(routines.map((r) => String(r.owner)).sort()).toEqual([String(victor._id), String(maria._id)].sort());
    expect(out.actions).toHaveLength(2);
    expect(await BotAction.countDocuments({ message: out.messageId })).toBe(2);
    expect((await Event.find()).map((e) => String(e.onlyFor)).sort()).toEqual([String(victor._id), String(maria._id)].sort());

    const result = await undo({ team: 'principal', userId: victor._id, messageId: out.messageId, now: NOW });

    expect(result.status).toBe('undone');
    expect(await Routine.countDocuments()).toBe(0);
    expect(await Habit.countDocuments()).toBe(0);
  });

  test('"aniversário da Ana" continua só compromisso anual', async () => {
    aiReturns({
      actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-18', time: '', recurrence: 'yearly', category: 'aniversario' })],
    });

    await send('aniversário da Ana amanhã, todo ano');

    expect(await Routine.countDocuments()).toBe(0);
    expect(await Event.countDocuments()).toBe(1);
  });
});

describe('pular a semana e marcar um dia que passou (UC20)', () => {
  const HabitCheckin = require('../../../../src/models/HabitCheckin');
  const { makeActor } = require('../../../../src/services/actions/actor');
  const { createRoutine } = require('../../../../src/services/actions/routine');

  async function psi() {
    const actor = makeActor({ userId: victor._id, team: 'principal' });
    const { routine } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' }, { now: new Date('2026-12-01T13:00:00Z') });
    return routine;
  }

  test('o contexto lista a rotina e marca o hábito dela como de rotina', async () => {
    await psi();
    let seen;
    aiReturns(({ context }) => {
      seen = context;
      return { decision: 'ignore', actions: [] };
    });

    await send('oi');

    expect(seen.routines).toEqual([{ id: 'R1', name: 'Psicólogo', owner: personId(seen, victor), daysOfWeek: [3], time: '15:00' }]);
    expect(seen.habits[0]).toMatchObject({ name: 'Psicólogo', routine: 'R1' });
  });

  test('"essa semana não vou no psicólogo" pula a semana', async () => {
    const routine = await psi();
    aiReturns({ actions: [action('skipRoutineWeek', { itemId: 'R1', date: '2026-12-17' })] });

    const out = await send('essa semana não vou no psicólogo');

    expect(out.reply).toBe('Pulei a semana de 14/12 de Psicólogo: ela não conta nem quebra a sequência.');
    expect((await Routine.findById(routine._id)).skippedWeeks).toEqual(['2026-12-14']);
    expect(out.actions[0]).toMatchObject({ kind: 'skipRoutineWeek' });
  });

  test('"fui no psicólogo segunda" marca a segunda, dentro da semana', async () => {
    const routine = await psi();
    aiReturns(({ context }) => ({
      actions: [action('checkinHabit', { itemId: context.habits[0].id, person: personId(context, victor), day: '2026-12-14' })],
    }));

    const out = await send('fui no psicólogo segunda');

    expect(out.reply).toBe('Marquei o hábito Psicólogo para você no dia 14/12.');
    expect(await HabitCheckin.countDocuments({ habit: routine.habit, day: '2026-12-14' })).toBe(1);
  });
});

describe('só o hábito, quando não tem hora (UC24)', () => {
  test('"beber água todo dia" cria só o hábito diário de quem mandou; o desfazer apaga', async () => {
    aiReturns(({ context }) => ({ actions: [action('createHabit', { title: 'Beber água', owner: personId(context, victor) })] }));

    const out = await send('beber água todo dia');

    expect(out.reply).toBe('Criei o hábito Beber água: todo dia.');
    const habit = await Habit.findOne();
    expect(habit).toMatchObject({ name: 'Beber água', type: 'individual', routine: null, reminderTime: null });
    expect(habit.frequency.kind).toBe('diario');
    expect(String(habit.owner)).toBe(String(victor._id));
    expect(await Event.countDocuments()).toBe(0);
    expect(await TaskItem.countDocuments()).toBe(0);
    expect(await Routine.countDocuments()).toBe(0);

    const result = await undo({ team: 'principal', userId: victor._id, messageId: out.messageId, now: NOW });
    expect(result.status).toBe('undone');
    expect(await Habit.countDocuments()).toBe(0);
  });

  test('com dias, é de dias marcados; "nós dois", do casal', async () => {
    aiReturns({ actions: [action('createHabit', { title: 'Meditar', daysOfWeek: [1, 3], owner: 'casal' })] });

    const out = await send('nós dois vamos meditar seg e qua');

    expect(out.reply).toBe('Criei o hábito Meditar para vocês dois: toda segunda e quarta.');
    const habit = await Habit.findOne();
    expect(habit).toMatchObject({ type: 'casal', owner: null });
    expect(habit.frequency).toMatchObject({ kind: 'dias_semana', daysOfWeek: [1, 3] });
  });
});
