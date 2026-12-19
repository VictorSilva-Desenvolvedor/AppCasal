// "Abriu o app logo depois" (medir-avisos, UC4). O app manda o cabeçalho
// X-App-Visible quando está na tela; o porteiro guarda o "visto por último"
// (no máximo uma vez por minuto) e marca os avisos dos últimos 10 minutos.
// Aviso que sai com o app aberto fica fora da conta.
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const NotificationJob = require('../../../../src/models/NotificationJob');
const DeviceToken = require('../../../../src/models/DeviceToken');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { tokenFor } = require('../../../helpers/authToken');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');

const MIN = 60 * 1000;

let me;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  fixDayClock();
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  await Settings.create({ user: me._id, quietStart: '00:00', quietEnd: '00:00' });
});

afterEach(async () => {
  releaseClock();
  jest.restoreAllMocks();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function sentAgo(minutes) {
  const at = new Date(Date.now() - minutes * MIN);
  return NotificationJob.create({
    team: 'principal',
    user: me._id,
    type: 'G.teste',
    key: `j:${Math.random()}`,
    priority: 90,
    sendAt: at,
    expiresAt: new Date(at.getTime() + 60 * MIN),
    status: 'sent',
    sentAt: at,
  });
}

const visit = (visible = true) => {
  const req = request(app).get('/api/notifications/unread-count').set('Authorization', `Bearer ${tokenFor(me)}`);
  return visible ? req.set('X-App-Visible', '1') : req;
};

describe('app aberto depois (UC4)', () => {
  test('abrir o app 5 minutos depois marca o aviso; 15 minutos depois, não', async () => {
    const recent = await sentAgo(5);
    const old = await sentAgo(15);
    expect((await visit()).status).toBe(200);
    expect((await NotificationJob.findById(recent._id).lean()).appOpenedAt).toBeInstanceOf(Date);
    expect((await NotificationJob.findById(old._id).lean()).appOpenedAt).toBeNull();
    expect((await User.findById(me._id).lean()).lastSeenAt).toBeInstanceOf(Date);
  });

  test('pedido sem o cabeçalho (app em segundo plano) não conta', async () => {
    const recent = await sentAgo(5);
    await visit(false);
    expect((await NotificationJob.findById(recent._id).lean()).appOpenedAt).toBeNull();
    expect((await User.findById(me._id).lean()).lastSeenAt).toBeNull();
  });

  test('o visto por último muda no máximo uma vez por minuto', async () => {
    await visit();
    const first = (await User.findById(me._id).lean()).lastSeenAt;
    jest.advanceTimersByTime(20 * 1000);
    await visit();
    expect((await User.findById(me._id).lean()).lastSeenAt).toEqual(first);
    jest.advanceTimersByTime(60 * 1000);
    await visit();
    expect((await User.findById(me._id).lean()).lastSeenAt.getTime()).toBeGreaterThan(first.getTime());
  });

  test('aviso que sai com o app aberto fica marcado e não ganha "app aberto depois"', async () => {
    jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android' });
    await User.updateOne({ _id: me._id }, { lastSeenAt: new Date(Date.now() - 30 * 1000) });
    const job = await queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: 'x', sendAt: new Date(Date.now() - 1000) });
    await queue.runTick({ now: new Date() });
    let fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.status).toBe('sent');
    expect(fresh.withAppOpen).toBe(true);
    jest.advanceTimersByTime(2 * MIN);
    await visit();
    fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.appOpenedAt).toBeNull();
  });

  test('o envio grava que o aviso é medido, o grupo em que saiu e se o aparelho relata "mostrado"', async () => {
    jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android' });
    await DeviceToken.create({ user: me._id, token: 't1', appVersion: 3 });
    const job = await queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: 'y', sendAt: new Date(Date.now() - 1000) });
    await queue.runTick({ now: new Date() });
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh).toMatchObject({ tracked: true, withAppOpen: false, sentGroup: 'atencao', canReportShown: true });
  });

  test('aparelho antigo não relata "mostrado"', async () => {
    jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android' });
    await DeviceToken.create({ user: me._id, token: 't2', appVersion: 2 });
    const job = await queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: 'z', sendAt: new Date(Date.now() - 1000) });
    await queue.runTick({ now: new Date() });
    expect((await NotificationJob.findById(job._id).lean()).canReportShown).toBe(false);
  });
});
