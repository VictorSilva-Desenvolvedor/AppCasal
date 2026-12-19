const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const GoogleLink = require('../../../../src/models/GoogleLink');
const GoogleEventLink = require('../../../../src/models/GoogleEventLink');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const auth = require('../../../../src/services/google/auth');
const sync = require('../../../../src/services/google/sync');

// O envio com fila de reenvio por pessoa (UC12, UC16, UC17, UC18).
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

const day = (key) => new Date(`${key}T00:00:00.000Z`);
const mkEvent = (fields = {}) => Event.create({ title: 'Dentista', date: day('2026-12-24'), time: '15:00', creator: victor._id, team: 'principal', ...fields });
const eventsIn = (user) => google.eventsOf(google.calendarOf(user === victor ? 'sub-victor' : 'sub-clara')).filter((e) => e.status !== 'cancelled');
const round = (opts) => sync.runRound(opts);
const later = (ms) => new Date(Date.now() + ms);

test('envia para as duas agendas e não reenvia o que não mudou', async () => {
  const e = await mkEvent();
  await round();
  expect(eventsIn(victor)).toEqual([expect.objectContaining({ id: String(e._id), summary: 'Dentista' })]);
  expect(eventsIn(clara)).toHaveLength(1);
  const before = google.calls.length;
  await round();
  expect(google.calls.length).toBe(before);
  const link = await GoogleLink.findOne({ user: victor._id });
  expect(link.lastSyncAt).not.toBeNull();
});

test('UC16: Google fora do ar: fica pendente, e a espera entre tentativas cresce', async () => {
  const e = await mkEvent({ onlyFor: victor._id });
  await round(); // cria a agenda e envia
  await Event.updateOne({ _id: e._id }, { title: 'Dentista 2' });
  google.failNext(503, { match: '/events', times: 10 });

  await round();
  const first = await GoogleEventLink.findOne({ event: e._id });
  expect(first.pending).toBe('upsert');
  expect(first.attempts).toBe(1);
  const wait1 = first.nextAttemptAt.getTime() - Date.now();

  // Antes da hora, não tenta.
  const calls = google.calls.length;
  await round();
  expect(google.calls.length).toBe(calls);

  await round({ now: later(wait1 + 1000) });
  const second = await GoogleEventLink.findOne({ event: e._id });
  expect(second.attempts).toBe(2);
  expect(second.nextAttemptAt.getTime() - (Date.now() + wait1 + 1000)).toBeGreaterThan(wait1);
  expect(second.lastError).toMatch(/503/);
});

test('UC17: resposta perdida e nova tentativa não criam evento em dobro', async () => {
  const e = await mkEvent({ onlyFor: victor._id });
  await round(); // agenda criada, evento enviado
  await Event.updateOne({ _id: e._id }, { title: 'Dentista 2' });
  // O Google gravou, mas a resposta se perdeu: o app acha que falhou.
  await GoogleEventLink.updateOne({ event: e._id }, { sentHash: null, pending: 'upsert' });
  await round();
  expect(eventsIn(victor)).toEqual([expect.objectContaining({ id: String(e._id), summary: 'Dentista 2' })]);
});

test('UC18: apagar algo que o Google já não tem conta como apagado', async () => {
  const e = await mkEvent({ onlyFor: victor._id });
  await round();
  const cal = google.calendarOf('sub-victor');
  google.calendars.get(cal).events.delete(String(e._id)); // alguém apagou direto no Google
  await Event.deleteOne({ _id: e._id });
  await round();
  expect(await GoogleEventLink.countDocuments({ event: e._id })).toBe(0);
});

test('UC18: duas correções seguidas viram um envio só, com o valor final', async () => {
  const e = await mkEvent({ onlyFor: victor._id });
  await round();
  await Event.updateOne({ _id: e._id }, { title: 'Dentista 15h30' });
  await Event.updateOne({ _id: e._id }, { title: 'Dentista 16h' });
  const before = google.calls.filter((c) => c.method === 'POST' || c.method === 'PUT').length;
  await round();
  const writes = google.calls.filter((c) => c.method === 'POST' || c.method === 'PUT').length - before;
  expect(writes).toBe(1); // já enviado: vai direto o PUT
  expect(eventsIn(victor)[0].summary).toBe('Dentista 16h');
});

test('apagar e desfazer (recria com o mesmo identificador): o evento volta, um só', async () => {
  const e = await mkEvent({ onlyFor: victor._id });
  await round();
  const snapshot = (await Event.findById(e._id)).toObject();
  await Event.deleteOne({ _id: e._id });
  await round();
  expect(eventsIn(victor)).toHaveLength(0);
  await Event.create(snapshot);
  await round();
  expect(eventsIn(victor)).toEqual([expect.objectContaining({ id: String(e._id), status: 'confirmed' })]);
});

test('UC12: a falha numa conta não segura a outra, e nada do que espera se perde', async () => {
  await round(); // cria as agendas
  google.revoke('sub-victor');
  await GoogleLink.updateMany({}, { accessExpiresAt: new Date(Date.now() - 1000) });
  const e = await mkEvent();
  await round();
  expect(eventsIn(clara)).toHaveLength(1);
  expect((await GoogleLink.findOne({ user: victor._id })).status).toBe('needs-reconnect');
  expect((await GoogleEventLink.findOne({ event: e._id, user: victor._id })).pending).toBe('upsert');

  // Reconectou: o que esperava sai, uma vez só.
  google.addAccount({ code: 'cod-victor-2', email: 'victor@gmail.com', sub: 'sub-victor' });
  await auth.exchangeCode({ code: 'cod-victor-2', userId: victor._id, team: 'principal' });
  await round();
  await round();
  expect(eventsIn(victor)).toEqual([expect.objectContaining({ id: String(e._id) })]);
});

test('pedido recusado (não passageiro) também espera, sem travar os outros', async () => {
  const bad = await mkEvent({ title: 'Ruim', onlyFor: victor._id });
  const good = await mkEvent({ title: 'Bom', onlyFor: victor._id, date: day('2026-12-25') });
  await round({ limit: 1 }); // só cria a agenda e o primeiro
  google.failNext(400, { match: '/events', body: { error: { code: 400, message: 'Invalid recurrence rule' } } });
  await GoogleEventLink.updateMany({}, { pending: 'upsert', sentHash: null });
  await round();
  const links = await GoogleEventLink.find({ user: victor._id }).lean();
  expect(links.filter((l) => l.pending)).toHaveLength(1);
  expect([String(bad._id), String(good._id)]).toContain(String(links.find((l) => l.pending).event));
});

test('reconectar com outra conta Google: tudo vai para a agenda nova', async () => {
  const e = await mkEvent({ onlyFor: victor._id });
  await round();
  google.addAccount({ code: 'cod-outra', email: 'outra@gmail.com', sub: 'sub-outra' });
  await auth.exchangeCode({ code: 'cod-outra', userId: victor._id, team: 'principal' });
  await round();
  const cal = google.calendarOf('sub-outra');
  expect(google.eventsOf(cal)).toEqual([expect.objectContaining({ id: String(e._id) })]);
});
