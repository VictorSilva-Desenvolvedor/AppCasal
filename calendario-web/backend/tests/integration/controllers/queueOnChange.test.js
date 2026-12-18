// As rotas que ainda guardam a regra avisam a fila quando um item muda
// (avisos-essenciais, Missão 12, UC4 e UC13).
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const User = require('../../../src/models/User');
const Event = require('../../../src/models/Event');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const TaskItem = require('../../../src/models/TaskItem');
const NotificationJob = require('../../../src/models/NotificationJob');
const queue = require('../../../src/services/notify/queue');
const { todayKeyInTimezone } = require('../../../src/utils/dayKey');

let me;
let auth;
let spy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  auth = { Authorization: `Bearer ${tokenFor(me)}` };
  spy = jest.spyOn(queue, 'itemChanged');
});
afterEach(async () => {
  spy.mockRestore();
  await db.clearDatabase();
});

const lastCall = () => spy.mock.calls[spy.mock.calls.length - 1][0];
const expectCall = (itemType, itemId, change) =>
  expect(lastCall()).toMatchObject({ team: 'principal', itemType, change, source: 'app', ...(itemId ? { itemId: String(itemId) } : {}) });
const normalize = () => spy.mock.calls.forEach(([arg]) => arg.itemId && (arg.itemId = String(arg.itemId)));

const event = () => Event.create({ title: 'Dentista', date: new Date(), time: '15:00', creator: me._id, team: 'principal' });
const habit = () => Habit.create({ name: 'Academia', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal' });
const task = () => TaskItem.create({ title: 'Lixo', kind: 'diaria', period: 'manha', belongsTo: me._id, createdBy: me._id, team: 'principal' });

describe('compromisso', () => {
  test('editar e apagar avisam a fila', async () => {
    const e = await event();
    await request(app).put(`/api/events/${e._id}`).set(auth).send({ title: 'Dentista', date: e.date, time: '17:00' }).expect(200);
    normalize();
    expectCall('Event', e._id, 'updated');
    await request(app).delete(`/api/events/${e._id}`).set(auth).expect(204);
    normalize();
    expectCall('Event', e._id, 'deleted');
  });

  test('trocar para "só da Maria" também avisa', async () => {
    const e = await event();
    const maria = await User.findOne({ name: 'Maria' });
    await request(app).put(`/api/events/${e._id}`).set(auth).send({ title: 'Dentista', date: e.date, onlyFor: String(maria._id) }).expect(200);
    normalize();
    expectCall('Event', e._id, 'updated');
  });
});

describe('hábito', () => {
  test('criar, editar, congelar, arquivar e apagar avisam a fila', async () => {
    const res = await request(app).post('/api/habits').set(auth).send({ name: 'Leitura', type: 'individual', owner: String(me._id) }).expect(201);
    normalize();
    expectCall('Habit', res.body._id, 'created');

    const h = await habit();
    await request(app).put(`/api/habits/${h._id}`).set(auth).send({ reminderTime: '19:00' }).expect(200);
    normalize();
    expectCall('Habit', h._id, 'updated');
    await request(app).post(`/api/habits/${h._id}/freeze`).set(auth).send({}).expect(201);
    normalize();
    expectCall('Habit', h._id, 'updated');
    await request(app).delete(`/api/habits/${h._id}`).set(auth).expect(200);
    normalize();
    expectCall('Habit', h._id, 'updated');
    await request(app).delete(`/api/habits/${h._id}/permanent`).set(auth).expect(204);
    normalize();
    expectCall('Habit', h._id, 'deleted');
  });

  test('desfazer a marcação avisa a fila', async () => {
    const h = await habit();
    const c = await HabitCheckin.create({ habit: h._id, user: me._id, day: todayKeyInTimezone(), team: 'principal' });
    await request(app).delete(`/api/habit-checkins/${c._id}`).set(auth).expect(204);
    normalize();
    expectCall('HabitCheckin', c._id, 'deleted');
  });
});

describe('tarefa', () => {
  test('editar, reordenar e apagar avisam a fila', async () => {
    const t = await task();
    await request(app).patch(`/api/task-items/${t._id}`).set(auth).send({ period: 'tarde' }).expect(200);
    normalize();
    expectCall('TaskItem', t._id, 'updated');
    await request(app)
      .put('/api/task-items/reorder')
      .set(auth)
      .send({ belongsTo: String(me._id), kind: 'diaria', period: 'noite', ids: [String(t._id)] })
      .expect(200);
    expectCall('TaskItem', null, 'updated');
    await request(app).delete(`/api/task-items/${t._id}`).set(auth).expect(204);
    normalize();
    expectCall('TaskItem', t._id, 'deleted');
  });
});
