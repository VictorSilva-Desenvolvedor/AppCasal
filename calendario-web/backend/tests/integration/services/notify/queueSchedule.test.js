// Fila de avisos: agendar sem duplicar e cancelar os de um item (UC1, UC8).
const mongoose = require('mongoose');
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');

let me;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const at = (iso) => new Date(iso);

describe('schedule (UC1)', () => {
  test('agendar duas vezes o mesmo aviso deixa um registro só', async () => {
    const params = { team: 'principal', user: me._id, type: 'G.teste', key: 'teste:1', sendAt: at('2026-12-18T15:00:00Z') };
    await queue.schedule(params);
    await queue.schedule(params);

    const jobs = await NotificationJob.find({});
    expect(jobs).toHaveLength(1);
    expect(jobs[0].status).toBe('pending');
    expect(jobs[0].soundGroup).toBe('atencao');
    // validade padrão do tipo
    expect(jobs[0].expiresAt.getTime()).toBeGreaterThan(jobs[0].sendAt.getTime());
  });

  test('agendar de novo com outra hora atualiza o pendente', async () => {
    await queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: 'teste:1', sendAt: at('2026-12-18T15:00:00Z') });
    await queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: 'teste:1', sendAt: at('2026-12-18T16:00:00Z') });

    const jobs = await NotificationJob.find({});
    expect(jobs).toHaveLength(1);
    expect(jobs[0].sendAt.toISOString()).toBe('2026-12-18T16:00:00.000Z');
  });

  test('aviso já enviado não é reaberto nem duplicado', async () => {
    const job = await queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: 'teste:1', sendAt: at('2026-12-18T15:00:00Z') });
    await NotificationJob.updateOne({ _id: job._id }, { status: 'sent', sentAt: at('2026-12-18T15:00:00Z') });

    await queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: 'teste:1', sendAt: at('2026-12-18T16:00:00Z') });

    const jobs = await NotificationJob.find({});
    expect(jobs).toHaveLength(1);
    expect(jobs[0].status).toBe('sent');
    expect(jobs[0].sendAt.toISOString()).toBe('2026-12-18T15:00:00.000Z');
  });

  test('tipo desconhecido é recusado', async () => {
    await expect(
      queue.schedule({ team: 'principal', user: me._id, type: 'Z.nada', key: 'x', sendAt: new Date() })
    ).rejects.toThrow(/desconhecido/);
  });
});

describe('cancelForItem (UC8)', () => {
  test('cancela só os pendentes daquele item', async () => {
    const item = new mongoose.Types.ObjectId();
    const other = new mongoose.Types.ObjectId();
    const base = { team: 'principal', user: me._id, type: 'G.teste', itemType: 'TaskItem', sendAt: at('2026-12-18T15:00:00Z') };
    await queue.schedule({ ...base, itemId: item, key: 'a' });
    const sent = await queue.schedule({ ...base, itemId: item, key: 'b' });
    await NotificationJob.updateOne({ _id: sent._id }, { status: 'sent' });
    await queue.schedule({ ...base, itemId: other, key: 'c' });

    const count = await queue.cancelForItem({ itemType: 'TaskItem', itemId: item, reason: 'deleted' });

    expect(count).toBe(1);
    const byKey = Object.fromEntries((await NotificationJob.find({})).map((j) => [j.key, j]));
    expect(byKey.a.status).toBe('canceled');
    expect(byKey.a.reason).toBe('deleted');
    expect(byKey.b.status).toBe('sent');
    expect(byKey.c.status).toBe('pending');
  });
});
