// POST /api/notifications/:id/event (medir-avisos, UC2): o aparelho relata
// que o aviso foi mostrado, tocado ou dispensado.
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const NotificationJob = require('../../../src/models/NotificationJob');
const { tokenFor } = require('../../helpers/authToken');
const { fixDayClock, releaseClock } = require('../../helpers/dayClock');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

let me;
let partner;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  fixDayClock();
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
});

afterEach(async () => {
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function sentJob(extra = {}) {
  const now = Date.now();
  return NotificationJob.create({
    team: 'principal',
    user: me._id,
    type: 'G.teste',
    key: `G.teste:${Math.random()}`,
    priority: 90,
    sendAt: new Date(now - 5 * MIN),
    expiresAt: new Date(now + HOUR),
    status: 'sent',
    sentAt: new Date(now - 5 * MIN),
    ...extra,
  });
}

const report = (id, body, user = me) =>
  request(app).post(`/api/notifications/${id}/event`).set('Authorization', `Bearer ${tokenFor(user)}`).send(body);

describe('relato do aparelho (UC2)', () => {
  test('sem sessão: 401', async () => {
    const job = await sentJob();
    const res = await request(app).post(`/api/notifications/${job._id}/event`).send({ event: 'shown' });
    expect(res.status).toBe(401);
  });

  test.each([
    ['shown', 'shownAt'],
    ['opened', 'openedAt'],
    ['dismissed', 'dismissedAt'],
  ])('%s grava a marca e o aparelho', async (event, field) => {
    const job = await sentJob();
    const res = await report(job._id, { event, from: 'android' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ event, recorded: true });
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh[field]).toBeInstanceOf(Date);
    expect(fresh.reportedFrom).toBe('android');
  });

  test('a hora do aparelho vale, se estiver entre o envio e agora', async () => {
    const job = await sentJob();
    const at = new Date(Date.now() - 2 * MIN);
    await report(job._id, { event: 'opened', at: at.toISOString(), from: 'web' });
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.openedAt).toEqual(at);
  });

  test('hora do aparelho fora do razoável vira a hora do servidor', async () => {
    const job = await sentJob();
    await report(job._id, { event: 'shown', at: '2020-01-01T00:00:00Z' });
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.shownAt.getTime()).toBeGreaterThanOrEqual(job.sentAt.getTime());
  });

  test('repetir não muda nada e responde igual', async () => {
    const job = await sentJob();
    await report(job._id, { event: 'dismissed' });
    const first = (await NotificationJob.findById(job._id).lean()).dismissedAt;
    jest.advanceTimersByTime(MIN);
    const res = await report(job._id, { event: 'dismissed' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ event: 'dismissed', recorded: false });
    expect((await NotificationJob.findById(job._id).lean()).dismissedAt).toEqual(first);
  });

  test('aceita relato de aviso já vencido ou respondido', async () => {
    const old = await sentJob({ status: 'expired', expiresAt: new Date(Date.now() - MIN) });
    expect((await report(old._id, { event: 'dismissed' })).status).toBe(200);
    const answered = await sentJob({ status: 'answered', answeredAt: new Date() });
    expect((await report(answered._id, { event: 'shown' })).status).toBe(200);
  });

  test('código desconhecido: 400', async () => {
    const job = await sentJob();
    const res = await report(job._id, { event: 'lido' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('BAD_EVENT');
  });

  test('aviso de outra pessoa, inexistente ou com id ruim: 404', async () => {
    const job = await sentJob();
    expect((await report(job._id, { event: 'shown' }, partner)).status).toBe(404);
    expect((await report('64b000000000000000000000', { event: 'shown' })).status).toBe(404);
    expect((await report('abc', { event: 'shown' })).status).toBe(404);
    expect((await NotificationJob.findById(job._id).lean()).shownAt).toBeNull();
  });

  test('aviso que ainda não saiu: 404', async () => {
    const job = await sentJob({ status: 'pending', sentAt: null });
    expect((await report(job._id, { event: 'shown' })).status).toBe(404);
  });
});
