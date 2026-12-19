// A passada diária do motor (medir-avisos, UC10 e UC11): registro de cada
// mudança, desfazer, não refazer por 28 dias e a fala semanal do robô.
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const BotMessage = require('../../../../src/models/BotMessage');
const NotificationJob = require('../../../../src/models/NotificationJob');
const NotifyAdjustment = require('../../../../src/models/NotifyAdjustment');
const DeviceToken = require('../../../../src/models/DeviceToken');
const tuning = require('../../../../src/services/notify/tuning');
const { tokenFor } = require('../../../helpers/authToken');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const { addDaysToKey, dayKeyFromDate, zonedDateTime } = require('../../../../src/utils/dayKey');

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

let me;
let partner;
let now;
let seq = 0;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  fixDayClock();
  now = new Date();
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  await Settings.create({ user: me._id });
});

afterEach(async () => {
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function sent(user, daysAgo, type, hhmm, reactAt = null) {
  seq++;
  const day = addDaysToKey(dayKeyFromDate(now), -daysAgo);
  const at = zonedDateTime(day, hhmm);
  return NotificationJob.create({
    team: 'principal', user: user._id, type, key: `p${seq}`, priority: 60, day,
    sendAt: at, expiresAt: new Date(at.getTime() + 60 * MIN), status: 'sent', sentAt: at,
    tracked: true, sentGroup: 'sistema', via: 'android',
    openedAt: reactAt ? zonedDateTime(day, reactAt) : null,
  });
}

// Duas semanas e meia de uso: o placar das 12h30 nunca é tocado; a pessoa
// reage perto das 13h30 a outro aviso.
async function ignoredScoreboard(user = me) {
  for (let d = 2; d <= 17; d++) {
    await sent(user, d, 'H.placar', '12:30');
    await sent(user, d, 'B.parcial', '13:30', '13:35');
  }
}

describe('passada diária (UC11)', () => {
  test('registra a mudança com o motivo em números', async () => {
    await ignoredScoreboard();
    const res = await tuning.runPass({ now });
    expect(res.changes).toBe(1);
    const [adj] = await NotifyAdjustment.find({ user: me._id }).lean();
    expect(adj).toMatchObject({ type: 'H.placar', kind: 'move', fromTime: '12:30', toTime: '13:00', delta: 30 });
    expect(adj.reason).toMatchObject({ measured: 16, reacted: 0, ignored: 16, bestTime: '13:30' });
    expect(tuning.passStatus()).toMatchObject({ changes: 1 });
  });

  test('chave "Ajustar sozinho" desligada: nada muda', async () => {
    await ignoredScoreboard();
    await Settings.updateOne({ user: me._id }, { notify: { autoTune: false, savedAt: new Date() } });
    await tuning.runPass({ now });
    expect(await NotifyAdjustment.countDocuments()).toBe(0);
  });

  test('app bloqueado no aparelho: nada muda', async () => {
    await ignoredScoreboard();
    await DeviceToken.create({ user: me._id, token: 't', notifyPermission: 'denied', stateAt: now });
    await tuning.runPass({ now });
    expect(await NotifyAdjustment.countDocuments()).toBe(0);
  });

  test('a passada seguinte na mesma semana não muda o mesmo tipo de novo', async () => {
    await ignoredScoreboard();
    await tuning.runPass({ now });
    await tuning.runPass({ now: new Date(now.getTime() + DAY) });
    expect(await NotifyAdjustment.countDocuments()).toBe(1);
  });

  test('desfazer devolve a hora anterior e o motor não refaz a mesma mudança por 28 dias', async () => {
    await ignoredScoreboard();
    await tuning.runPass({ now });
    const adj = await NotifyAdjustment.findOne({ user: me._id });
    expect((await tuning.activeFor(me._id, now)).shifts).toEqual({ 'H.placar': 30 });

    const res = await request(app)
      .post(`/api/settings/notify/adjustments/${adj._id}/undo`)
      .set('Authorization', `Bearer ${tokenFor(me)}`);
    expect(res.status).toBe(200);
    expect(res.body.undoneAt).toBeTruthy();
    expect((await tuning.activeFor(me._id, now)).shifts).toEqual({});

    await tuning.runPass({ now: new Date(now.getTime() + 8 * DAY) });
    expect(await NotifyAdjustment.countDocuments({ user: me._id })).toBe(1);
  });

  test('desfazer o descanso tira o tipo do descanso', async () => {
    const adj = await NotifyAdjustment.create({ team: 'principal', user: me._id, type: 'F.sugestao', kind: 'rest', restDays: 14, until: new Date(now.getTime() + 14 * DAY), reason: {} });
    expect((await tuning.activeFor(me._id, now)).resting).toEqual(['F.sugestao']);
    await tuning.undo({ userId: me._id, id: adj._id, now });
    expect((await tuning.activeFor(me._id, now)).resting).toEqual([]);
  });

  test('a lista e o desfazer são só da própria pessoa', async () => {
    const adj = await NotifyAdjustment.create({ team: 'principal', user: me._id, type: 'H.placar', kind: 'move', fromTime: '12:30', toTime: '13:00', delta: 30, reason: { measured: 12, reacted: 0 } });
    const mine = await request(app).get('/api/settings/notify/adjustments').set('Authorization', `Bearer ${tokenFor(me)}`);
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0]).toMatchObject({ id: String(adj._id), type: 'H.placar', label: 'Placar do meio-dia', kind: 'move', fromTime: '12:30', toTime: '13:00' });

    const theirs = await request(app).get('/api/settings/notify/adjustments').set('Authorization', `Bearer ${tokenFor(partner)}`);
    expect(theirs.body).toEqual([]);
    const undo = await request(app).post(`/api/settings/notify/adjustments/${adj._id}/undo`).set('Authorization', `Bearer ${tokenFor(partner)}`);
    expect(undo.status).toBe(404);
    expect((await NotifyAdjustment.findById(adj._id).lean()).undoneAt).toBeNull();
  });

  test('a fala do robô junta as mudanças da semana numa fala só, sem números', async () => {
    await NotifyAdjustment.create({ team: 'principal', user: me._id, type: 'H.placar', kind: 'move', fromTime: '12:30', toTime: '13:00', delta: 30, reason: { measured: 12, reacted: 0 } });
    await NotifyAdjustment.create({ team: 'principal', user: me._id, type: 'F.sugestao', kind: 'rest', restDays: 14, until: new Date(now.getTime() + 14 * DAY), reason: { measured: 11, ignored: 11 } });
    expect(await tuning.announceChanges({ now })).toBe(1);
    const msgs = await BotMessage.find({ team: 'principal' }).lean();
    expect(msgs).toHaveLength(1);
    expect(msgs[0].text).toBe('Victor, ajustei seus avisos: "Placar do meio-dia" agora sai às 13h; "Sugestão de filme" fica em descanso por 14 dias. Se não gostou, dá para desfazer em Configurações, Avisos.');

    // Mudança nova na mesma semana espera a semana seguinte.
    await NotifyAdjustment.create({ team: 'principal', user: me._id, type: 'H.previa', kind: 'move', fromTime: '20:30', toTime: '20:00', delta: -30, reason: {} });
    expect(await tuning.announceChanges({ now: new Date(now.getTime() + 3 * DAY) })).toBe(0);
    expect(await tuning.announceChanges({ now: new Date(now.getTime() + 8 * DAY) })).toBe(1);
    expect(await BotMessage.countDocuments()).toBe(2);
  });

  test('mudança já desfeita não entra na fala', async () => {
    await NotifyAdjustment.create({ team: 'principal', user: me._id, type: 'H.placar', kind: 'move', toTime: '13:00', delta: 30, reason: {}, undoneAt: now });
    expect(await tuning.announceChanges({ now })).toBe(0);
  });

  test('a rota de saúde mostra a última passada do motor', async () => {
    await tuning.runPass({ now });
    const res = await request(app).get('/api/health');
    expect(res.body.notifyTuning).toMatchObject({ at: now.toISOString() });
  });
});
