// Fila de avisos: a rodada do relógio (UC2-UC7, UC9, UC11, UC12).
// `deliver` é simulado e a hora "agora" é passada à rodada.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');

const MIN = 60 * 1000;
// 12:00 em São Paulo
const NOON = new Date('2026-12-18T15:00:00Z');
const sp = (hhmm, day = '2026-12-18') => require('../../../../src/utils/dayKey').zonedDateTime(day, hhmm);

let me;
let partner;
let deliverSpy;

// Tipo de teste com item: uma tarefa, cuja base é o título.
const ITEM_TYPE = {
  code: 'C.teste-item',
  family: 'C',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.routine,
  validityMs: 60 * MIN,
  load: (job) => TaskItem.findById(job.itemId),
  isDone: (item) => item.completed,
  basisOf: (item) => ({ title: item.title }),
  build: (job, item) => ({ title: 'Tarefa', body: `Falta "${item.title}"` }),
};
const TIMED_TYPE = {
  code: 'A.teste-hora',
  family: 'A',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.timed,
  validityMs: 30 * MIN,
  timed: true,
  build: () => ({ title: 'Compromisso', body: 'Daqui a 15 minutos' }),
};
const MUTABLE_TYPE = {
  code: 'B.teste-habito',
  family: 'B',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.routine,
  validityMs: 60 * MIN,
  build: () => ({ title: 'Hábito', body: 'Hora de ler' }),
};

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  [ITEM_TYPE, TIMED_TYPE, MUTABLE_TYPE].forEach(catalog.defineType);
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});

afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  [ITEM_TYPE, TIMED_TYPE, MUTABLE_TYPE].forEach((t) => catalog.removeType(t.code));
  await db.closeDatabase();
});

function job(overrides = {}) {
  return queue.schedule({ team: 'principal', user: me._id, type: 'G.teste', key: `k:${Math.random()}`, sendAt: NOON, ...overrides });
}
const reload = (j) => NotificationJob.findById(j._id);

describe('rodada: o que venceu (UC2, UC3)', () => {
  test('aviso de 10 minutos atrás, dentro da validade, sai na primeira rodada', async () => {
    const j = await job({ sendAt: new Date(NOON.getTime() - 10 * MIN), expiresAt: new Date(NOON.getTime() + 20 * MIN) });

    await queue.runTick({ now: NOON });

    expect(deliverSpy).toHaveBeenCalledTimes(1);
    const [userId, notice] = deliverSpy.mock.calls[0];
    expect(String(userId)).toBe(String(me._id));
    expect(notice).toMatchObject({ id: String(j._id), type: 'G.teste', title: 'Aviso de teste', soundGroup: 'atencao' });
    const after = await reload(j);
    expect(after.status).toBe('sent');
    expect(after.sentAt.toISOString()).toBe(NOON.toISOString());
    expect(after.via).toBe('android');
    expect(after.title).toBe('Aviso de teste');
    expect(after.bodySource).toBe('fixed');
  });

  test('aviso ainda no futuro não sai', async () => {
    await job({ sendAt: new Date(NOON.getTime() + MIN) });
    await queue.runTick({ now: NOON });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('aviso fora da validade vira vencido e não chama deliver', async () => {
    const j = await job({ sendAt: new Date(NOON.getTime() - 20 * MIN) }); // vale 10 min

    await queue.runTick({ now: NOON });

    expect(deliverSpy).not.toHaveBeenCalled();
    expect((await reload(j)).status).toBe('expired');
  });
});

describe('falha de envio (UC11)', () => {
  test('erro passageiro mantém o aviso pendente para a próxima rodada', async () => {
    deliverSpy.mockResolvedValueOnce({ delivered: false, via: null, reason: 'failed' });
    const j = await job();

    await queue.runTick({ now: NOON });
    let after = await reload(j);
    expect(after.status).toBe('pending');
    expect(after.claimedAt).toBeNull();
    expect(after.attempts).toBe(1);

    await queue.runTick({ now: new Date(NOON.getTime() + MIN) });
    after = await reload(j);
    expect(after.status).toBe('sent');
  });

  test('exceção no envio também mantém pendente', async () => {
    deliverSpy.mockRejectedValueOnce(new Error('Firebase fora'));
    const j = await job();

    await queue.runTick({ now: NOON });

    const after = await reload(j);
    expect(after.status).toBe('pending');
    expect(after.lastError).toMatch(/Firebase fora/);
  });

  test('pessoa sem aparelho: cancela com motivo', async () => {
    deliverSpy.mockResolvedValue({ delivered: false, via: null, reason: 'no-device' });
    const j = await job();

    await queue.runTick({ now: NOON });

    const after = await reload(j);
    expect(after.status).toBe('canceled');
    expect(after.reason).toBe('no-device');
  });
});

describe('reler o item (UC4)', () => {
  async function itemJob() {
    const task = await TaskItem.create({ title: 'Lixo', kind: 'unica', belongsTo: me._id, createdBy: me._id, team: 'principal' });
    const j = await queue.schedule({
      team: 'principal', user: me._id, type: 'C.teste-item', itemType: 'TaskItem', itemId: task._id,
      basis: { title: 'Lixo' }, sendAt: NOON,
    });
    return { task, j };
  }

  test('item sem mudança: sai com o texto de agora', async () => {
    await itemJob();
    await queue.runTick({ now: NOON });
    expect(deliverSpy.mock.calls[0][1].body).toBe('Falta "Lixo"');
  });

  test('item feito (por qualquer um) cancela', async () => {
    const { task, j } = await itemJob();
    await TaskItem.updateOne({ _id: task._id }, { completed: true });
    await queue.runTick({ now: NOON });
    expect(deliverSpy).not.toHaveBeenCalled();
    expect(await reload(j)).toMatchObject({ status: 'canceled', reason: 'done' });
  });

  test('item apagado cancela', async () => {
    const { task, j } = await itemJob();
    await TaskItem.deleteOne({ _id: task._id });
    await queue.runTick({ now: NOON });
    expect(deliverSpy).not.toHaveBeenCalled();
    expect(await reload(j)).toMatchObject({ status: 'canceled', reason: 'deleted' });
  });

  test('item alterado cancela', async () => {
    const { task, j } = await itemJob();
    await TaskItem.updateOne({ _id: task._id }, { title: 'Lixo reciclável' });
    await queue.runTick({ now: NOON });
    expect(deliverSpy).not.toHaveBeenCalled();
    expect(await reload(j)).toMatchObject({ status: 'canceled', reason: 'changed' });
  });

  test('o cancelado não segura os outros: o próximo da pessoa sai na mesma rodada', async () => {
    const { task } = await itemJob();
    await TaskItem.deleteOne({ _id: task._id });
    const other = await job();
    await queue.runTick({ now: NOON });
    expect(deliverSpy).toHaveBeenCalledTimes(1);
    expect((await reload(other)).status).toBe('sent');
  });
});

describe('um por pessoa, prioridade e distância (UC5, UC6)', () => {
  test('dois vencidos para a mesma pessoa: sai o de maior prioridade; o outro depois de 5 minutos', async () => {
    const low = await job(); // teste: prioridade mais baixa
    const high = await queue.schedule({ team: 'principal', user: me._id, type: 'B.teste-habito', key: 'hab', sendAt: NOON });

    await queue.runTick({ now: NOON });
    expect(deliverSpy).toHaveBeenCalledTimes(1);
    expect((await reload(high)).status).toBe('sent');
    expect((await reload(low)).status).toBe('pending');

    await queue.runTick({ now: new Date(NOON.getTime() + 4 * MIN) });
    expect(deliverSpy).toHaveBeenCalledTimes(1);

    await queue.runTick({ now: new Date(NOON.getTime() + 5 * MIN) });
    expect(deliverSpy).toHaveBeenCalledTimes(2);
    expect((await reload(low)).status).toBe('sent');
  });

  test('hora marcada não espera a distância mínima', async () => {
    await queue.schedule({ team: 'principal', user: me._id, type: 'B.teste-habito', key: 'hab', sendAt: NOON });
    const timed = await queue.schedule({ team: 'principal', user: me._id, type: 'A.teste-hora', key: 'hora', sendAt: new Date(NOON.getTime() + MIN) });

    await queue.runTick({ now: NOON });
    await queue.runTick({ now: new Date(NOON.getTime() + MIN) });

    expect(deliverSpy).toHaveBeenCalledTimes(2);
    expect((await reload(timed)).status).toBe('sent');
  });

  test('duas pessoas com um aviso cada recebem na mesma rodada', async () => {
    await job();
    await job({ user: partner._id });

    await queue.runTick({ now: NOON });

    expect(deliverSpy).toHaveBeenCalledTimes(2);
    expect(deliverSpy.mock.calls.map(([u]) => String(u)).sort()).toEqual([String(me._id), String(partner._id)].sort());
  });
});

describe('silêncio, pausa e chaves (UC7, UC12)', () => {
  const longJob = (sendAt, type = 'B.teste-habito') =>
    queue.schedule({ team: 'principal', user: me._id, type, key: `k:${Math.random()}`, sendAt, expiresAt: new Date(sendAt.getTime() + 12 * 60 * MIN) });

  test('aviso das 23h não sai; às 4h29 ainda não; às 4h30 sai', async () => {
    const j = await longJob(sp('23:00'));

    await queue.runTick({ now: sp('23:00') });
    await queue.runTick({ now: sp('04:29', '2026-12-19') });
    expect(deliverSpy).not.toHaveBeenCalled();
    expect((await reload(j)).status).toBe('pending');

    await queue.runTick({ now: sp('04:30', '2026-12-19') });
    expect(deliverSpy).toHaveBeenCalledTimes(1);
  });

  test('às 22h em ponto já é silêncio; às 21h59 não', async () => {
    await longJob(sp('21:00'));
    await queue.runTick({ now: sp('22:00') });
    expect(deliverSpy).not.toHaveBeenCalled();
    await queue.runTick({ now: sp('21:59') });
    expect(deliverSpy).toHaveBeenCalledTimes(1);
  });

  test('aviso de hora marcada sai às 23h e às 3h, dentro do silêncio', async () => {
    await longJob(sp('23:00'), 'A.teste-hora');
    await longJob(sp('03:00', '2026-12-19'), 'A.teste-hora');

    await queue.runTick({ now: sp('23:00') });
    await queue.runTick({ now: sp('03:00', '2026-12-19') });

    expect(deliverSpy).toHaveBeenCalledTimes(2);
  });

  test('silêncio ajustado pela pessoa vale', async () => {
    await Settings.create({ user: me._id, quietStart: '11:00', quietEnd: '13:00' });
    await longJob(NOON);
    await queue.runTick({ now: NOON });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('pausa segura o comum e solta depois; hora marcada sai sem som (ajustes-de-avisos, pergunta 1: a)', async () => {
    await Settings.create({ user: me._id, pausedUntil: new Date(NOON.getTime() + 2 * 60 * MIN) });
    await longJob(NOON);
    await longJob(NOON, 'A.teste-hora');

    await queue.runTick({ now: NOON });
    expect(deliverSpy).toHaveBeenCalledTimes(1);
    expect(deliverSpy.mock.calls[0][1]).toMatchObject({ type: 'A.teste-hora', soundGroup: 'sistema' });

    await queue.runTick({ now: new Date(NOON.getTime() + 2 * 60 * MIN) });
    expect(deliverSpy).toHaveBeenCalledTimes(2);
    expect(deliverSpy.mock.calls[1][1]).toMatchObject({ type: 'B.teste-habito' });
  });

  test('quem desligou aquele tipo não recebe; o aviso é cancelado', async () => {
    await Settings.create({ user: me._id, habitRemindersMuted: true });
    const j = await longJob(NOON);

    await queue.runTick({ now: NOON });

    expect(deliverSpy).not.toHaveBeenCalled();
    expect(await reload(j)).toMatchObject({ status: 'canceled', reason: 'muted' });
  });
});

describe('trava (UC9)', () => {
  test('duas rodadas ao mesmo tempo enviam o aviso uma vez só', async () => {
    await job();
    await Promise.all([queue.runTick({ now: NOON }), queue.runTick({ now: NOON })]);
    expect(deliverSpy).toHaveBeenCalledTimes(1);
  });

  test('aviso reservado por outra rodada não é enviado de novo', async () => {
    const j = await job();
    await NotificationJob.updateOne({ _id: j._id }, { claimedAt: NOON });
    await queue.runTick({ now: NOON });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('reserva esquecida (processo caiu no meio) é retomada depois de alguns minutos', async () => {
    const j = await job();
    await NotificationJob.updateOne({ _id: j._id }, { claimedAt: new Date(NOON.getTime() - 3 * MIN) });
    await queue.runTick({ now: NOON });
    expect(deliverSpy).toHaveBeenCalledTimes(1);
  });
});
