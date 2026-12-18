// Tarefas paradas (catalogo-completo, UC14).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const taskReset = require('../../../../src/services/taskItemResetService');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

let me;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
  // A virada das tarefas usa o relógio de verdade: aqui ela não mexe.
  jest.spyOn(taskReset, 'ensureTaskItemsReset').mockResolvedValue();
});
afterEach(async () => {
  jest.restoreAllMocks();
  await db.clearDatabase();
});

const at = (day, hhmm) => zonedDateTime(day, hhmm);
const task = (title, kind, extra = {}) => TaskItem.create({ title, kind, belongsTo: me._id, createdBy: me._id, team: 'principal', ...extra });
const planSend = async (day, hhmm) => {
  await queue.planDay({ user: me, dayKey: day, now: at(day, '00:10') });
  await queue.runTick({ now: at(day, hhmm) });
  return deliverSpy.mock.calls.map(([, n]) => n).filter((n) => n.type.startsWith('C.'));
};

describe('C.semanal-parada (UC14)', () => {
  test('quinta 18h com as abertas; domingo 10h só se ainda houver pendente', async () => {
    await task('Trocar lençol', 'semanal');
    const t2 = await task('Mercado', 'semanal');
    await task('Feita', 'semanal', { completed: true, completedAt: new Date() });
    const [thu] = await planSend('2026-12-17', '18:00');
    expect(thu).toMatchObject({ type: 'C.semanal-parada', title: '2 tarefas da semana abertas', body: 'A semana fecha no domingo: Trocar lençol e Mercado.', soundGroup: 'atencao' });

    deliverSpy.mockClear();
    await TaskItem.updateMany({ _id: { $ne: t2._id } }, { completed: true, completedAt: new Date() });
    const [sun] = await planSend('2026-12-20', '10:00');
    expect(sun).toMatchObject({ title: '1 tarefa da semana aberta', body: 'A semana fecha hoje: Mercado.' });

    deliverSpy.mockClear();
    await TaskItem.updateMany({}, { completed: true, completedAt: new Date() });
    expect(await planSend('2026-12-27', '10:00')).toHaveLength(0);
  });

  test('nos outros dias, nada', async () => {
    await task('Trocar lençol', 'semanal');
    expect(await planSend('2026-12-16', '18:00')).toHaveLength(0);
  });
});

describe('C.mensal-parada e C.unica-parada (UC14)', () => {
  test('dia 25 às 18h com os dias que faltam', async () => {
    await task('Limpar filtro', 'mensal');
    const [sent] = await planSend('2026-12-25', '18:00');
    expect(sent).toMatchObject({ title: '1 tarefa do mês aberta', body: 'Faltam 6 dias: Limpar filtro.' });
  });

  test('única aberta há 7 dias', async () => {
    const t = await task('Levar o casaco na costureira', 'unica');
    await TaskItem.collection.updateOne({ _id: t._id }, { $set: { createdAt: at('2026-12-11', '15:00') } });
    const [sent] = await planSend('2026-12-18', '18:00');
    expect(sent).toMatchObject({ type: 'C.unica-parada', title: 'Há 7 dias na lista', body: 'Levar o casaco na costureira.' });
  });
});
