// A rotina conectada: criar (UC5), avisar uma vez (UC6) e apagar com as travas (UC8).
const User = require('../../../../src/models/User');
const Routine = require('../../../../src/models/Routine');
const Event = require('../../../../src/models/Event');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const queue = require('../../../../src/services/notify/queue');
const { waitForPartnerFact, countPartnerFactsAfterWait } = require('../../../helpers/waitFor');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createRoutine, deleteRoutine } = require('../../../../src/services/actions/routine');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const request = require('supertest');
const server = require('../../../../src/app');
const { tokenFor } = require('../../../helpers/authToken');
const { updateEvent } = require('../../../../src/services/actions/updateEvent');
const { deleteEvent } = require('../../../../src/services/actions/deleteEvent');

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

    await waitForPartnerFact({ recipient: partner._id, kind: 'routine-created' });
    expect(await countPartnerFactsAfterWait({ recipient: partner._id })).toBe(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toMatchObject({ itemType: 'Routine', change: 'created', source: 'app' });
    expect(String(spy.mock.calls[0][0].itemId)).toBe(String(routine._id));
    expect(await BotAction.countDocuments()).toBe(0);
  });

  test('pelo robô, grava o BotAction da rotina e entra uma vez no agrupado', async () => {
    const { routine, botAction } = await createRoutine(bot, PSI, { now: NOW });

    expect(botAction).toMatchObject({ kind: 'createRoutine', itemType: 'Routine' });
    expect(String(botAction.itemId)).toBe(String(routine._id));
    expect(await countPartnerFactsAfterWait({ recipient: partner._id })).toBe(1);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('deleteRoutine e as travas (UC8)', () => {
  const LOCKED = 'Isto faz parte da rotina "Psicólogo": mude ou apague pela rotina';
  let auth;

  beforeEach(() => {
    auth = { Authorization: `Bearer ${tokenFor(me)}` };
  });

  test('apaga compromissos e tarefa, arquiva o hábito e mantém as marcações', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });
    const old = await Event.create({ title: 'Psicólogo', date: new Date('2026-11-04T00:00:00Z'), creator: me._id, routine: routine._id });
    await Routine.updateOne({ _id: routine._id }, { $push: { pastEvents: old._id } });
    await HabitCheckin.create({ habit: routine.habit, user: me._id, day: '2026-12-16', team: 'principal' });
    spy.mockClear();

    await deleteRoutine(app, { routineId: routine._id });

    expect(await Event.countDocuments()).toBe(0);
    expect(await TaskItem.findById(routine.task)).toBeNull();
    const habit = await Habit.findById(routine.habit);
    expect(habit.active).toBe(false);
    expect(await HabitCheckin.countDocuments({ habit: routine.habit })).toBe(1);
    expect((await Routine.findById(routine._id)).archived).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toMatchObject({ itemType: 'Routine', change: 'deleted' });
  });

  test('rotina de outro casal não é encontrada', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });
    const stranger = makeActor({ userId: me._id, team: 'outro' });
    await expect(deleteRoutine(stranger, { routineId: routine._id })).rejects.toMatchObject({ status: 404 });
  });

  test('apagar de vez o hábito de uma rotina é recusado, mesmo depois de apagar a rotina', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });
    await deleteRoutine(app, { routineId: routine._id });

    const res = await request(server).delete(`/api/habits/${routine.habit}/permanent`).set(auth);

    expect(res.status).toBe(409);
    expect(await Habit.findById(routine.habit)).not.toBeNull();
  });

  test('arquivar o hábito por fora é recusado enquanto a rotina existe', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });
    const res = await request(server).delete(`/api/habits/${routine.habit}`).set(auth);
    expect(res.status).toBe(409);
    expect(res.body.message).toBe(LOCKED);
  });

  test('mudar nome ou dias do hábito por fora é recusado; emoji e cor continuam livres', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });

    const name = await request(server).put(`/api/habits/${routine.habit}`).set(auth).send({ name: 'Terapia' });
    const days = await request(server)
      .put(`/api/habits/${routine.habit}`)
      .set(auth)
      .send({ frequency: { kind: 'dias_semana', daysOfWeek: [4] } });
    const same = await request(server)
      .put(`/api/habits/${routine.habit}`)
      .set(auth)
      .send({ name: 'Psicólogo', emoji: '🧠', frequency: { kind: 'dias_semana', daysOfWeek: [3] }, reminderTime: null });

    expect(name.status).toBe(409);
    expect(days.status).toBe(409);
    expect(same.status).toBe(200);
    expect(same.body.emoji).toBe('🧠');
  });

  test('mudar dia, hora ou nome do compromisso por fora é recusado; a cor muda e os lembretes ficam vazios', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });

    await expect(updateEvent(app, { eventId: routine.event, changes: { time: '16:00' } })).rejects.toMatchObject({ status: 409, message: LOCKED });
    await expect(updateEvent(app, { eventId: routine.event, changes: { title: 'Terapia' } })).rejects.toMatchObject({ status: 409 });

    const res = await request(server)
      .put(`/api/events/${routine.event}`)
      .set(auth)
      .send({ title: 'Psicólogo', date: '2026-12-16T12:00:00.000Z', time: '15:00', recurrenceRule: { frequency: 'weekly', interval: 1, daysOfWeek: [3] }, color: '#ff0000' });
    expect(res.status).toBe(200);
    const event = await Event.findById(routine.event);
    expect(event.color).toBe('#ff0000');
    expect(event.reminderOffsets).toEqual([]);
    expect(String(event.onlyFor)).toBe(String(me._id));
  });

  test('apagar o compromisso ou a tarefa por fora é recusado', async () => {
    const { routine } = await createRoutine(app, PSI, { now: NOW });

    await expect(deleteEvent(app, { eventId: routine.event })).rejects.toMatchObject({ status: 409 });
    const task = await request(server).delete(`/api/task-items/${routine.task}`).set(auth);
    const rename = await request(server).patch(`/api/task-items/${routine.task}`).set(auth).send({ title: 'Terapia' });

    expect(task.status).toBe(409);
    expect(rename.status).toBe(409);
    expect(await Event.findById(routine.event)).not.toBeNull();
    expect(await TaskItem.findById(routine.task)).not.toBeNull();
  });
});

describe('transformar um compromisso semanal em rotina (UC23)', () => {
  const { undoAction } = require('../../../../src/services/actions/undoAction');

  function weekly(extra = {}) {
    return Event.create({
      title: 'Psicólogo',
      date: new Date('2026-12-02T00:00:00Z'),
      time: '15:00',
      recurring: true,
      recurrenceRule: { frequency: 'weekly', interval: 1, daysOfWeek: [3] },
      color: '#00aa00',
      creator: me._id,
      team: 'principal',
      ...extra,
    });
  }

  test('usa o compromisso que já existe, sem duplicar', async () => {
    const event = await weekly();

    const { routine } = await createRoutine(app, { fromEvent: String(event._id) }, { now: NOW });

    expect(await Event.countDocuments()).toBe(1);
    expect(String(routine.event)).toBe(String(event._id));
    expect(routine).toMatchObject({ name: 'Psicólogo', daysOfWeek: [3], time: '15:00' });
    const saved = await Event.findById(event._id);
    expect(String(saved.routine)).toBe(String(routine._id));
    expect(saved.reminderOffsets).toEqual([]);
    expect(saved.color).toBe('#00aa00');
    expect(saved.date.toISOString()).toBe('2026-12-02T00:00:00.000Z');
    expect(await Habit.countDocuments({ routine: routine._id })).toBe(1);
    expect(await TaskItem.countDocuments({ routine: routine._id })).toBe(1);
  });

  test('compromisso que não é semanal com hora, ou que já é de rotina, é recusado', async () => {
    const once = await Event.create({ title: 'Dentista', date: new Date('2026-12-22T00:00:00Z'), time: '10:00', creator: me._id, team: 'principal' });
    const noTime = await weekly({ time: '' });
    await expect(createRoutine(app, { fromEvent: String(once._id) }, { now: NOW })).rejects.toMatchObject({
      status: 400,
      message: 'Só um compromisso que repete toda semana, com hora, vira rotina',
    });
    await expect(createRoutine(app, { fromEvent: String(noTime._id) }, { now: NOW })).rejects.toMatchObject({ status: 400 });

    const event = await weekly();
    await createRoutine(app, { fromEvent: String(event._id) }, { now: NOW });
    await expect(createRoutine(app, { fromEvent: String(event._id) }, { now: NOW })).rejects.toMatchObject({
      status: 409,
    });
  });

  test('desfazer devolve o compromisso como era', async () => {
    const event = await weekly();
    const { botAction } = await createRoutine(bot, { fromEvent: String(event._id) }, { now: NOW });

    const out = await undoAction(botAction._id, { actor: app, now: NOW });

    expect(out.status).toBe('undone');
    const saved = await Event.findById(event._id);
    expect(saved).not.toBeNull();
    expect(saved.routine).toBeNull();
    expect(saved.reminderOffsets).toEqual([10, 5, 3, 1]);
    expect(saved.onlyFor).toBeNull();
    expect(await Routine.countDocuments()).toBe(0);
  });
});
