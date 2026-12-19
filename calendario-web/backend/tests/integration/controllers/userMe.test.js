const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');

// PUT /api/users/me (whatsapp-na-vps, UC12): gravar o perfil sem mandar o
// número não apaga o número guardado.
let victor;
let headers;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', whatsappNumber: '5511999990000' });
  headers = { Authorization: `Bearer ${tokenFor(victor)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('UC12: sem o campo, o número guardado fica', async () => {
  const res = await request(app).put('/api/users/me').set(headers).send({});
  expect(res.status).toBe(200);
  expect((await User.findById(victor._id)).whatsappNumber).toBe('5511999990000');
});

test('com o campo, troca; vazio de propósito apaga', async () => {
  await request(app).put('/api/users/me').set(headers).send({ whatsappNumber: '55 11 98888-7777' });
  expect((await User.findById(victor._id)).whatsappNumber).toBe('55 11 98888-7777');
  await request(app).put('/api/users/me').set(headers).send({ whatsappNumber: '' });
  expect((await User.findById(victor._id)).whatsappNumber).toBe('');
});

test('número curto demais é recusado', async () => {
  const res = await request(app).put('/api/users/me').set(headers).send({ whatsappNumber: '1234' });
  expect(res.status).toBe(400);
});
