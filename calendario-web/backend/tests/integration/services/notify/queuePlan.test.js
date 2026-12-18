// Fila de avisos: "item mudou" e "planejar o dia" (UC13).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const { zonedDateTime, todayKeyInTimezone } = require('../../../../src/utils/dayKey');

// Tipo de teste que planeja um aviso às 18h para cada tarefa aberta da pessoa.
const PLAN_TYPE = {
  code: 'C.teste-plano',
  family: 'C',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.routine,
  // Vale o dia todo: os testes de itemChanged planejam "hoje" com o relógio real.
  validityMs: 24 * 60 * 60 * 1000,
  load: (job) => TaskItem.findById(job.itemId),
  isDone: (item) => item.completed,
  basisOf: (item) => ({ title: item.title }),
  build: (job, item) => ({ title: 'Tarefa', body: item.title }),
  planDay: async ({ user, dayKey }) => {
    const items = await TaskItem.find({ belongsTo: user._id, completed: false });
    return items.map((item) => ({
      key: `C.teste-plano:${item._id}:${dayKey}`,
      itemType: 'TaskItem',
      itemId: item._id,
      basis: { title: item.title },
      sendAt: zonedDateTime(dayKey, '18:00'),
    }));
  },
};

let me;
let partner;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  catalog.defineType(PLAN_TYPE);
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  catalog.removeType(PLAN_TYPE.code);
  await db.closeDatabase();
});

const task = (title, owner = me) =>
  TaskItem.create({ title, kind: 'unica', belongsTo: owner._id, createdBy: owner._id, team: 'principal' });

describe('planDay (UC13)', () => {
  test('planeja os avisos do dia da pessoa, com team e dia', async () => {
    await task('Lixo');
    await queue.planDay({ user: me, dayKey: '2026-12-18', now: new Date('2026-12-18T15:00:00Z') });

    const jobs = await NotificationJob.find({});
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ team: 'principal', type: 'C.teste-plano', day: '2026-12-18', status: 'pending' });
    expect(jobs[0].sendAt.toISOString()).toBe('2026-12-18T21:00:00.000Z');
  });

  test('planejar o mesmo dia duas vezes não duplica', async () => {
    await task('Lixo');
    await queue.planDay({ user: me, dayKey: '2026-12-18', now: new Date('2026-12-18T15:00:00Z') });
    await queue.planDay({ user: me._id, dayKey: '2026-12-18', now: new Date('2026-12-18T15:00:00Z') });
    expect(await NotificationJob.countDocuments({})).toBe(1);
  });

  test('planDayForAll planeja para todo mundo', async () => {
    await task('Lixo');
    await task('Louça', partner);
    await queue.planDayForAll({ dayKey: '2026-12-18', now: new Date('2026-12-18T15:00:00Z') });
    expect(await NotificationJob.countDocuments({})).toBe(2);
  });

  test('um tipo que falha não impede os outros nem derruba o planejamento', async () => {
    catalog.defineType({ ...PLAN_TYPE, code: 'C.teste-quebrado', planDay: async () => { throw new Error('quebrou'); } });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await task('Lixo');
      await queue.planDay({ user: me, dayKey: '2026-12-18', now: new Date('2026-12-18T15:00:00Z') });
      expect(await NotificationJob.countDocuments({ type: 'C.teste-plano' })).toBe(1);
    } finally {
      spy.mockRestore();
      catalog.removeType('C.teste-quebrado');
    }
  });
});

describe('planDay: só entra o que ainda vale (avisos-essenciais)', () => {
  const NOW = new Date('2026-12-18T15:00:00Z'); // 12h em São Paulo

  test('aviso cuja validade já acabou não é criado', async () => {
    catalog.defineType({
      ...PLAN_TYPE,
      code: 'C.teste-vencido',
      planDay: async ({ dayKey }) => [{ key: 'vencido', sendAt: zonedDateTime(dayKey, '08:00'), expiresAt: zonedDateTime(dayKey, '09:00') }],
    });
    try {
      await queue.planDay({ user: me, dayKey: '2026-12-18', now: NOW });
      expect(await NotificationJob.countDocuments({ type: 'C.teste-vencido' })).toBe(0);
    } finally {
      catalog.removeType('C.teste-vencido');
    }
  });

  test('tipo com prazo de criação curto não nasce depois dele, mesmo dentro da validade', async () => {
    catalog.defineType({
      ...PLAN_TYPE,
      code: 'C.teste-prazo',
      planGraceMs: 5 * 60 * 1000,
      planDay: async ({ dayKey }) => [
        { key: 'passou', sendAt: zonedDateTime(dayKey, '11:30') },
        { key: 'agora', sendAt: zonedDateTime(dayKey, '11:57') },
      ],
    });
    try {
      await queue.planDay({ user: me, dayKey: '2026-12-18', now: NOW });
      const keys = (await NotificationJob.find({ type: 'C.teste-prazo' })).map((j) => j.key);
      expect(keys).toEqual(['agora']);
    } finally {
      catalog.removeType('C.teste-prazo');
    }
  });
});

describe('itemChanged (UC13)', () => {
  test('item editado: cancela o pendente e replaneja com a base nova', async () => {
    const t = await task('Lixo');
    const today = todayKeyInTimezone();
    await queue.planDay({ user: me, dayKey: today });
    await TaskItem.updateOne({ _id: t._id }, { title: 'Lixo reciclável' });

    await queue.itemChanged({ team: 'principal', itemType: 'TaskItem', itemId: t._id, change: 'updated', source: 'app' });

    const jobs = await NotificationJob.find({});
    expect(jobs).toHaveLength(1);
    expect(jobs[0].status).toBe('pending');
    expect(jobs[0].basis).toEqual({ title: 'Lixo reciclável' });
  });

  test('item apagado: cancela e não volta', async () => {
    const t = await task('Lixo');
    await queue.planDay({ user: me, dayKey: todayKeyInTimezone() });
    await TaskItem.deleteOne({ _id: t._id });

    await queue.itemChanged({ team: 'principal', itemType: 'TaskItem', itemId: t._id, change: 'deleted', source: 'bot' });

    const [job] = await NotificationJob.find({});
    expect(job.status).toBe('canceled');
    expect(job.reason).toBe('item-deleted');
  });

  test('item criado: entra no planejamento do dia', async () => {
    const t = await task('Lixo');
    await queue.itemChanged({ team: 'principal', itemType: 'TaskItem', itemId: t._id, change: 'created', source: 'app' });
    expect(await NotificationJob.countDocuments({ status: 'pending' })).toBe(1);
  });

  test('só replaneja quem é do mesmo espaço do casal', async () => {
    const other = await User.create({ name: 'Teste', password: 'senha123', team: 'teste' });
    await task('Lixo do outro', other);
    const t = await task('Lixo');
    await queue.itemChanged({ team: 'principal', itemType: 'TaskItem', itemId: t._id, change: 'created', source: 'app' });
    expect(await NotificationJob.countDocuments({ user: other._id })).toBe(0);
  });
});
