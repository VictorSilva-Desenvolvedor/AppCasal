const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const TaskItem = require('../../../src/models/TaskItem');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { waitForNotification, countNotificationsAfterWait } = require('../../helpers/waitFor');
const { completeTask } = require('../../../src/services/actions/completeTask');
const { makeActor } = require('../../../src/services/actions/actor');

let me;
let partner;
let meAuth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function taskFor(owner, overrides = {}) {
  return TaskItem.create({
    title: 'Levar o lixo',
    kind: 'diaria',
    belongsTo: owner._id,
    createdBy: owner._id,
    team: 'principal',
    ...overrides,
  });
}

function toggle(item) {
  return request(app).patch(`/api/task-items/${item._id}/toggle`).set(meAuth);
}

describe('aviso ao criar tarefa', () => {
  test('criar na lista do par avisa o par com "Nova tarefa"', async () => {
    await request(app)
      .post('/api/task-items')
      .set(meAuth)
      .send({ title: 'Levar o carro', kind: 'unica', belongsTo: partner._id.toString() });

    const notice = await waitForNotification({ recipient: partner._id, category: 'tarefa' });
    expect(notice.title).toBe('Nova tarefa');
    expect(notice.body).toBe('✅ Uma tarefa foi adicionada à sua lista: "Levar o carro".');
  });

  test('criar na própria lista não avisa ninguém', async () => {
    await request(app)
      .post('/api/task-items')
      .set(meAuth)
      .send({ title: 'Ler', kind: 'unica', belongsTo: me._id.toString() });

    expect(await countNotificationsAfterWait({})).toBe(0);
  });
});

describe('aviso ao concluir tarefa', () => {
  // Invertido na Missão 16: antes avisava o dono com "Tarefa concluída".
  test('concluir uma tarefa da lista do par não avisa mais o dono', async () => {
    const item = await taskFor(partner);

    const res = await toggle(item);

    expect(res.body.completed).toBe(true);
    expect(await countNotificationsAfterWait({})).toBe(0);
  });

  test('concluir pelo robô uma tarefa da lista do par também não avisa', async () => {
    const item = await taskFor(partner);

    await completeTask(makeActor({ userId: me._id, team: 'principal', source: 'bot' }), {
      taskId: item._id,
      completed: true,
    });

    expect(await countNotificationsAfterWait({})).toBe(0);
  });

  test('concluir uma da própria lista, com outras diárias pendentes, não avisa', async () => {
    const item = await taskFor(me);
    await taskFor(me, { title: 'Regar' });

    await toggle(item);

    expect(await countNotificationsAfterWait({})).toBe(0);
  });

  test('fechar todas as diárias da própria lista avisa "Dia completo" uma vez só no dia', async () => {
    const first = await taskFor(me);
    const last = await taskFor(me, { title: 'Regar' });

    await toggle(first);
    await toggle(last);
    const notice = await waitForNotification({ recipient: partner._id, category: 'tarefa-dia' });
    expect(notice.title).toBe('Dia completo');
    expect(notice.body).toBe('🎉 Victor concluiu todas as tarefas diárias de hoje.');

    // Desmarca e marca de novo o último: não sai um segundo aviso.
    await toggle(last);
    await toggle(last);
    expect(await countNotificationsAfterWait({ category: 'tarefa-dia' })).toBe(1);
  });

  test('desmarcar não avisa', async () => {
    const item = await taskFor(partner, { completed: true, completedAt: new Date() });

    await toggle(item);

    expect(await countNotificationsAfterWait({})).toBe(0);
  });
});
