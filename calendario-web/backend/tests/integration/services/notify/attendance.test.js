// O aviso "foi?" de compromisso comum (habito-tarefa, UC25) e a resposta
// guardada por compromisso, dia e pessoa (UC26).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const EventAttendance = require('../../../../src/models/EventAttendance');
const NotificationJob = require('../../../../src/models/NotificationJob');
const BotPending = require('../../../../src/models/BotPending');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');
const { makeActor } = require('../../../../src/services/actions/actor');
const { recordAttendance } = require('../../../../src/services/attendance');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-22'; // terça
const sp = (hhmm, day = DAY) => zonedDateTime(day, hhmm);

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  await EventAttendance.init();
});
afterAll(db.closeDatabase);

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  jest.restoreAllMocks();
  await db.clearDatabase();
});

const dentist = (extra = {}) =>
  Event.create({ title: 'Dentista', date: new Date(`${DAY}T00:00:00Z`), time: '15:00', creator: me._id, team: 'principal', ...extra });
const plan = (user = me) => queue.planDay({ user, dayKey: DAY, now: sp('00:10') });
const foiJobs = (user) => NotificationJob.find({ type: 'A.foi', ...(user ? { user: user._id } : {}) });

describe('A.foi (UC25)', () => {
  test('sai 1 hora depois do horário, para os dois, vale 3 horas e não toca no silêncio', async () => {
    const e = await dentist();
    await plan();
    await plan(partner);

    const jobs = await foiJobs();
    expect(jobs).toHaveLength(2);
    expect(jobs[0].sendAt.toISOString()).toBe(sp('16:00').toISOString());
    expect(jobs[0].expiresAt.toISOString()).toBe(sp('19:00').toISOString());
    expect(String(jobs[0].itemId)).toBe(String(e._id));
    expect(catalog.getType('A.foi').timed).toBe(false);
  });

  test('o aviso pergunta "foi?" com os botões Fui e Não fui', async () => {
    await dentist();
    await plan();
    await queue.runTick({ now: sp('16:00') });

    const [, notice] = deliverSpy.mock.calls[0];
    expect(notice.title).toBe('Dentista: foi?');
    expect(notice.body).toBe('Era às 15h.');
    expect(notice.buttons).toEqual([
      { code: 'done', label: 'Fui' },
      { code: 'no', label: 'Não fui' },
    ]);
  });

  test('só para a pessoa de onlyFor', async () => {
    await dentist({ onlyFor: partner._id });
    await plan();
    await plan(partner);
    expect(await foiJobs(me)).toHaveLength(0);
    expect(await foiJobs(partner)).toHaveLength(1);
  });

  test('sem hora, ou repetindo por dia ou por semana, não tem "foi?"', async () => {
    await dentist({ time: '' });
    await dentist({ title: 'Inglês', recurring: true, recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] }, date: new Date('2026-12-01T00:00:00Z') });
    await plan();
    expect(await foiJobs()).toHaveLength(0);
  });

  test('compromisso apagado cancela; hora mudada replaneja', async () => {
    const e = await dentist();
    await plan();
    await Event.updateOne({ _id: e._id }, { time: '17:00' });
    await queue.runTick({ now: sp('16:00') });
    expect((await foiJobs(me))[0].status).toBe('canceled');

    await plan();
    const pending = (await foiJobs(me)).find((j) => j.status === 'pending');
    expect(pending.sendAt.toISOString()).toBe(sp('18:00').toISOString());

    await Event.deleteOne({ _id: e._id });
    await queue.runTick({ now: sp('18:00') });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('dentro do silêncio não sai', async () => {
    await dentist({ time: '21:30' });
    await plan();
    await queue.runTick({ now: sp('22:30') });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('já respondido, não sai', async () => {
    const e = await dentist();
    await plan();
    await recordAttendance(makeActor({ userId: me._id, team: 'principal' }), { eventId: e._id, day: DAY, answer: 'fui' });
    await queue.runTick({ now: sp('16:00') });
    expect(deliverSpy).not.toHaveBeenCalled();
  });
});

describe('resposta do "foi?" (UC26)', () => {
  const actor = () => makeActor({ userId: me._id, team: 'principal' });

  test('"Fui" grava uma vez; responder de novo troca a resposta', async () => {
    const e = await dentist();

    await recordAttendance(actor(), { eventId: e._id, day: DAY, answer: 'fui' });
    await recordAttendance(actor(), { eventId: e._id, day: DAY, answer: 'nao-fui' });

    const all = await EventAttendance.find();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ day: DAY, answer: 'nao-fui', team: 'principal' });
    expect(String(all[0].user)).toBe(String(me._id));
  });

  test('ninguém responde por outro casal', async () => {
    const e = await dentist();
    const stranger = makeActor({ userId: me._id, team: 'outro' });
    await expect(recordAttendance(stranger, { eventId: e._id, day: DAY, answer: 'fui' })).rejects.toMatchObject({ status: 404 });
  });

  test('os botões do aviso gravam a resposta', async () => {
    const e = await dentist();
    await plan();
    const [job] = await foiJobs(me);
    const def = catalog.getType('A.foi');

    const yes = await def.onAction.done({ job, item: e, actor: actor() });
    expect(yes.message).toBe('Anotado: você foi.');
    expect((await EventAttendance.findOne()).answer).toBe('fui');

    const no = await def.onAction.no({ job, item: e, actor: actor(), now: sp('16:05') });
    expect(no.message).toBe('Anotado. Quer remarcar? Responda na conversa.');
    expect((await EventAttendance.findOne()).answer).toBe('nao-fui');
    expect(await BotPending.countDocuments({ user: me._id })).toBe(1);
  });
});
