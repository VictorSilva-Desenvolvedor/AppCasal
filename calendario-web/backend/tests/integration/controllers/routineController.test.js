// Rotas da rotina: criar, listar e apagar, atrás do login e separadas por casal
// (habito-tarefa, UC10).
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Routine = require('../../../src/models/Routine');
const Habit = require('../../../src/models/Habit');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');

let me;
let meAuth;
let strangerAuth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  const stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'outro' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
  strangerAuth = { Authorization: `Bearer ${tokenFor(stranger)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const PSI = { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' };

test('criar devolve a rotina com as peças', async () => {
  const res = await request(app).post('/api/routines').set(meAuth).send(PSI);

  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ name: 'Psicólogo', daysOfWeek: [3], time: '15:00', owner: String(me._id) });
  expect(res.body.habit).toBeTruthy();
  expect(res.body.task).toBeTruthy();
  expect(res.body.event).toBeTruthy();
});

test('pedido inválido devolve 400 com a mensagem', async () => {
  const res = await request(app).post('/api/routines').set(meAuth).send({ ...PSI, time: '' });
  expect(res.status).toBe(400);
  expect(res.body.message).toBe('Informe a hora da rotina (HH:MM)');
});

test('listar traz só as rotinas vivas do casal, com a semana e a sequência', async () => {
  await request(app).post('/api/routines').set(meAuth).send(PSI);
  const gone = await request(app).post('/api/routines').set(meAuth).send({ ...PSI, name: 'Academia' });
  await request(app).delete(`/api/routines/${gone.body.id}`).set(meAuth);

  const mine = await request(app).get('/api/routines').set(meAuth);
  const theirs = await request(app).get('/api/routines').set(strangerAuth);

  expect(mine.status).toBe(200);
  expect(mine.body.map((r) => r.name)).toEqual(['Psicólogo']);
  expect(mine.body[0].week).toMatchObject({ expected: 1, done: 0, skipped: false });
  expect(mine.body[0].streak).toEqual({ current: 0, best: 0 });
  expect(theirs.body).toEqual([]);
});

test('apagar arquiva o hábito e responde 204', async () => {
  const created = await request(app).post('/api/routines').set(meAuth).send(PSI);

  const res = await request(app).delete(`/api/routines/${created.body.id}`).set(meAuth);

  expect(res.status).toBe(204);
  expect((await Habit.findById(created.body.habit)).active).toBe(false);
});

test('outro casal não apaga a rotina', async () => {
  const created = await request(app).post('/api/routines').set(meAuth).send(PSI);

  const res = await request(app).delete(`/api/routines/${created.body.id}`).set(strangerAuth);

  expect(res.status).toBe(404);
  expect((await Routine.findById(created.body.id)).archived).toBe(false);
});

test('sem login, recusa', async () => {
  expect((await request(app).get('/api/routines')).status).toBe(401);
  expect((await request(app).post('/api/routines').send(PSI)).status).toBe(401);
});
