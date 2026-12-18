// Lista do sino: GET /api/notifications/feed (UC15).
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Notification = require('../../../src/models/Notification');
const NotificationJob = require('../../../src/models/NotificationJob');
const { tokenFor } = require('../../helpers/authToken');

let me;
let partner;
let seq = 0;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const BASE = new Date('2026-12-18T12:00:00Z').getTime();
const minute = (n) => new Date(BASE + n * 60 * 1000);

function sentJob(user, n, extra = {}) {
  seq++;
  return NotificationJob.create({
    team: 'principal', user: user._id, type: 'G.teste', key: `k${seq}`, priority: 90,
    sendAt: minute(n), expiresAt: minute(n + 10), status: 'sent', sentAt: minute(n),
    title: `Aviso ${n}`, body: `corpo ${n}`, link: '/app/configuracoes', ...extra,
  });
}

function oldNotice(recipient, n) {
  return Notification.create({
    recipient: recipient._id, actor: partner._id, title: 'Novo evento', body: `histórico ${n}`,
    category: 'event', createdAt: minute(n), updatedAt: minute(n),
  });
}

const feed = (user, query = '') =>
  request(app).get(`/api/notifications/feed${query}`).set('Authorization', `Bearer ${tokenFor(user)}`);

test('só os enviados àquela pessoa, do mais novo para o mais antigo; cancelado, vencido e pendente não entram', async () => {
  await sentJob(me, 1);
  await sentJob(me, 3);
  await sentJob(me, 2, { status: 'canceled', sentAt: null });
  await sentJob(me, 4, { status: 'expired', sentAt: null });
  await sentJob(me, 5, { status: 'pending', sentAt: null });
  await sentJob(partner, 6);

  const res = await feed(me);

  expect(res.status).toBe(200);
  expect(res.body.items.map((i) => i.title)).toEqual(['Aviso 3', 'Aviso 1']);
  expect(res.body.items[0]).toMatchObject({ source: 'queue', body: 'corpo 3', link: '/app/configuracoes', read: false });
  expect(res.body.hasMore).toBe(false);
  expect(res.body.nextCursor).toBeNull();
});

test('30 por vez; a segunda página continua de onde parou, sem repetir', async () => {
  for (let n = 1; n <= 45; n++) await sentJob(me, n);

  const first = await feed(me);
  expect(first.body.items).toHaveLength(30);
  expect(first.body.hasMore).toBe(true);
  expect(first.body.items[0].title).toBe('Aviso 45');

  const second = await feed(me, `?before=${encodeURIComponent(first.body.nextCursor)}`);
  expect(second.body.items).toHaveLength(15);
  expect(second.body.hasMore).toBe(false);
  expect(second.body.items[0].title).toBe('Aviso 15');

  const all = [...first.body.items, ...second.body.items].map((i) => i.id);
  expect(new Set(all).size).toBe(45);
});

test('junta o histórico antigo; aviso do parceiro que está nos dois aparece uma vez', async () => {
  await oldNotice(me, 1);
  const linked = await oldNotice(me, 2);
  await sentJob(me, 2, { notification: linked._id, title: 'Novo evento', body: 'pela fila' });
  await sentJob(me, 3);

  const res = await feed(me);

  expect(res.body.items.map((i) => [i.source, i.body])).toEqual([
    ['queue', 'corpo 3'],
    ['queue', 'pela fila'],
    ['history', 'histórico 1'],
  ]);
});

// avisos-essenciais: o aviso do parceiro que não saiu (venceu no silêncio da
// noite, foi cancelado ou ainda espera) continua no sino pelo histórico.
test('aviso do parceiro que não saiu pela fila continua aparecendo pelo histórico', async () => {
  const expired = await oldNotice(me, 1);
  const pending = await oldNotice(me, 2);
  await sentJob(me, 1, { notification: expired._id, status: 'expired', sentAt: null });
  await sentJob(me, 2, { notification: pending._id, status: 'pending', sentAt: null });

  const res = await feed(me);

  expect(res.body.items.map((i) => [i.source, i.body])).toEqual([
    ['history', 'histórico 2'],
    ['history', 'histórico 1'],
  ]);
});

test('páginas misturando fila e histórico com a mesma hora não repetem nem pulam', async () => {
  for (let n = 1; n <= 20; n++) {
    await sentJob(me, n);
    await oldNotice(me, n);
  }
  const first = await feed(me);
  const second = await feed(me, `?before=${encodeURIComponent(first.body.nextCursor)}`);
  const ids = [...first.body.items, ...second.body.items].map((i) => i.id);
  expect(ids).toHaveLength(40);
  expect(new Set(ids).size).toBe(40);
});

test('ninguém lê o sino de outra pessoa', async () => {
  await sentJob(partner, 1);
  await oldNotice(partner, 2);
  const res = await feed(me);
  expect(res.body.items).toEqual([]);
});

test('cursor inválido é recusado', async () => {
  const res = await feed(me, '?before=lixo');
  expect(res.status).toBe(400);
});

test('não lidos contam os dois; abrir o sino marca os da fila como vistos', async () => {
  await sentJob(me, 1);
  await sentJob(partner, 2);
  await oldNotice(me, 3);
  const auth = { Authorization: `Bearer ${tokenFor(me)}` };

  let count = await request(app).get('/api/notifications/unread-count').set(auth);
  expect(count.body.count).toBe(2);

  const seen = await request(app).patch('/api/notifications/feed/seen').set(auth);
  expect(seen.status).toBe(204);

  count = await request(app).get('/api/notifications/unread-count').set(auth);
  expect(count.body.count).toBe(1);
  expect((await NotificationJob.findOne({ user: partner._id })).seenAt).toBeNull();

  const res = await feed(me);
  expect(res.body.items.find((i) => i.source === 'queue').read).toBe(true);
});

test('aviso do parceiro que saiu pela fila conta uma vez só nos não lidos', async () => {
  const linked = await oldNotice(me, 1);
  await sentJob(me, 1, { notification: linked._id });
  const auth = { Authorization: `Bearer ${tokenFor(me)}` };

  const count = await request(app).get('/api/notifications/unread-count').set(auth);
  expect(count.body.count).toBe(1);
});

test('marcar todas como lidas também marca os da fila', async () => {
  await sentJob(me, 1);
  await oldNotice(me, 2);
  const auth = { Authorization: `Bearer ${tokenFor(me)}` };
  await request(app).patch('/api/notifications/read-all').set(auth);
  const count = await request(app).get('/api/notifications/unread-count').set(auth);
  expect(count.body.count).toBe(0);
});
