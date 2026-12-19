// Estado do aparelho (medir-avisos, UC5): o app relata se as notificações
// estão liberadas e quais grupos de som a pessoa calou no Android.
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const DeviceToken = require('../../../src/models/DeviceToken');
const { deviceStateFor } = require('../../../src/services/notify/deviceState');
const { tokenFor } = require('../../helpers/authToken');

let me;
let partner;

beforeAll(async () => {
  await db.connect();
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

const send = (body, user = me) =>
  request(app).post('/api/push/device-state').set('Authorization', `Bearer ${tokenFor(user)}`).send(body);

describe('estado do aparelho (UC5)', () => {
  test('grava a permissão e os grupos calados no aparelho da pessoa', async () => {
    await DeviceToken.create({ user: me._id, token: 'tok-1', appVersion: 3 });
    const res = await send({ token: 'tok-1', permission: 'granted', mutedGroups: ['sistema'] });
    expect(res.status).toBe(200);
    const device = await DeviceToken.findOne({ token: 'tok-1' }).lean();
    expect(device).toMatchObject({ notifyPermission: 'granted', mutedGroups: ['sistema'] });
    expect(device.stateAt).toBeInstanceOf(Date);
  });

  test('aparelho com o app bloqueado e grupo calado aparecem na leitura por pessoa', async () => {
    await DeviceToken.create({ user: me._id, token: 'tok-1' });
    await send({ token: 'tok-1', permission: 'granted', mutedGroups: ['sistema', 'conversa'] });
    expect(await deviceStateFor(me._id)).toMatchObject({ blocked: false, mutedGroups: ['conversa', 'sistema'] });

    await send({ token: 'tok-1', permission: 'denied', mutedGroups: [] });
    expect(await deviceStateFor(me._id)).toMatchObject({ blocked: true, mutedGroups: [] });
  });

  test('um aparelho liberado basta para não estar bloqueado', async () => {
    await DeviceToken.create({ user: me._id, token: 'tok-1' });
    await DeviceToken.create({ user: me._id, token: 'tok-2' });
    await send({ token: 'tok-1', permission: 'denied' });
    await send({ token: 'tok-2', permission: 'granted' });
    expect((await deviceStateFor(me._id)).blocked).toBe(false);
  });

  test('sem relato: não sei (nem bloqueado, nem grupo calado)', async () => {
    await DeviceToken.create({ user: me._id, token: 'tok-1' });
    expect(await deviceStateFor(me._id)).toEqual({ blocked: false, mutedGroups: [], reportedAt: null });
  });

  test('o estado de um aparelho não vale para o outro da pessoa', async () => {
    await DeviceToken.create({ user: partner._id, token: 'tok-p' });
    const res = await send({ token: 'tok-p', permission: 'denied' });
    expect(res.status).toBe(404);
    expect((await DeviceToken.findOne({ token: 'tok-p' }).lean()).notifyPermission).toBeNull();
  });

  test('valores desconhecidos: 400', async () => {
    await DeviceToken.create({ user: me._id, token: 'tok-1' });
    expect((await send({ token: 'tok-1', permission: 'talvez' })).status).toBe(400);
    expect((await send({ token: 'tok-1', permission: 'granted', mutedGroups: ['barulho'] })).status).toBe(400);
    expect((await send({ permission: 'granted' })).status).toBe(400);
  });

  test('o registro do aparelho não apaga o estado relatado', async () => {
    await DeviceToken.create({ user: me._id, token: 'tok-1' });
    await send({ token: 'tok-1', permission: 'granted', mutedGroups: ['sistema'] });
    await request(app).post('/api/push/device-token').set('Authorization', `Bearer ${tokenFor(me)}`).send({ token: 'tok-1', appVersion: 3 });
    expect((await DeviceToken.findOne({ token: 'tok-1' }).lean()).mutedGroups).toEqual(['sistema']);
  });

  test('a página de configurações traz o estado do aparelho', async () => {
    await DeviceToken.create({ user: me._id, token: 'tok-1' });
    await send({ token: 'tok-1', permission: 'granted', mutedGroups: ['sistema'] });
    const res = await request(app).get('/api/settings').set('Authorization', `Bearer ${tokenFor(me)}`);
    expect(res.body.deviceState).toMatchObject({ blocked: false, mutedGroups: ['sistema'] });
  });
});
