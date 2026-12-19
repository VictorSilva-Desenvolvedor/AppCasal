// Placar do meio-dia e prévia de amanhã (catalogo-completo, UC18).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const TaskItem = require('../../../../src/models/TaskItem');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-17'; // quinta
const TOMORROW = '2026-12-18';
const sp = (hhmm, day = DAY) => zonedDateTime(day, hhmm);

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
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

let order = 0;
const task = (title, belongsTo, extra = {}) =>
  TaskItem.create({ title, kind: 'diaria', period: 'tarde', belongsTo, createdBy: belongsTo, team: 'principal', order: order++, ...extra });
const habit = (name, owner, extra = {}) =>
  Habit.create({ name, type: 'individual', owner, createdBy: owner, team: 'principal', reminderTime: '23:00', ...extra });
const sentOf = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([, n]) => n);

describe('H.placar (UC18)', () => {
  test('12h30: você e o par, feitas de totais, e o que falta', async () => {
    await habit('Academia', me._id);
    const leitura = await habit('Leitura', me._id);
    await HabitCheckin.create({ habit: leitura._id, user: me._id, day: DAY, team: 'principal' });
    await task('Lavar louça', me._id, { completed: true, period: 'manha' });
    await task('Mercado', me._id);
    await task('Regar', me._id);
    await task('Arrumar', partner._id, { completed: true });

    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    const [job] = await NotificationJob.find({ type: 'H.placar', user: me._id });
    expect(job.sendAt.toISOString()).toBe(sp('12:30').toISOString());
    await queue.runTick({ now: sp('12:30') });
    expect(sentOf('H.placar')[0]).toMatchObject({
      title: 'Meio do dia: você 2 de 5, Maria 1 de 1',
      body: 'Faltam Academia e 2 da tarde.',
      soundGroup: 'sistema',
    });
  });

  test('nada planejado para hoje: não sai', async () => {
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    expect(await NotificationJob.countDocuments({ type: 'H.placar', user: me._id })).toBe(0);
  });
});

describe('H.previa (UC18)', () => {
  test('20h30: compromissos, contas e tarefas da manhã de amanhã', async () => {
    await Event.create({ title: 'Dentista', time: '09:00', date: new Date(`${TOMORROW}T00:00:00Z`), creator: me._id, team: 'principal' });
    await Event.create({ title: 'Psicólogo', time: '15:00', date: new Date(`${TOMORROW}T00:00:00Z`), creator: me._id, team: 'principal' });
    await FinanceEntry.create({ type: 'despesa', description: 'Internet', amount: 99, date: new Date(`${TOMORROW}T00:00:00.000Z`), paidBy: me._id, creator: me._id, team: 'principal' });
    await task('Arrumar cama', me._id, { period: 'manha' });
    await task('Café', me._id, { period: 'manha', completed: true });

    await queue.planDay({ user: me, dayKey: DAY, now: sp('20:00') });
    // Nenhum aviso de véspera saiu hoje (cancelados): as linhas ficam.
    await NotificationJob.updateMany({ type: { $ne: 'H.previa' } }, { $set: { status: 'canceled' } });
    const [prev] = await NotificationJob.find({ type: 'H.previa', user: me._id });
    expect(prev.sendAt.toISOString()).toBe(sp('20:30').toISOString());

    await queue.runTick({ now: sp('20:30') });
    expect(sentOf('H.previa')[0]).toMatchObject({ title: 'Amanhã: Dentista às 9h e mais 1', body: '2 tarefas de manhã; Internet vence.' });
  });

  test('linha já dita hoje por outro aviso sai da prévia; sem linha, não sai', async () => {
    const dentista = await Event.create({ title: 'Dentista', time: '09:00', date: new Date(`${TOMORROW}T00:00:00Z`), creator: me._id, team: 'principal' });
    await queue.planDay({ user: me, dayKey: DAY, now: sp('20:00') });
    await NotificationJob.updateMany({ type: { $ne: 'H.previa' } }, { $set: { status: 'canceled' } });
    // A véspera do Dentista saiu às 19h.
    await NotificationJob.create({
      team: 'principal', user: me._id, type: 'A.vespera', itemType: 'Event', itemId: dentista._id, day: TOMORROW,
      sendAt: sp('19:00'), expiresAt: sp('21:00'), key: 'vespera-dentista', priority: 50, status: 'sent', sentAt: sp('19:00'),
    });
    await queue.runTick({ now: sp('20:30') });
    expect(sentOf('H.previa')).toHaveLength(0);
    expect((await NotificationJob.findOne({ type: 'H.previa' })).status).toBe('canceled');
  });
});
