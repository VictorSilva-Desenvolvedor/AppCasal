// UC5: GET /api/today atrás do login, cada casal recebe só o seu.
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const TaskItem = require('../../../src/models/TaskItem');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');

beforeAll(async () => {
  await db.connect();
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('sem login é recusado', async () => {
  const res = await request(app).get('/api/today');
  expect(res.status).toBe(401);
});

test('cada casal recebe só o seu dia', async () => {
  const victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  const stranger = await User.create({ name: 'Outro', password: 'x', team: 'teste' });
  await TaskItem.create({ title: 'Levar o lixo', kind: 'unica', belongsTo: victor._id, createdBy: victor._id, team: 'principal' });
  await TaskItem.create({ title: 'Do outro', kind: 'unica', belongsTo: stranger._id, createdBy: stranger._id, team: 'teste' });

  const mine = await request(app).get('/api/today').set('Authorization', `Bearer ${tokenFor(victor)}`);
  const theirs = await request(app).get('/api/today').set('Authorization', `Bearer ${tokenFor(stranger)}`);

  expect(mine.status).toBe(200);
  expect(mine.body.me).toBe(String(victor._id));
  expect(mine.body.tasks.map((t) => t.title)).toEqual(['Levar o lixo']);
  expect(mine.body.people.map((p) => p.name)).toEqual(['Victor']);
  expect(mine.body.review).toEqual({ count: 0, items: [] });
  expect(theirs.body.tasks.map((t) => t.title)).toEqual(['Do outro']);
});
