const User = require('../../../../src/models/User');
const GoogleLink = require('../../../../src/models/GoogleLink');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const auth = require('../../../../src/services/google/auth');
const client = require('../../../../src/services/google/calendarClient');

// Cliente do Google (UC13): os pedidos certos, com a autorização da pessoa
// dona daquela agenda; nada é compartilhado.
let google;
let victor;
let clara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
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
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const EVENT = { id: '65a1b2c3d4e5f60718293a4b', summary: 'Dentista', start: { date: '2026-12-24' }, end: { date: '2026-12-25' }, status: 'confirmed' };

test('UC13: cria a agenda "AppCasal" na conta de cada pessoa, uma vez só, sem compartilhar', async () => {
  const a = await client.ensureCalendar(victor._id);
  const again = await client.ensureCalendar(victor._id);
  const b = await client.ensureCalendar(clara._id);
  expect(again).toBe(a);
  expect(a).not.toBe(b);
  expect(google.calendarOf('sub-victor')).toBe(a);
  expect(google.calendarOf('sub-clara')).toBe(b);
  expect(google.calendars.get(a)).toMatchObject({ summary: 'AppCasal', timeZone: 'America/Sao_Paulo' });
  expect((await GoogleLink.findOne({ user: victor._id })).calendarId).toBe(a);
  expect(google.calls.filter((c) => c.method === 'POST' && c.url.endsWith('/calendars'))).toHaveLength(2);
  expect(google.calls.some((c) => /\/acl/.test(c.url))).toBe(false);
});

test('UC13: criar, corrigir e apagar evento; criar de novo o mesmo cai em corrigir', async () => {
  const cal = await client.ensureCalendar(victor._id);
  await client.upsertEvent(victor._id, cal, EVENT);
  expect(google.eventsOf(cal)).toEqual([expect.objectContaining({ id: EVENT.id, summary: 'Dentista' })]);

  await client.upsertEvent(victor._id, cal, { ...EVENT, summary: 'Dentista 16h' });
  expect(google.eventsOf(cal)).toEqual([expect.objectContaining({ summary: 'Dentista 16h' })]);
  const put = google.calls.find((c) => c.method === 'PUT');
  expect(put.url).toContain(`/calendars/${encodeURIComponent(cal)}/events/${EVENT.id}`);
  expect(put.headers.Authorization).toMatch(/^Bearer acesso-sub-victor-/);

  expect(await client.removeEvent(victor._id, cal, EVENT.id)).toBe('deleted');
  expect(google.eventsOf(cal)[0].status).toBe('cancelled');
  // Já apagado (410) ou que nunca existiu (404): conta como apagado.
  expect(await client.removeEvent(victor._id, cal, EVENT.id)).toBe('gone');
  expect(await client.removeEvent(victor._id, cal, '00000000000000000000')).toBe('gone');

  // Recriar um apagado (desfazer): reativa o mesmo evento.
  await client.upsertEvent(victor._id, cal, EVENT);
  expect(google.eventsOf(cal)).toEqual([expect.objectContaining({ id: EVENT.id, status: 'confirmed' })]);
});

test('os pedidos de evento não mandam convite a ninguém', async () => {
  const cal = await client.ensureCalendar(victor._id);
  await client.upsertEvent(victor._id, cal, EVENT);
  expect(google.calls.filter((c) => c.url.includes('/events')).every((c) => c.url.includes('sendUpdates=none'))).toBe(true);
});

test('a agenda de uma pessoa não aceita o acesso da outra', async () => {
  const cal = await client.ensureCalendar(victor._id);
  await expect(client.upsertEvent(clara._id, cal, EVENT)).rejects.toMatchObject({ status: 404 });
});

test('falhas passageiras saem marcadas para tentar de novo; as outras, não', async () => {
  const cal = await client.ensureCalendar(victor._id);
  google.failNext(503);
  await expect(client.upsertEvent(victor._id, cal, EVENT)).rejects.toMatchObject({ retryable: true });
  google.failNext(429);
  await expect(client.upsertEvent(victor._id, cal, EVENT)).rejects.toMatchObject({ retryable: true });
  google.failNext(403, { body: { error: { code: 403, errors: [{ reason: 'rateLimitExceeded' }] } } });
  await expect(client.upsertEvent(victor._id, cal, EVENT)).rejects.toMatchObject({ retryable: true });
  google.failNext('network');
  await expect(client.upsertEvent(victor._id, cal, EVENT)).rejects.toMatchObject({ retryable: true });
  google.failNext(400, { body: { error: { code: 400, message: 'Invalid recurrence rule' } } });
  await expect(client.upsertEvent(victor._id, cal, EVENT)).rejects.toMatchObject({ retryable: false });
});

test('acesso recusado no meio do caminho: renova uma vez e repete o pedido', async () => {
  const cal = await client.ensureCalendar(victor._id);
  google.expireAccess();
  await client.upsertEvent(victor._id, cal, EVENT);
  expect(google.eventsOf(cal)).toHaveLength(1);
});
