// "Feito em até 30 minutos" (medir-avisos, UC3): concluir o item marca os
// avisos da própria pessoa sobre ele enviados na última meia hora.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const { completeTask } = require('../../../../src/services/actions/completeTask');
const { checkinHabit } = require('../../../../src/services/actions/checkinHabit');
const { makeActor } = require('../../../../src/services/actions/actor');
const marks = require('../../../../src/services/notify/marks');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const { todayKeyInTimezone } = require('../../../../src/utils/dayKey');

const MIN = 60 * 1000;

let me;
let partner;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  fixDayClock();
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
});

afterEach(async () => {
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const actor = (user) => makeActor({ userId: String(user._id), team: 'principal', source: 'app' });

function sentAgo(minutes, extra = {}) {
  const at = new Date(Date.now() - minutes * MIN);
  return NotificationJob.create({
    team: 'principal',
    user: me._id,
    type: 'G.teste',
    key: `j:${Math.random()}`,
    priority: 50,
    sendAt: at,
    expiresAt: new Date(at.getTime() + 2 * 60 * MIN),
    status: 'sent',
    sentAt: at,
    ...extra,
  });
}

const task = (extra = {}) =>
  TaskItem.create({ title: 'Lixo', kind: 'diaria', belongsTo: me._id, createdBy: me._id, team: 'principal', ...extra });

const doneAfterOf = async (job) => (await NotificationJob.findById(job._id).lean()).doneAfterAt;

describe('feito depois (UC3)', () => {
  test('tarefa concluída 20 minutos depois do aviso marca "feito depois"', async () => {
    const t = await task();
    const job = await sentAgo(20, { type: 'C.unica-parada', itemType: 'TaskItem', itemId: t._id });
    await completeTask(actor(me), { taskId: String(t._id), completed: true });
    expect(await doneAfterOf(job)).toBeInstanceOf(Date);
  });

  test('40 minutos depois, não', async () => {
    const t = await task();
    const job = await sentAgo(40, { type: 'C.unica-parada', itemType: 'TaskItem', itemId: t._id });
    await completeTask(actor(me), { taskId: String(t._id), completed: true });
    expect(await doneAfterOf(job)).toBeNull();
  });

  test('concluída pelo parceiro, não marca para quem recebeu', async () => {
    const t = await task();
    const job = await sentAgo(10, { type: 'C.unica-parada', itemType: 'TaskItem', itemId: t._id });
    await completeTask(actor(partner), { taskId: String(t._id), completed: true });
    expect(await doneAfterOf(job)).toBeNull();
  });

  test('desmarcar não conta', async () => {
    const t = await task({ completed: true, completedAt: new Date(), completedBy: me._id });
    const job = await sentAgo(10, { type: 'C.unica-parada', itemType: 'TaskItem', itemId: t._id });
    await completeTask(actor(me), { taskId: String(t._id), completed: false });
    expect(await doneAfterOf(job)).toBeNull();
  });

  test('tarefa do período conta para o aviso que abriu ou fecha o período', async () => {
    const t = await task({ period: 'tarde' });
    const day = todayKeyInTimezone();
    const open = await sentAgo(15, { type: 'C.abre-periodo', key: `C.abre-periodo:${me._id}:${day}:tarde` });
    const other = await sentAgo(15, { type: 'C.abre-periodo', key: `C.abre-periodo:${me._id}:${day}:manha` });
    await completeTask(actor(me), { taskId: String(t._id), completed: true });
    expect(await doneAfterOf(open)).toBeInstanceOf(Date);
    expect(await doneAfterOf(other)).toBeNull();
  });

  test('hábito marcado marca o aviso do hábito', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal' });
    const job = await sentAgo(5, { type: 'B.na-hora', itemType: 'Habit', itemId: habit._id });
    await checkinHabit(actor(me), { habit: String(habit._id), day: todayKeyInTimezone() });
    expect(await doneAfterOf(job)).toBeInstanceOf(Date);
  });

  test('a hora do toque vale: feito que chega atrasado ainda conta', async () => {
    const t = await task();
    const job = await sentAgo(50, { type: 'C.unica-parada', itemType: 'TaskItem', itemId: t._id });
    // Tocou 30 minutos atrás (20 minutos depois do aviso); chegou agora.
    await marks.markDoneAfter({ user: me._id, at: new Date(Date.now() - 30 * MIN), items: [{ itemType: 'TaskItem', itemId: t._id }] });
    expect(await doneAfterOf(job)).toBeInstanceOf(Date);
  });
});

describe('botão "Feito" com a hora do toque', () => {
  const catalog = require('../../../../src/services/notify/catalog');
  const { answerNotice } = require('../../../../src/services/notify/answer');
  const { doneTask } = require('../../../../src/services/notify/doneActions');
  const TYPE = {
    code: 'C.teste-medir',
    family: 'C',
    soundGroup: 'atencao',
    priority: 50,
    validityMs: 60 * MIN,
    load: (job) => TaskItem.findById(job.itemId),
    isDone: (t) => t.completed,
    buttons: () => [catalog.BUTTONS.done],
    onAction: { done: ({ actor, item }) => doneTask(actor, item._id) },
    build: () => ({ title: 'Tarefa', body: 'Falta' }),
  };
  beforeAll(() => catalog.defineType(TYPE));
  afterAll(() => catalog.removeType(TYPE.code));

  test('pedido que chega depois da validade, com toque dentro dela, vale', async () => {
    const t = await task();
    const job = await sentAgo(70, { type: TYPE.code, itemType: 'TaskItem', itemId: t._id, actions: ['done'], expiresAt: new Date(Date.now() - 10 * MIN) });
    const other = await sentAgo(60, { type: 'C.unica-parada', itemType: 'TaskItem', itemId: t._id });
    const touched = new Date(Date.now() - 50 * MIN);
    const res = await answerNotice({ userId: me._id, jobId: job._id, action: 'done', at: touched.toISOString() });
    expect(res.status).toBe('answered');
    const fresh = await NotificationJob.findById(job._id).lean();
    expect(fresh.answeredAt).toEqual(touched);
    // O outro aviso da tarefa saiu 10 minutos antes do toque: feito depois.
    expect(await doneAfterOf(other)).toEqual(touched);
  });
});
