// Lazer (catalogo-completo, UC15): sugestão de sexta e sábado, notas e item
// parado em andamento.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const WatchlistRating = require('../../../../src/models/WatchlistRating');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { watchedNow } = require('../../../../src/services/notify/sources/leisure');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  jest.restoreAllMocks();
  await db.clearDatabase();
});

const at = (day, hhmm) => zonedDateTime(day, hhmm);
const item = (title, extra = {}) => WatchlistItem.create({ title, type: 'filme', creator: me._id, team: 'principal', ...extra });
const sentTo = (user, prefix = 'F.') =>
  deliverSpy.mock.calls.filter(([u, n]) => String(u._id || u) === String(user._id) && n.type.startsWith(prefix)).map(([, n]) => n);
const planSend = async (user, day, hhmm) => {
  await queue.planDay({ user, dayKey: day, now: at(day, '00:10') });
  await queue.runTick({ now: at(day, hhmm) });
};
const rate = async (user, it, hearts, when) => {
  const r = await WatchlistRating.create({ item: it._id, user: user._id, hearts, team: 'principal' });
  await WatchlistRating.collection.updateOne({ _id: r._id }, { $set: { createdAt: when } });
};

describe('F.sugestao (UC15)', () => {
  test('sexta 19h; no sábado o mesmo item não volta', async () => {
    const duna = await item('Duna', { duration: '2h35' });
    await planSend(me, '2026-12-18', '19:00');
    const [fri] = sentTo(me);
    expect(fri).toMatchObject({ type: 'F.sugestao', title: 'Hoje dá tempo: Duna', soundGroup: 'sistema' });
    expect(fri.body).toMatch(/^2h35, na lista desde /);

    deliverSpy.mockClear();
    await planSend(me, '2026-12-19', '19:00');
    expect(sentTo(me)).toHaveLength(0);

    await item('Interestelar');
    await NotificationJob.deleteMany({ status: { $ne: 'sent' } });
    await planSend(me, '2026-12-19', '19:00');
    expect(sentTo(me).map((n) => n.title)).toEqual(['Hoje dá tempo: Interestelar']);
    expect(String(duna._id)).not.toBe(String((await NotificationJob.findOne({ type: 'F.sugestao', day: '2026-12-19' })).itemId));
  });

  test('com compromisso depois das 18h, nada', async () => {
    await item('Duna');
    await Event.create({ title: 'Jantar', date: at('2026-12-18', '20:00'), time: '20:00', creator: me._id, team: 'principal' });
    await planSend(me, '2026-12-18', '19:00');
    expect(sentTo(me)).toHaveLength(0);
  });

  test('nos outros dias, nada', async () => {
    await item('Duna');
    await planSend(me, '2026-12-17', '19:00');
    expect(sentTo(me)).toHaveLength(0);
  });
});

describe('notas', () => {
  test('falta a sua nota: 1h depois da nota do par; some quando a pessoa avalia', async () => {
    const duna = await item('Duna', { status: 'visto_ouvido' });
    await rate(partner, duna, 4, at('2026-12-18', '20:00'));
    await planSend(me, '2026-12-18', '21:00');
    expect(sentTo(me)).toEqual([expect.objectContaining({ type: 'F.falta-nota', title: 'Falta a sua nota para Duna', body: 'Clara já deu a nota.' })]);

    deliverSpy.mockClear();
    await NotificationJob.deleteMany({});
    await queue.planDay({ user: me, dayKey: '2026-12-18', now: at('2026-12-18', '00:10') });
    await rate(me, duna, 5, at('2026-12-18', '20:30'));
    await queue.runTick({ now: at('2026-12-18', '21:00') });
    expect(sentTo(me)).toHaveLength(0);
  });

  test('a segunda nota avisa quem avaliou primeiro, com as duas', async () => {
    const duna = await item('Duna', { status: 'visto_ouvido' });
    await rate(me, duna, 5, at('2026-12-18', '20:00'));
    await rate(partner, duna, 3, at('2026-12-18', '20:30'));
    await planSend(me, '2026-12-18', '20:40');
    expect(sentTo(me)).toEqual([expect.objectContaining({ type: 'F.notas-dos-dois', title: 'Duna: você 5, Clara 3 corações' })]);
  });

  test('visto sem nota: 20h do dia seguinte, para os dois; some com uma nota', async () => {
    const duna = await item('Duna', { status: 'visto_ouvido' });
    await watchedNow(duna, { now: at('2026-12-17', '22:00') });
    await queue.runTick({ now: at('2026-12-18', '20:00') });
    expect(sentTo(me)).toEqual([expect.objectContaining({ type: 'F.visto-sem-nota', title: 'Vocês viram Duna', body: 'Qual a sua nota?' })]);
    expect(sentTo(partner)).toHaveLength(1);

    deliverSpy.mockClear();
    await NotificationJob.deleteMany({});
    await watchedNow(duna, { now: at('2026-12-17', '22:00') });
    await rate(partner, duna, 4, at('2026-12-18', '10:00'));
    await queue.runTick({ now: at('2026-12-18', '20:00') });
    expect(sentTo(me, 'F.visto')).toHaveLength(0);
  });
});
