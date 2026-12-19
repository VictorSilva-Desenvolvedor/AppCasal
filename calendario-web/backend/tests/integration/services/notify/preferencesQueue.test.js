// A fila obedece às preferências ao planejar e ao enviar; mudar a preferência
// vale para o que já estava na fila (ajustes-de-avisos, UC5).
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');
const preferences = require('../../../../src/services/notify/preferences');
const { tokenFor } = require('../../../helpers/authToken');
const { dayKeyFromDate } = require('../../../../src/utils/dayKey');

const HOUR = 60 * 60 * 1000;

// Um aviso por pessoa, uma hora depois de planejar.
const PLAN_TYPE = {
  code: 'C.teste-prefs',
  family: 'C',
  level: 'medio',
  label: 'Teste',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.routine,
  validityMs: 24 * HOUR,
  build: () => ({ title: 'Teste', body: 'Corpo' }),
  planDay: async ({ user, now }) => [{ key: `C.teste-prefs:${user._id}`, sendAt: new Date(now.getTime() + HOUR) }],
};

let me;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  catalog.defineType(PLAN_TYPE);
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});

afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  catalog.removeType(PLAN_TYPE.code);
  await db.closeDatabase();
});

const saveNotify = (notifyPatch) => Settings.create({ user: me._id, notify: { ...preferences.applyPatch(preferences.defaults(), notifyPatch), savedAt: new Date() } });
const mine = () => NotificationJob.findOne({ user: me._id, type: PLAN_TYPE.code }).lean();
const put = (body) => request(app).put('/api/settings').set('Authorization', `Bearer ${tokenFor(me)}`).send(body);

describe('UC5: ao planejar o dia', () => {
  test('família desligada não cria o aviso', async () => {
    await saveNotify({ families: { C: false } });
    await queue.planDay({ user: me });
    expect(await mine()).toBeNull();
  });

  test('tipo desligado não cria o aviso', async () => {
    await saveNotify({ mutedTypes: [] });
    await Settings.updateOne({ user: me._id }, { $set: { 'notify.mutedTypes': ['C.teste-prefs'] } });
    await queue.planDay({ user: me });
    expect(await mine()).toBeNull();
  });

  test('nível mais leve não cria o aviso', async () => {
    await saveNotify({ level: 'essencial' });
    await queue.planDay({ user: me });
    expect(await mine()).toBeNull();
  });

  test('no padrão, cria', async () => {
    await queue.planDay({ user: me });
    expect(await mine()).toMatchObject({ status: 'pending' });
  });
});

describe('UC5: na hora de enviar', () => {
  test('aviso já na fila é cancelado se a família foi desligada depois', async () => {
    const now = new Date();
    await queue.planDay({ user: me, now });
    await saveNotify({ families: { C: false } });
    await queue.runTick({ now: new Date(now.getTime() + HOUR + 1000) });
    expect(deliverSpy).not.toHaveBeenCalled();
    expect(await mine()).toMatchObject({ status: 'canceled', reason: 'muted' });
  });
});

describe('UC5: mudar a preferência vale na hora', () => {
  test('desligar a família cancela o pendente; religar recria', async () => {
    await queue.planDay({ user: me });
    expect((await put({ notify: { families: { C: false } } })).status).toBe(200);
    expect(await mine()).toMatchObject({ status: 'canceled', reason: 'muted' });

    expect((await put({ notify: { families: { C: true } } })).status).toBe(200);
    expect(await mine()).toMatchObject({ status: 'pending' });
  });

  test('o que não foi desligado continua pendente', async () => {
    await queue.planDay({ user: me });
    await put({ notify: { families: { F: false } } });
    expect(await mine()).toMatchObject({ status: 'pending' });
  });
});

describe('UC5: dia parado só completa o dia no nível Completo', () => {
  test('no Médio, o planejador não liga as fontes leves', async () => {
    const planner = require('../../../../src/services/notify/planner');
    await saveNotify({ level: 'medio' });
    const plan = await planner.balanceDay({ user: me, dayKey: dayKeyFromDate(new Date()), now: new Date() });
    expect(plan.added).toEqual([]);
    expect(plan.ungroup).toBe(false);
  });
});
