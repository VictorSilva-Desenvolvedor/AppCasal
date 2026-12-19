// A linha da IA na hora do envio (texto-por-ia, UC9) e o refazer quando algo
// muda (UC10). IA de mentira; a entrega é observada, não enviada.
const db = require('../../../../helpers/db');
const User = require('../../../../../src/models/User');
const Habit = require('../../../../../src/models/Habit');
const HabitCheckin = require('../../../../../src/models/HabitCheckin');
const Event = require('../../../../../src/models/Event');
const EmotionEntry = require('../../../../../src/models/EmotionEntry');
const Settings = require('../../../../../src/models/Settings');
const NotificationJob = require('../../../../../src/models/NotificationJob');
const queue = require('../../../../../src/services/notify/queue');
const notify = require('../../../../../src/services/notify/deliver');
const batch = require('../../../../../src/services/notify/text/batch');
const { partnerDid } = require('../../../../../src/services/notify/partnerActivity');
const { useFakeNotifyAi, notifyAiWrites, notifyAiFails } = require('../../../../helpers/fakeNotifyAi');
const { zonedDateTime } = require('../../../../../src/utils/dayKey');

const DAY = '2026-12-18';
const sp = (hhmm) => zonedDateTime(DAY, hhmm);

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
useFakeNotifyAi();

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  await batch.idle();
  await db.clearDatabase();
});

const LINES = ['Vai lá, que hoje conta.', 'Separa a roupa e segue o plano.', 'Respira e chega com calma.', 'Dá para encaixar antes do jantar.'];
const distinct = (notices) => Object.fromEntries(notices.map((n, i) => [n.id, [LINES[i % LINES.length]]]));
const sentBodies = () => deliverSpy.mock.calls.map(([, n]) => n);
const createEvent = (time = '15:00') =>
  Event.create({ title: 'Dentista', date: new Date(`${DAY}T00:00:00Z`), time, creator: me._id, team: 'principal' });

describe('na hora do envio (UC9)', () => {
  test('fatos iguais: sai a linha da IA e a origem "ai"', async () => {
    await createEvent();
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    notifyAiWrites(distinct);
    await batch.writeForUser({ user: me, now: sp('06:30'), kind: 'morning' });
    const job = await NotificationJob.findOne({ type: 'A.1h', user: me._id });

    await queue.runTick({ now: sp('14:00') });
    const [sent] = sentBodies();
    expect(sent).toMatchObject({ title: 'Dentista às 15h, em 1 hora', body: job.aiLine });
    expect(await NotificationJob.findById(job._id)).toMatchObject({ status: 'sent', bodySource: 'ai', body: job.aiLine, aiReason: '' });
  });

  test('fatos diferentes (o par marcou o hábito depois do lote): sai o texto fixo e a origem "fixed"', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', reminderTime: '18:00', createdBy: me._id, team: 'principal' });
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    notifyAiWrites(distinct);
    await batch.writeForUser({ user: me, now: sp('06:30'), kind: 'morning' });
    const before = await NotificationJob.findOne({ type: 'B.na-hora', user: me._id });
    expect(before.aiLine).toBeTruthy();

    await HabitCheckin.create({ habit: habit._id, user: partner._id, day: DAY, team: 'principal' });
    await queue.runTick({ now: sp('18:00') });
    const [sent] = sentBodies();
    expect(sent.title).toBe('Hora de Academia');
    expect(sent.body).not.toBe(before.aiLine);
    expect(await NotificationJob.findById(before._id)).toMatchObject({ bodySource: 'fixed', aiReason: 'stale' });
  });

  test('aviso sem linha sai na hora com o fixo e guarda o motivo', async () => {
    await createEvent();
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    notifyAiFails('timeout');
    await batch.writeForUser({ user: me, now: sp('06:30'), kind: 'morning' });
    await queue.runTick({ now: sp('14:00') });
    expect(sentBodies()).toHaveLength(1);
    expect(await NotificationJob.findOne({ type: 'A.1h', user: me._id })).toMatchObject({ status: 'sent', bodySource: 'fixed', aiReason: 'timeout' });
  });
});

describe('refazer quando algo muda (UC10)', () => {
  test('compromisso remarcado: a linha velha não sai; o lote pequeno escreve outra com a hora nova', async () => {
    const event = await createEvent('15:00');
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    notifyAiWrites((notices) => Object.fromEntries(notices.map((n) => [n.id, [`Às ${n.facts.time}, sem correria.`]])));
    await batch.writeForUser({ user: me, now: sp('06:30'), kind: 'morning' });

    await Event.updateOne({ _id: event._id }, { $set: { time: '16:00' } });
    await queue.itemChanged({ team: 'principal', itemType: 'Event', itemId: event._id, change: 'updated', now: sp('13:30') });
    const spy = notifyAiWrites((notices) => Object.fromEntries(notices.map((n) => [n.id, [`Às ${n.facts.time}, sem correria.`]])));
    const refresh = await batch.writeForUser({ user: me, now: sp('13:30'), kind: 'refresh' });
    expect(refresh.calls).toBe(1);
    const { notices } = JSON.parse(spy.mock.calls.at(-1)[0].prompt.user);
    expect(notices.map((n) => n.title)).toContain('Dentista às 16h, em 1 hora');

    for (const t of ['14:00', '15:00', '15:45', '16:00']) await queue.runTick({ now: sp(t) });
    // O replanejamento do casal também criou os da Maria: ficam de fora.
    const sent = deliverSpy.mock.calls.filter(([u]) => String(u) === String(me._id)).map(([, n]) => n);
    expect(sent.map((n) => n.title)).toEqual(['Dentista às 16h, em 1 hora', 'Dentista às 16h, em 15 minutos', 'Dentista às 16h: é agora']);
    for (const n of sent) expect(`${n.title} ${n.body}`).not.toMatch(/15h/);
    expect(sent[0].body).toBe('Às 16h, sem correria.');
  });

  test('sem nada mudado, o lote pequeno não chama a IA', async () => {
    await createEvent();
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    const spy = notifyAiWrites(distinct);
    await batch.writeForUser({ user: me, now: sp('06:30'), kind: 'morning' });
    expect((await batch.writeForUser({ user: me, now: sp('12:00'), kind: 'refresh' })).calls).toBe(0);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('humor do par: aviso imediato', () => {
  async function partnerFeels(emotion, reasons = ['trabalho']) {
    const entry = await EmotionEntry.create({ user: partner._id, day: DAY, period: 'tarde', emotion, intensity: 3, reasons, note: 'segredo', team: 'principal' });
    await partnerDid(
      { actorId: partner._id, kind: 'emotion', itemType: 'EmotionEntry', itemId: entry._id, key: `${entry._id}:${emotion}`, tag: `E.humor:${entry._id}`, basis: { emotion } },
      { now: sp('15:00') }
    );
    await batch.idle();
    return entry;
  }

  test('a IA concorda o gênero; o motivo entra depois, pelo servidor; nota e motivo não vão para a IA', async () => {
    const spy = notifyAiWrites((notices) => ({ [notices[0].id]: ['A Maria está cansada nesta tarde.'] }));
    await partnerFeels('cansado');
    expect(spy).toHaveBeenCalledTimes(1);
    const sentToAi = spy.mock.calls[0][0].prompt.user;
    expect(sentToAi).toContain('"emotion":"cansado"');
    expect(sentToAi).not.toMatch(/segredo|trabalho/i);

    await queue.runTick({ now: sp('15:02') });
    const [sent] = sentBodies();
    expect(sent).toMatchObject({ title: 'Humor da Maria nesta tarde', body: 'A Maria está cansada nesta tarde. Motivo: trabalho.' });
  });

  test('emoção difícil pedida em brincalhão vai como carinhoso', async () => {
    await Settings.create({ user: me._id, notify: { tone: 'brincalhao', savedAt: new Date() } });
    const spy = notifyAiWrites((notices) => ({ [notices[0].id]: ['A Maria está triste nesta tarde.'] }));
    await partnerFeels('triste');
    const { notices } = JSON.parse(spy.mock.calls[0][0].prompt.user);
    expect(notices[0].tone).toBe('carinhoso');
  });

  test('IA fora do ar: o aviso sai no horário com a frase neutra', async () => {
    notifyAiFails('http-503');
    await partnerFeels('cansado');
    await queue.runTick({ now: sp('15:02') });
    const [sent] = sentBodies();
    expect(sent.title).toBe('Humor da Maria nesta tarde');
    expect(sent.body).toContain('Cansado · trabalho');
  });
});
