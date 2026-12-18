// Resumos, família H (avisos-essenciais, UC9, UC10).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { buildMorningSummary, buildNightSummary } = require('../../../../src/services/notify/summaries');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-17';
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

const event = (title, time, extra = {}) =>
  Event.create({ title, time, date: new Date(`${DAY}T00:00:00Z`), creator: me._id, team: 'principal', ...extra });
const habit = (name, extra = {}) =>
  Habit.create({ name, type: 'individual', owner: me._id, reminderTime: '23:00', createdBy: me._id, team: 'principal', ...extra });
let order = 0;
const task = (title, extra = {}) =>
  TaskItem.create({ title, kind: 'diaria', period: 'manha', belongsTo: me._id, createdBy: me._id, team: 'principal', order: order++, ...extra });
const sentOf = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([, n]) => n);

describe('resumo da manhã (UC9)', () => {
  test('números e linhas vêm do banco, em linhas separadas com o assunto', async () => {
    await event('Psicólogo', '15:00');
    await event('Dentista', '09:00');
    await event('Do outro', '10:00', { onlyFor: partner._id });
    await habit('Academia');
    await habit('Leitura');
    await task('Lavar louça');
    await task('Regar plantas', { period: 'tarde' });
    await task('Feita', { completed: true });
    await task('Avulsa', { kind: 'unica', period: 'dia-todo' });

    const summary = await buildMorningSummary({ user: me, dayKey: DAY });
    expect(summary.counts).toEqual({ events: 2, habits: 2, tasks: 2, routines: 0 });
    expect(summary.title).toBe('Hoje: 2 compromissos, 2 hábitos, 2 tarefas');
    expect(summary.lines).toEqual([
      { subject: 'events', text: '9h Dentista · 15h Psicólogo' },
      { subject: 'habits', text: 'Academia e Leitura' },
      { subject: 'tasks', text: 'Lavar louça e Regar plantas' },
    ]);
    expect(summary.body).toBe('9h Dentista · 15h Psicólogo.');
  });

  test('sai às 7h, valendo até 11h, em silêncio', async () => {
    await task('Lavar louça');
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    const [job] = await NotificationJob.find({ type: 'H.manha', user: me._id });
    expect(job.sendAt.toISOString()).toBe(sp('07:00').toISOString());
    expect(job.expiresAt.toISOString()).toBe(sp('11:00').toISOString());
    await queue.runTick({ now: sp('07:00') });
    expect(sentOf('H.manha')[0]).toMatchObject({ title: 'Hoje: 1 tarefa', body: 'Lavar louça.', soundGroup: 'sistema' });
  });

  test('sem nada no dia, não sai', async () => {
    expect(await buildMorningSummary({ user: me, dayKey: DAY })).toBeNull();
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    expect(await NotificationJob.countDocuments({ type: 'H.manha' })).toBe(0);
  });

  test('compromisso sem hora entra depois dos com hora', async () => {
    await event('Folga', '');
    await event('Dentista', '09:00');
    const summary = await buildMorningSummary({ user: me, dayKey: DAY });
    expect(summary.title).toBe('Hoje: 2 compromissos');
    expect(summary.body).toBe('9h Dentista · Folga.');
  });
});

describe('fechamento do dia (UC10)', () => {
  test('feitos e total de tarefas e hábitos, e o que ficou aberto', async () => {
    const a = await habit('Academia');
    await habit('Leitura');
    await HabitCheckin.create({ habit: a._id, user: me._id, day: DAY, team: 'principal' });
    await task('Lavar louça', { completed: true });
    await task('Regar plantas');
    const summary = await buildNightSummary({ user: me, dayKey: DAY });
    expect(summary.title).toBe('Hoje: 1 de 2 tarefas, 1 de 2 hábitos');
    expect(summary.body).toBe('Ficou aberto: Regar plantas e Leitura.');
  });

  test('tudo feito', async () => {
    await task('Lavar louça', { completed: true });
    const summary = await buildNightSummary({ user: me, dayKey: DAY });
    expect(summary).toMatchObject({ title: 'Hoje: 1 de 1 tarefa', body: 'Tudo feito.' });
  });

  test('sai às 21h45, valendo até 23h30; sem nada no dia, não sai', async () => {
    await queue.planDay({ user: partner, dayKey: DAY, now: sp('00:10') });
    expect(await NotificationJob.countDocuments({ type: 'H.fechamento' })).toBe(0);
    await task('Lavar louça');
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    const [job] = await NotificationJob.find({ type: 'H.fechamento' });
    expect(job.sendAt.toISOString()).toBe(sp('21:45').toISOString());
    expect(job.expiresAt.toISOString()).toBe(sp('23:30').toISOString());
    await queue.runTick({ now: sp('21:45') });
    expect(sentOf('H.fechamento')[0]).toMatchObject({ title: 'Hoje: 0 de 1 tarefa', body: 'Ficou aberto: Lavar louça.' });
  });
});
