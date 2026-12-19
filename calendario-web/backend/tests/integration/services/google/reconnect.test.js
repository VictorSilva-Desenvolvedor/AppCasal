const User = require('../../../../src/models/User');
const GoogleLink = require('../../../../src/models/GoogleLink');
const NotificationJob = require('../../../../src/models/NotificationJob');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const auth = require('../../../../src/services/google/auth');
const catalog = require('../../../../src/services/notify/catalog');

// Autorização retirada ou vencida (UC12): só aquela pessoa precisa reconectar
// e recebe um aviso só; a agenda do par continua recebendo.
let google;
let victor;
let clara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  fixDayClock();
  google = fakeGoogle.install();
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  google.addAccount({ code: 'cod-victor', email: 'victor@gmail.com', sub: 'sub-victor' });
  google.addAccount({ code: 'cod-clara', email: 'clara@gmail.com', sub: 'sub-clara' });
  await auth.exchangeCode({ code: 'cod-victor', userId: victor._id, team: 'principal' });
  await auth.exchangeCode({ code: 'cod-clara', userId: clara._id, team: 'principal' });
});

afterEach(async () => {
  fakeGoogle.uninstall();
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function expireAccess() {
  await GoogleLink.updateMany({}, { accessExpiresAt: new Date(Date.now() - 1000) });
}

test('o tipo de aviso existe na família G, em silêncio', () => {
  const def = catalog.getType('G.google-reconectar');
  expect(def).toMatchObject({ family: 'G', soundGroup: 'sistema' });
});

test('UC12: autorização retirada vira "precisa reconectar" só daquela pessoa, com um aviso só para ela', async () => {
  google.revoke('sub-victor');
  await expireAccess();

  await expect(auth.accessTokenFor(victor._id)).rejects.toMatchObject({ code: 'GOOGLE_RECONNECT' });
  await expect(auth.accessTokenFor(victor._id)).rejects.toMatchObject({ code: 'GOOGLE_RECONNECT' });

  expect((await GoogleLink.findOne({ user: victor._id })).status).toBe('needs-reconnect');
  expect((await GoogleLink.findOne({ user: clara._id })).status).toBe('connected');
  expect(await auth.accessTokenFor(clara._id)).toMatch(/^acesso-sub-clara-/);

  const jobs = await NotificationJob.find({ type: 'G.google-reconectar' });
  expect(jobs).toHaveLength(1);
  expect(String(jobs[0].user)).toBe(String(victor._id));
  expect(jobs[0].link).toBe('/app/configuracoes');
});

test('reconectar limpa o estado, e uma nova queda avisa de novo', async () => {
  google.revoke('sub-victor');
  await expireAccess();
  await expect(auth.accessTokenFor(victor._id)).rejects.toThrow();

  google.addAccount({ code: 'cod-victor-2', email: 'victor@gmail.com', sub: 'sub-victor' });
  const link = await auth.exchangeCode({ code: 'cod-victor-2', userId: victor._id, team: 'principal' });
  expect(link.status).toBe('connected');
  expect(link.reconnectNotifiedAt).toBeNull();

  // A chave do aviso leva a hora em milissegundos: a segunda queda acontece
  // depois, não no mesmo milissegundo (no CI rápido as duas empatavam).
  jest.setSystemTime(new Date(Date.now() + 60 * 1000));
  google.revoke('sub-victor');
  await expireAccess();
  await expect(auth.accessTokenFor(victor._id)).rejects.toThrow();
  expect(await NotificationJob.countDocuments({ type: 'G.google-reconectar' })).toBe(2);
});

test('o aviso some sozinho se a pessoa reconectar antes de ele sair', async () => {
  google.revoke('sub-victor');
  await expireAccess();
  await expect(auth.accessTokenFor(victor._id)).rejects.toThrow();
  const def = catalog.getType('G.google-reconectar');
  const job = await NotificationJob.findOne({ type: 'G.google-reconectar' });
  const item = await def.load(job);
  expect(def.isDone(item, job)).toBe(false);
  await GoogleLink.updateOne({ user: victor._id }, { status: 'connected' });
  expect(def.isDone(await def.load(job), job)).toBe(true);
});
