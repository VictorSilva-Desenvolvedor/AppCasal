const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const GoogleEventLink = require('../../../../src/models/GoogleEventLink');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const auth = require('../../../../src/services/google/auth');
const sync = require('../../../../src/services/google/sync');
const { defaultJobs } = require('../../../../src/services/clock');

// A rodada no relógio (UC20): nunca duas ao mesmo tempo; lote máximo por rodada.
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

test('o relógio tem a rodada do Google a cada minuto', () => {
  const job = defaultJobs().find((j) => j.name === 'agenda-google');
  expect(job).toMatchObject({ cron: '* * * * *' });
});

test('UC20: duas rodadas nunca correm ao mesmo tempo', async () => {
  await Event.create({ title: 'Dentista', date: new Date('2027-01-10T00:00:00Z'), creator: victor._id, team: 'principal' });
  const [a, b] = await Promise.all([sync.runRound(), sync.runRound()]);
  expect([a, b].filter((r) => r.skipped === 'em andamento')).toHaveLength(1);
});

test('UC20: o lote por rodada é respeitado e dividido entre as duas pessoas', async () => {
  const docs = Array.from({ length: 12 }, (_, i) => ({ title: `C${i}`, date: new Date(Date.UTC(2027, 0, i + 1)), creator: victor._id, team: 'principal' }));
  await Event.insertMany(docs);
  await sync.runRound({ limit: 10 });
  expect(await GoogleEventLink.countDocuments({ user: victor._id, pending: null })).toBe(5);
  expect(await GoogleEventLink.countDocuments({ user: clara._id, pending: null })).toBe(5);
  await sync.runRound({ limit: 10 });
  await sync.runRound({ limit: 10 });
  expect(await GoogleEventLink.countDocuments({ pending: { $ne: null } })).toBe(0);
});

test('desligado (sem as variáveis), a rodada não faz nada', async () => {
  fakeGoogle.clearEnv();
  expect(await sync.runRound()).toEqual({ skipped: 'desligado' });
});
