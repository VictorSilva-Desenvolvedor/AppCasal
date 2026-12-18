// Campos de silêncio e pausa em Settings (fila-de-avisos, missão 9).
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const { tokenFor } = require('../../helpers/authToken');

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

test('padrão: silêncio das 22:00 às 04:30, sem pausa', async () => {
  const res = await request(app).get('/api/settings').set('Authorization', `Bearer ${tokenFor(me)}`);
  expect(res.body).toMatchObject({ quietStart: '22:00', quietEnd: '04:30', pausedUntil: null });
});

test('aceita silêncio e pausa novos', async () => {
  const res = await request(app)
    .put('/api/settings')
    .set('Authorization', `Bearer ${tokenFor(me)}`)
    .send({ quietStart: '23:00', quietEnd: '06:00', pausedUntil: '2026-12-18T17:00:00.000Z' });
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ quietStart: '23:00', quietEnd: '06:00', pausedUntil: '2026-12-18T17:00:00.000Z' });
});

test('recusa hora mal escrita', async () => {
  const res = await request(app)
    .put('/api/settings')
    .set('Authorization', `Bearer ${tokenFor(me)}`)
    .send({ quietStart: '25:00' });
  expect(res.status).toBe(400);
});
