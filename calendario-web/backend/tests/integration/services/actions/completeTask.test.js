const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const db = require('../../../helpers/db');
const { completeTask } = require('../../../../src/services/actions/completeTask');
const { makeActor } = require('../../../../src/services/actions/actor');

let me;
let actor;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  actor = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function taskFor(overrides = {}) {
  return TaskItem.create({
    title: 'Levar o lixo',
    kind: 'diaria',
    belongsTo: me._id,
    createdBy: me._id,
    team: 'principal',
    ...overrides,
  });
}

describe('completeTask', () => {
  test('pedir "concluída" duas vezes seguidas deixa a tarefa concluída (não alterna)', async () => {
    const item = await taskFor();

    const first = await completeTask(actor, { taskId: item._id, completed: true });
    const second = await completeTask(actor, { taskId: item._id, completed: true });

    expect(first.changed).toBe(true);
    expect(second.changed).toBe(false);
    const after = await TaskItem.findById(item._id);
    expect(after.completed).toBe(true);
    expect(after.completedAt).not.toBeNull();
  });

  test('pedir "não concluída" deixa a tarefa pendente', async () => {
    const item = await taskFor({ completed: true, completedAt: new Date() });

    await completeTask(actor, { taskId: item._id, completed: false });

    const after = await TaskItem.findById(item._id);
    expect(after.completed).toBe(false);
    expect(after.completedAt).toBeNull();
  });

  test('devolve o estado de antes, para o desfazer', async () => {
    const item = await taskFor();

    const result = await completeTask(actor, { taskId: item._id, completed: true });

    expect(result.before).toEqual({ completed: false, completedAt: null, completedBy: null });
  });

  test('tarefa de outro espaço não é encontrada', async () => {
    const item = await taskFor({ team: 'teste' });

    await expect(completeTask(actor, { taskId: item._id, completed: true })).rejects.toMatchObject({
      status: 404,
      message: 'Tarefa não encontrada',
    });
  });
});
