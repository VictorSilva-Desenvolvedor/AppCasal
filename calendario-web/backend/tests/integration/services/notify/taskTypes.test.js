// Avisos de tarefa, família C (avisos-essenciais, UC8, UC14).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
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

let order = 0;
const task = (title, extra = {}) =>
  TaskItem.create({
    title,
    kind: 'diaria',
    period: 'manha',
    belongsTo: me._id,
    createdBy: me._id,
    team: 'principal',
    order: order++,
    ...extra,
  });
const plan = (user = me, now = sp('00:10')) => queue.planDay({ user, dayKey: DAY, now });
const sentOf = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([u, n]) => ({ to: String(u), ...n }));

describe('C.abre-periodo (UC8)', () => {
  test('número e títulos das pendentes daquela pessoa e período, em ordem', async () => {
    for (const t of ['Lavar louça', 'Regar plantas', 'Arrumar cama', 'Tirar lixo']) await task(t);
    await task('Feita', { completed: true });
    await task('Da tarde', { period: 'tarde' });
    await task('Da Maria', { belongsTo: partner._id });
    await plan();
    const jobs = await NotificationJob.find({ type: 'C.abre-periodo', user: me._id }).sort({ sendAt: 1 });
    expect(jobs.map((j) => j.sendAt.toISOString())).toEqual([sp('08:00').toISOString(), sp('13:00').toISOString()]);
    expect(jobs[0].expiresAt.toISOString()).toBe(sp('10:00').toISOString());

    await queue.runTick({ now: sp('08:00') });
    expect(sentOf('C.abre-periodo')[0]).toMatchObject({
      to: String(me._id),
      title: 'Manhã: 4 tarefas',
      body: 'Lavar louça, Regar plantas e mais 2.',
      soundGroup: 'sistema',
    });
  });

  test('sem pendente, não sai', async () => {
    await task('Feita', { completed: true });
    await plan();
    expect(await NotificationJob.countDocuments({ type: 'C.abre-periodo' })).toBe(0);
  });

  test('tudo feito antes da hora: cancelado no envio', async () => {
    const t = await task('Lavar louça');
    await plan();
    await TaskItem.updateOne({ _id: t._id }, { completed: true });
    await queue.runTick({ now: sp('08:00') });
    expect(sentOf('C.abre-periodo')).toHaveLength(0);
  });

  test('tarefa criada depois da hora de abrir não gera o aviso atrasado', async () => {
    await task('Lavar louça');
    await plan(me, sp('09:00'));
    expect(await NotificationJob.countDocuments({ type: 'C.abre-periodo', status: 'pending' })).toBe(0);
  });

  test('singular', async () => {
    await task('Lavar louça', { period: 'noite' });
    await plan();
    await queue.runTick({ now: sp('18:30') });
    expect(sentOf('C.abre-periodo')[0]).toMatchObject({ title: 'Noite: 1 tarefa', body: 'Lavar louça.' });
  });
});

describe('C.fecha-periodo (UC8)', () => {
  test('30 minutos antes do fim, com o que sobrou', async () => {
    await task('Lavar louça');
    await task('Regar plantas');
    await plan();
    const [job] = await NotificationJob.find({ type: 'C.fecha-periodo', user: me._id }).sort({ sendAt: 1 });
    expect(job.sendAt.toISOString()).toBe(sp('11:30').toISOString());
    expect(job.expiresAt.toISOString()).toBe(sp('12:00').toISOString());
    await queue.runTick({ now: sp('11:30') });
    expect(sentOf('C.fecha-periodo')[0]).toMatchObject({
      title: 'Manhã termina em 30 minutos: faltam 2',
      body: 'Lavar louça e Regar plantas.',
      soundGroup: 'atencao',
    });
  });

  test('se o parceiro concluiu tudo antes, é cancelado', async () => {
    const a = await task('Lavar louça');
    const b = await task('Regar plantas');
    await plan();
    await TaskItem.updateMany({ _id: { $in: [a._id, b._id] } }, { completed: true });
    await queue.runTick({ now: sp('11:30') });
    expect(sentOf('C.fecha-periodo')).toHaveLength(0);
  });

  test('noite fecha às 20h30, uma hora e meia antes das 22h', async () => {
    await task('Lavar louça', { period: 'noite' });
    await plan();
    await queue.runTick({ now: sp('20:30') });
    expect(sentOf('C.fecha-periodo')[0]).toMatchObject({ title: 'Noite termina em 1h30: faltam 1' });
  });
});
