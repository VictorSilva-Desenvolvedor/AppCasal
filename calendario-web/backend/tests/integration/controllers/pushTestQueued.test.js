// Botão "aviso de teste em 1 minuto": agenda G.teste pela fila (missão 15).
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const NotificationJob = require('../../../src/models/NotificationJob');
const { tokenFor } = require('../../helpers/authToken');

let me;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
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

const press = () => request(app).post('/api/push/test-queued').set('Authorization', `Bearer ${tokenFor(me)}`);

test('agenda um aviso de teste para daqui a 1 minuto, pela fila', async () => {
  const before = Date.now();
  const res = await press();

  expect(res.status).toBe(201);
  const job = await NotificationJob.findOne({});
  expect(job).toMatchObject({ type: 'G.teste', team: 'principal', status: 'pending' });
  expect(String(job.user)).toBe(String(me._id));
  const delay = job.sendAt.getTime() - before;
  expect(delay).toBeGreaterThanOrEqual(59 * 1000);
  expect(delay).toBeLessThan(65 * 1000);
  expect(res.body.sendAt).toBe(job.sendAt.toISOString());
  expect(res.body.message).toMatch(/1 minuto/);
});

test('tocar duas vezes agenda dois avisos (a fila espaça os envios)', async () => {
  await press();
  await press();
  expect(await NotificationJob.countDocuments({})).toBe(2);
});
