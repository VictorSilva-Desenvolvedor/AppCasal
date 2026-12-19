// Resumo diário e limpeza (medir-avisos, UC6): soma por pessoa, dia, tipo,
// hora e origem do texto; aviso com mais de 90 dias some depois de entrar no
// resumo.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const NotificationJob = require('../../../../src/models/NotificationJob');
const NotifyDailyStat = require('../../../../src/models/NotifyDailyStat');
const stats = require('../../../../src/services/notify/dailyStats');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const NOW = new Date('2026-12-18T15:00:00Z');

let me;
let partner;
let seq = 0;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  await NotifyDailyStat.init();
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

function sent(user, day, hhmm, extra = {}) {
  seq++;
  const at = zonedDateTime(day, hhmm);
  return NotificationJob.create({
    team: 'principal',
    user: user._id,
    type: 'H.placar',
    key: `k${seq}`,
    priority: 60,
    sendAt: at,
    expiresAt: new Date(at.getTime() + 30 * MIN),
    status: 'sent',
    sentAt: at,
    tracked: true,
    sentGroup: 'sistema',
    ...extra,
  });
}

describe('resumo diário (UC6)', () => {
  test('soma por pessoa, tipo e hora, separando a origem do texto', async () => {
    await sent(me, '2026-12-17', '12:30', { openedAt: zonedDateTime('2026-12-17', '12:35') });
    await sent(me, '2026-12-17', '12:40');
    await sent(me, '2026-12-17', '12:50', { bodySource: 'ai' });
    await sent(me, '2026-12-17', '20:30', { type: 'H.previa' });
    await sent(partner, '2026-12-17', '12:30');
    // Outro dia e aviso que não saiu ficam fora.
    await sent(me, '2026-12-16', '12:30');
    await NotificationJob.create({ team: 'principal', user: me._id, type: 'H.placar', key: 'c', priority: 60, sendAt: zonedDateTime('2026-12-17', '12:00'), expiresAt: NOW, status: 'canceled' });

    await stats.summarizeDay({ dayKey: '2026-12-17', now: NOW });

    const rows = await NotifyDailyStat.find({ user: me._id }).lean();
    const placarFixed = rows.find((r) => r.type === 'H.placar' && r.bodySource === 'fixed');
    expect(placarFixed).toMatchObject({ day: '2026-12-17', hour: 12, sent: 2, reacted: 1, ignored: 1 });
    expect(rows.find((r) => r.type === 'H.placar' && r.bodySource === 'ai')).toMatchObject({ sent: 1, ignored: 1 });
    expect(rows.find((r) => r.type === 'H.previa')).toMatchObject({ hour: 20, sent: 1 });
    expect(rows).toHaveLength(3);
    expect(await NotifyDailyStat.countDocuments({ user: partner._id })).toBe(1);
  });

  test('rodar de novo não duplica e atualiza as contas', async () => {
    const job = await sent(me, '2026-12-17', '12:30');
    await stats.summarizeDay({ dayKey: '2026-12-17', now: NOW });
    await NotificationJob.updateOne({ _id: job._id }, { doneAfterAt: zonedDateTime('2026-12-17', '12:50') });
    await stats.summarizeDay({ dayKey: '2026-12-17', now: NOW });
    const rows = await NotifyDailyStat.find({ user: me._id }).lean();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sent: 1, reacted: 1, ignored: 0 });
  });

  test('aviso com mais de 90 dias some depois de entrar no resumo', async () => {
    const old = new Date(NOW.getTime() - 91 * DAY);
    const oldDay = require('../../../../src/utils/dayKey').dayKeyFromDate(old);
    await sent(me, oldDay, '12:30');
    await NotificationJob.create({ team: 'principal', user: me._id, type: 'H.placar', key: 'velho-cancelado', priority: 60, sendAt: old, expiresAt: old, status: 'canceled' });
    const recent = await sent(me, '2026-12-17', '12:30');

    const res = await stats.cleanup({ now: NOW });
    expect(res.deleted).toBe(2);
    expect(await NotificationJob.countDocuments()).toBe(1);
    expect(await NotificationJob.exists({ _id: recent._id })).toBeTruthy();
    expect(await NotifyDailyStat.findOne({ user: me._id, day: oldDay }).lean()).toMatchObject({ sent: 1 });
  });
});
