const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Event = require('../../../src/models/Event');
const GoogleLink = require('../../../src/models/GoogleLink');
const GoogleEventLink = require('../../../src/models/GoogleEventLink');
const db = require('../../helpers/db');
const fakeGoogle = require('../../helpers/fakeGoogle');
const { tokenFor } = require('../../helpers/authToken');
const auth = require('../../../src/services/google/auth');
const sync = require('../../../src/services/google/sync');

// Rotas /api/google/* (UC19): sempre da pessoa logada; o retorno do Google com
// marca inválida ou vencida é recusado.
let google;
let victor;
let clara;
let headers;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  google = fakeGoogle.install();
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  headers = { Authorization: `Bearer ${tokenFor(victor)}` };
  google.addAccount({ code: 'cod-victor', email: 'victor@gmail.com', sub: 'sub-victor' });
  google.addAccount({ code: 'cod-clara', email: 'clara@gmail.com', sub: 'sub-clara' });
});

afterEach(async () => {
  fakeGoogle.uninstall();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const stateFor = async () => new URL((await request(app).post('/api/google/connect').set(headers)).body.url).searchParams.get('state');

test('UC19: sem login, recusa', async () => {
  expect((await request(app).get('/api/google/status')).status).toBe(401);
  expect((await request(app).post('/api/google/connect')).status).toBe(401);
  expect((await request(app).post('/api/google/disconnect')).status).toBe(401);
  expect((await request(app).post('/api/google/resend')).status).toBe(401);
});

test('estado sem as variáveis: desligado, sem quebrar', async () => {
  fakeGoogle.clearEnv();
  const res = await request(app).get('/api/google/status').set(headers);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ enabled: false, me: { status: 'disconnected' } });
  expect((await request(app).post('/api/google/connect').set(headers)).status).toBe(503);
});

test('conectar e voltar do Google: conecta a pessoa da marca e leva de volta a Configurações', async () => {
  const state = await stateFor();
  const res = await request(app).get('/api/google/callback').query({ code: 'cod-victor', state });
  expect(res.status).toBe(302);
  expect(res.headers.location).toBe('https://app.teste/app/configuracoes?google=ok');
  const link = await GoogleLink.findOne({ user: victor._id });
  expect(link).toMatchObject({ status: 'connected', email: 'victor@gmail.com' });

  const status = await request(app).get('/api/google/status').set(headers);
  expect(status.body).toMatchObject({ enabled: true, me: { status: 'connected', email: 'victor@gmail.com' }, partner: { name: 'Clara', status: 'disconnected' } });
  expect(status.body.me.refreshToken).toBeUndefined();
  expect(status.body.partner.email).toBeUndefined();
});

test('UC19: retorno com marca inválida ou vencida é recusado', async () => {
  const bad = await request(app).get('/api/google/callback').query({ code: 'cod-victor', state: 'qualquer' });
  expect(bad.status).toBe(302);
  expect(bad.headers.location).toBe('https://app.teste/app/configuracoes?google=erro');
  expect(await GoogleLink.countDocuments({ status: 'connected' })).toBe(0);

  const expired = require('jsonwebtoken').sign({ uid: String(victor._id), team: 'principal', purpose: 'google-connect' }, process.env.JWT_SECRET, { expiresIn: -10 });
  await request(app).get('/api/google/callback').query({ code: 'cod-victor', state: expired });
  expect(await GoogleLink.countDocuments({ status: 'connected' })).toBe(0);
});

test('voltar sem a permissão da agenda leva a Configurações com "sem-permissao" e não conecta', async () => {
  google.addAccount({ code: 'cod-sem-agenda', email: 'victor@gmail.com', sub: 'sub-victor', scope: 'openid email' });
  const state = await stateFor();
  const res = await request(app).get('/api/google/callback').query({ code: 'cod-sem-agenda', state });
  expect(res.status).toBe(302);
  expect(res.headers.location).toBe('https://app.teste/app/configuracoes?google=sem-permissao');
  expect(await GoogleLink.countDocuments({ status: 'connected' })).toBe(0);
});

test('quem recusou no Google volta com "cancelado"', async () => {
  const state = await stateFor();
  const res = await request(app).get('/api/google/callback').query({ error: 'access_denied', state });
  expect(res.headers.location).toBe('https://app.teste/app/configuracoes?google=cancelado');
});

test('desconectar e reenviar tudo mexem só na pessoa logada', async () => {
  await auth.exchangeCode({ code: 'cod-victor', userId: victor._id, team: 'principal' });
  await auth.exchangeCode({ code: 'cod-clara', userId: clara._id, team: 'principal' });
  await Event.create({ title: 'Dentista', date: new Date('2030-01-10T00:00:00Z'), creator: victor._id, team: 'principal' });
  await sync.runRound();
  expect(await GoogleEventLink.countDocuments({ pending: null })).toBe(2);

  const resend = await request(app).post('/api/google/resend').set(headers);
  expect(resend.status).toBe(200);
  expect(await GoogleEventLink.countDocuments({ user: victor._id, pending: 'upsert' })).toBe(1);
  expect(await GoogleEventLink.countDocuments({ user: clara._id, pending: null })).toBe(1);

  const res = await request(app).post('/api/google/disconnect').set(headers);
  expect(res.status).toBe(200);
  expect((await GoogleLink.findOne({ user: victor._id })).status).toBe('disconnected');
  expect((await GoogleLink.findOne({ user: clara._id })).status).toBe('connected');
});

test('o estado conta o que está esperando o Google', async () => {
  await auth.exchangeCode({ code: 'cod-victor', userId: victor._id, team: 'principal' });
  await GoogleEventLink.create({ team: 'principal', event: victor._id, user: victor._id, pending: 'upsert', attempts: 2, lastError: 'Google respondeu 503' });
  const res = await request(app).get('/api/google/status').set(headers);
  expect(res.body.me).toMatchObject({ pending: 1, failing: 1 });
});
