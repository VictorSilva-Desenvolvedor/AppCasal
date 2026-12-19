// Marcas de medição do aviso (medir-avisos, UC1): mostrado, tocado,
// dispensado, feito depois e app aberto depois. Cada marca é gravada uma vez
// só; repetir não muda a hora da primeira.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const NotificationJob = require('../../../../src/models/NotificationJob');
const marks = require('../../../../src/services/notify/marks');

const MIN = 60 * 1000;
const NOON = new Date('2026-12-18T15:00:00Z');

let me;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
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

const sentJob = (extra = {}) =>
  NotificationJob.create({
    team: 'principal',
    user: me._id,
    type: 'G.teste',
    key: `G.teste:${Math.random()}`,
    priority: 90,
    sendAt: new Date(NOON.getTime() - 5 * MIN),
    expiresAt: new Date(NOON.getTime() + 60 * MIN),
    status: 'sent',
    sentAt: new Date(NOON.getTime() - 5 * MIN),
    ...extra,
  });

describe('marcas do aviso (UC1)', () => {
  test('o registro tem as marcas novas, vazias', async () => {
    const job = await sentJob();
    expect(job.shownAt).toBeNull();
    expect(job.openedAt).toBeNull();
    expect(job.dismissedAt).toBeNull();
    expect(job.doneAfterAt).toBeNull();
    expect(job.appOpenedAt).toBeNull();
    expect(job.withAppOpen).toBe(false);
    expect(job.reportedFrom).toBeNull();
  });

  test('cada marca é gravada com a hora e o aparelho que relatou', async () => {
    const job = await sentJob();
    expect(await marks.mark(job._id, 'shown', NOON, 'android')).toBe(true);
    const later = new Date(NOON.getTime() + MIN);
    expect(await marks.mark(job._id, 'opened', later, 'android')).toBe(true);
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.shownAt).toEqual(NOON);
    expect(fresh.openedAt).toEqual(later);
    expect(fresh.reportedFrom).toBe('android');
  });

  test('marca repetida não muda a hora da primeira', async () => {
    const job = await sentJob();
    await marks.mark(job._id, 'dismissed', NOON, 'web');
    const again = await marks.mark(job._id, 'dismissed', new Date(NOON.getTime() + 10 * MIN), 'web');
    expect(again).toBe(false);
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.dismissedAt).toEqual(NOON);
  });

  test('marca desconhecida é recusada', async () => {
    const job = await sentJob();
    await expect(marks.mark(job._id, 'lido', NOON)).rejects.toThrow(/marca desconhecida/);
  });

  test('feito depois e app aberto depois também são marcas de uma vez só', async () => {
    const job = await sentJob();
    await marks.mark(job._id, 'doneAfter', NOON);
    await marks.mark(job._id, 'appOpened', NOON);
    await marks.mark(job._id, 'doneAfter', new Date(NOON.getTime() + MIN));
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.doneAfterAt).toEqual(NOON);
    expect(fresh.appOpenedAt).toEqual(NOON);
    // Marca do servidor não diz aparelho.
    expect(fresh.reportedFrom).toBeNull();
  });
});
