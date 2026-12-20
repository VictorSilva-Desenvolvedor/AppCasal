// Rotas /api/google/drive/* (contexto-no-drive, Missão 5): conectar o Drive do
// dono em Configurações pedindo só `drive.file`, mostrar conectado ou
// desconectado (UC4) e desconectar, o que para o envio.
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const DriveLink = require('../../../src/models/DriveLink');
const GoogleLink = require('../../../src/models/GoogleLink');
const db = require('../../helpers/db');
const fakeGoogle = require('../../helpers/fakeGoogle');
const { tokenFor } = require('../../helpers/authToken');
const round = require('../../../src/services/driveExport/round');

let google;
let victor;
let clara;
let asVictor;
let asClara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  google = fakeGoogle.install();
  process.env.DRIVE_EXPORT_ENABLED = 'true';
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  asVictor = { Authorization: `Bearer ${tokenFor(victor)}` };
  asClara = { Authorization: `Bearer ${tokenFor(clara)}` };
  google.addAccount({ code: 'cod-drive', email: 'victor@gmail.com', sub: 'sub-victor', scope: fakeGoogle.DRIVE_GRANT });
  google.addAccount({ code: 'cod-sem-drive', email: 'victor@gmail.com', sub: 'sub-victor' });
});

afterEach(async () => {
  fakeGoogle.uninstall();
  delete process.env.DRIVE_EXPORT_ENABLED;
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function connectUrl(headers = asVictor) {
  const res = await request(app).post('/api/google/drive/connect').set(headers);
  return res.body.url ? new URL(res.body.url) : res;
}

async function connectVictor() {
  const url = await connectUrl();
  return request(app).get('/api/google/callback').query({ code: 'cod-drive', state: url.searchParams.get('state') });
}

test('sem login, recusa', async () => {
  expect((await request(app).get('/api/google/drive/status')).status).toBe(401);
  expect((await request(app).post('/api/google/drive/connect')).status).toBe(401);
  expect((await request(app).post('/api/google/drive/disconnect')).status).toBe(401);
});

test('desligado (sem DRIVE_EXPORT_ENABLED): estado diz que não está configurado e conectar recusa', async () => {
  delete process.env.DRIVE_EXPORT_ENABLED;
  const res = await request(app).get('/api/google/drive/status').set(asVictor);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ enabled: false, status: 'disconnected' });
  expect((await request(app).post('/api/google/drive/connect').set(asVictor)).status).toBe(503);
});

test('a equipe teste não vê o Drive ligado', async () => {
  const tester = await User.create({ name: 'Teste', password: 'senha123', team: 'teste' });
  const res = await request(app).get('/api/google/drive/status').set({ Authorization: `Bearer ${tokenFor(tester)}` });
  expect(res.body).toMatchObject({ enabled: false });
});

test('o pedido ao Google é só o Drive (drive.file), incremental, sem a agenda', async () => {
  const url = await connectUrl();
  const scopes = url.searchParams.get('scope').split(' ');
  expect(scopes).toContain('https://www.googleapis.com/auth/drive.file');
  expect(scopes.some((s) => s.includes('calendar'))).toBe(false);
  expect(url.searchParams.get('include_granted_scopes')).toBe('true');
  expect(url.searchParams.get('access_type')).toBe('offline');
});

test('conectar e voltar: Drive conectado, a agenda não é tocada, e o estado mostra conectado', async () => {
  const res = await connectVictor();
  expect(res.status).toBe(302);
  expect(res.headers.location).toBe('https://app.teste/app/configuracoes?drive=ok');
  expect(await GoogleLink.countDocuments()).toBe(0);

  const status = await request(app).get('/api/google/drive/status').set(asVictor);
  expect(status.body).toMatchObject({ enabled: true, status: 'connected', email: 'victor@gmail.com', canManage: true, ownerName: 'Victor', folderName: 'AppCasal — robô' });
  expect(status.body.refreshToken).toBeUndefined();
  expect(status.body.accessToken).toBeUndefined();

  const forClara = await request(app).get('/api/google/drive/status').set(asClara);
  expect(forClara.body).toMatchObject({ status: 'connected', canManage: false, ownerName: 'Victor' });
});

test('a marca da agenda não conecta o Drive, e vice-versa', async () => {
  const calendarState = new URL((await request(app).post('/api/google/connect').set(asVictor)).body.url).searchParams.get('state');
  google.addAccount({ code: 'cod-agenda', email: 'victor@gmail.com', sub: 'sub-victor' });
  await request(app).get('/api/google/callback').query({ code: 'cod-agenda', state: calendarState });
  expect(await DriveLink.countDocuments()).toBe(0);
  expect(await GoogleLink.countDocuments({ status: 'connected' })).toBe(1);
});

test('desmarcou o Drive na tela do Google: volta dizendo que faltou a permissão', async () => {
  const url = await connectUrl();
  const res = await request(app).get('/api/google/callback').query({ code: 'cod-sem-drive', state: url.searchParams.get('state') });
  expect(res.headers.location).toBe('https://app.teste/app/configuracoes?drive=sem-permissao');
  expect(await DriveLink.countDocuments({ status: 'connected' })).toBe(0);
});

test('cancelou no Google: volta com cancelado', async () => {
  const url = await connectUrl();
  const res = await request(app).get('/api/google/callback').query({ error: 'access_denied', state: url.searchParams.get('state') });
  expect(res.headers.location).toBe('https://app.teste/app/configuracoes?drive=cancelado');
});

test('só quem conectou desconecta ou troca a conexão', async () => {
  await connectVictor();
  expect((await request(app).post('/api/google/drive/disconnect').set(asClara)).status).toBe(403);
  expect((await request(app).post('/api/google/drive/connect').set(asClara)).status).toBe(403);
  expect((await DriveLink.findOne({ team: 'principal' })).status).toBe('connected');
});

test('desconectar para o envio e mostra desconectado; outra pessoa pode conectar depois', async () => {
  await connectVictor();
  const res = await request(app).post('/api/google/drive/disconnect').set(asVictor);
  expect(res.status).toBe(200);
  const status = await request(app).get('/api/google/drive/status').set(asVictor);
  expect(status.body).toMatchObject({ status: 'disconnected', canManage: true });
  expect(await round.runRound()).toEqual({ skipped: 'desconectado' });
  expect((await request(app).post('/api/google/drive/connect').set(asClara)).status).toBe(200);
});

test('UC4: autorização retirada: o estado mostra que precisa reconectar, com o erro', async () => {
  await connectVictor();
  google.revoke('sub-victor');
  await DriveLink.updateOne({ team: 'principal' }, { $set: { accessExpiresAt: new Date(0) } });
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await round.runRound();
  const status = await request(app).get('/api/google/drive/status').set(asVictor);
  expect(status.body.status).toBe('needs-reconnect');
  expect(status.body.lastError).toMatch(/Autorização recusada/);
  jest.restoreAllMocks();
});
