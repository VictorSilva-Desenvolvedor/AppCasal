const mongoose = require('mongoose');
const User = require('../../../src/models/User');
const Routine = require('../../../src/models/Routine');
const Event = require('../../../src/models/Event');
const Habit = require('../../../src/models/Habit');
const TaskItem = require('../../../src/models/TaskItem');
const db = require('../../helpers/db');

// O registro da rotina e a referência nas três peças (habito-tarefa, UC3).
let me;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function valid(overrides = {}) {
  return {
    team: 'principal',
    owner: me._id,
    name: 'Psicólogo',
    daysOfWeek: [3],
    time: '15:00',
    startDay: '2026-12-16',
    createdBy: me._id,
    ...overrides,
  };
}

describe('Routine', () => {
  test('grava a regra com os valores de partida', async () => {
    const routine = await Routine.create(valid());

    expect(routine.skippedWeeks).toEqual([]);
    expect(routine.pastEvents).toEqual([]);
    expect(routine.archived).toBe(false);
    expect(routine.event).toBeNull();
  });

  test.each([
    ['team', { team: undefined }],
    ['owner', { owner: undefined }],
    ['nome', { name: '' }],
    ['dias', { daysOfWeek: [] }],
    ['dia fora de 0 a 6', { daysOfWeek: [7] }],
    ['hora', { time: '' }],
    ['hora inválida', { time: '25:00' }],
  ])('exige %s', async (_label, overrides) => {
    await expect(Routine.create(valid(overrides))).rejects.toThrow(mongoose.Error.ValidationError);
  });

  test('semanas puladas só aceitam AAAA-MM-DD', async () => {
    await expect(Routine.create(valid({ skippedWeeks: ['semana'] }))).rejects.toThrow(mongoose.Error.ValidationError);
  });
});

describe('referência à rotina nas peças', () => {
  test('compromisso, hábito e tarefa aceitam a rotina e nascem sem ela', async () => {
    const routine = await Routine.create(valid());
    const event = await Event.create({ title: 'Psicólogo', date: new Date('2026-12-16T00:00:00Z'), creator: me._id, routine: routine._id });
    const habit = await Habit.create({ name: 'Psicólogo', type: 'individual', owner: me._id, createdBy: me._id, routine: routine._id });
    const task = await TaskItem.create({ title: 'Psicólogo', kind: 'semanal', belongsTo: me._id, createdBy: me._id, routine: routine._id });
    const loose = await TaskItem.create({ title: 'Lixo', kind: 'diaria', belongsTo: me._id, createdBy: me._id });

    expect(String(event.routine)).toBe(String(routine._id));
    expect(String(habit.routine)).toBe(String(routine._id));
    expect(String(task.routine)).toBe(String(routine._id));
    expect(loose.routine).toBeNull();
  });

  test('o hábito guarda o início da sequência atual', async () => {
    const habit = await Habit.create({ name: 'Ler', type: 'individual', owner: me._id, createdBy: me._id, currentStreakStartDay: '2026-12-01' });
    expect((await Habit.findById(habit._id)).currentStreakStartDay).toBe('2026-12-01');
  });
});
