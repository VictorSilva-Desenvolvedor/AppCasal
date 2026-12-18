// A rotina conectada: criar (UC5), avisar uma vez (UC6) e apagar com as travas (UC8).
const User = require('../../../../src/models/User');
const Routine = require('../../../../src/models/Routine');
const Event = require('../../../../src/models/Event');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const queue = require('../../../../src/services/notify/queue');
const { waitForNotification, countNotificationsAfterWait } = require('../../../helpers/waitFor');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createRoutine } = require('../../../../src/services/actions/routine');

let me;
let partner;
let app;
let bot;
let spy;

// Quarta, 16/12/2026, 10h em São Paulo.
const NOW = new Date('2026-12-16T13:00:00Z');

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  app = makeActor({ userId: me._id, team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
  spy = jest.spyOn(queue, 'itemChanged');
});

afterEach(async () => {
  jest.restoreAllMocks();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const PSI = { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' };

describe('createRoutine (UC5)', () => {
  test('cria compromisso semanal, hábito individual e tarefa semanal, todos ligados', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });

    const saved = await Routine.findById(routine._id);
    expect(saved).toMatchObject({ name: 'Psicólogo', daysOfWeek: [3], time: '15:00', startDay: '2026-12-16', archived: false });
    expect(String(saved.owner)).toBe(String(me._id));

    const event = await Event.findById(saved.event);
    expect(event).toMatchObject({ title: 'Psicólogo', time: '15:00', recurring: true });
    expect(event.recurrenceRule).toMatchObject({ frequency: 'weekly', interval: 1, daysOfWeek: [3] });
    expect(event.date.toISOString()).toBe('2026-12-16T00:00:00.000Z');
    expect(event.reminderOffsets).toEqual([]);
    expect(String(event.onlyFor)).toBe(String(me._id));
    expect(String(event.routine)).toBe(String(routine._id));

    const habit = await Habit.findById(saved.habit);
    expect(habit).toMatchObject({ name: 'Psicólogo', type: 'individual', reminderTime: null, maxMissesPerWeek: 0, active: true });
    expect(habit.frequency).toMatchObject({ kind: 'dias_semana', daysOfWeek: [3] });
    expect(String(habit.owner)).toBe(String(me._id));
    expect(String(habit.routine)).toBe(String(routine._id));

    const task = await TaskItem.findById(saved.task);
    expect(task).toMatchObject({ title: 'Psicólogo', kind: 'semanal', period: 'dia-todo' });
    expect(String(task.belongsTo)).toBe(String(me._id));
    expect(String(task.routine)).toBe(String(routine._id));
  });

  test('pedido às 22h fica no dia de São Paulo, não no seguinte', async () => {
    const { routine } = await createRoutine(app, PSI, { now: new Date('2026-12-17T01:00:00Z') });

    expect(routine.startDay).toBe('2026-12-16');
    expect((await Event.findById(routine.event)).date.toISOString()).toBe('2026-12-16T00:00:00.000Z');
  });

  test('a rotina pode ser do par', async () => {
    const { routine } = await createRoutine(app, { ...PSI, owner: String(partner._id) }, { now: NOW });

    expect(String(routine.owner)).toBe(String(partner._id));
    expect(String((await Habit.findById(routine.habit)).owner)).toBe(String(partner._id));
    expect(String((await TaskItem.findById(routine.task)).belongsTo)).toBe(String(partner._id));
  });

  test.each([
    ['sem nome', { ...PSI, name: ' ' }, 'Dê um nome à rotina'],
    ['sem dias', { ...PSI, daysOfWeek: [] }, 'Escolha ao menos um dia da semana'],
    ['sem hora', { ...PSI, time: '' }, 'Informe a hora da rotina (HH:MM)'],
  ])('recusa %s', async (_l, input, message) => {
    await expect(createRoutine(app, input, { now: NOW })).rejects.toMatchObject({ status: 400, message });
    expect(await Routine.countDocuments()).toBe(0);
  });

  test('dono de fora do casal é recusado', async () => {
    const other = await User.create({ name: 'Outro', password: 'senha123', team: 'outro' });
    await expect(createRoutine(app, { ...PSI, owner: String(other._id) }, { now: NOW })).rejects.toMatchObject({ status: 400 });
  });

  test('falha no meio não deixa peça solta', async () => {
    jest.spyOn(TaskItem, 'create').mockRejectedValueOnce(new Error('banco caiu'));

    await expect(createRoutine(app, PSI, { now: NOW })).rejects.toThrow('banco caiu');

    expect(await Routine.countDocuments()).toBe(0);
    expect(await Event.countDocuments()).toBe(0);
    expect(await Habit.countDocuments()).toBe(0);
    expect(await TaskItem.countDocuments()).toBe(0);
  });
});

describe('um aviso só (UC6)', () => {
  test('pelo app, o par recebe "Nova rotina" uma vez e a fila é avisada uma vez', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });

    await waitForNotification({ recipient: partner._id, title: 'Nova rotina' });
    expect(await countNotificationsAfterWait({ recipient: partner._id })).toBe(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toMatchObject({ itemType: 'Routine', change: 'created', source: 'app' });
    expect(String(spy.mock.calls[0][0].itemId)).toBe(String(routine._id));
    expect(await BotAction.countDocuments()).toBe(0);
  });

  test('pelo robô, grava o BotAction da rotina e nenhum aviso direto', async () => {
    const { routine, botAction } = await createRoutine(bot, PSI, { now: NOW });

    expect(botAction).toMatchObject({ kind: 'createRoutine', itemType: 'Routine' });
    expect(String(botAction.itemId)).toBe(String(routine._id));
    expect(await countNotificationsAfterWait({ recipient: partner._id })).toBe(0);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
