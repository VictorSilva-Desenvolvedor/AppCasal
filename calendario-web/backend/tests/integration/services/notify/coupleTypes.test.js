// Casal, família E: bloco fechado e tarefa feita (avisos-essenciais, UC16, UC17).
// As ações rodam com o relógio de verdade; a rodada recebe a hora.
const db = require('../../../helpers/db');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const Settings = require('../../../../src/models/Settings');
const Notification = require('../../../../src/models/Notification');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { completeTask } = require('../../../../src/services/actions/completeTask');
const { makeActor } = require('../../../../src/services/actions/actor');

const MIN = 60 * 1000;

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);

beforeEach(async () => {
  // Hora de dia: o silêncio da noite não pode segurar os avisos do teste.
  fixDayClock();
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  releaseClock();
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const as = (user) => makeActor({ userId: user._id, team: 'principal', source: 'app' });
const task = (title, owner, extra = {}) =>
  TaskItem.create({ title, kind: 'diaria', period: 'manha', belongsTo: owner._id, createdBy: owner._id, team: 'principal', ...extra });
const done = (user, t, completed = true) => completeTask(as(user), { taskId: t._id, completed });
const jobsOf = (type) => NotificationJob.find({ type });
// Com o relógio de verdade, outros tipos (ex.: resumo da manhã) podem sair na
// mesma rodada: conta só os da família E.
const sent = () => deliverSpy.mock.calls.filter(([, n]) => n.type.startsWith('E.'));

describe('E.bloco-fechado (UC16)', () => {
  test('concluir a última da manhã da Maria agenda um aviso para o Victor, 2 minutos depois, e só um', async () => {
    const a = await task('Lavar louça', partner);
    const b = await task('Regar plantas', partner);
    await done(partner, a);
    expect(await jobsOf('E.bloco-fechado')).toHaveLength(0);
    await done(partner, b);

    const jobs = await jobsOf('E.bloco-fechado');
    expect(jobs).toHaveLength(1);
    expect(String(jobs[0].user)).toBe(String(me._id));
    const closedAt = (await TaskItem.findById(b._id)).completedAt;
    expect(jobs[0].sendAt.getTime()).toBe(closedAt.getTime() + 2 * MIN);
    expect(jobs[0].expiresAt.getTime() - jobs[0].sendAt.getTime()).toBe(120 * MIN);

    await queue.runTick({ now: jobs[0].sendAt });
    const [[to, notice]] = sent();
    expect(String(to)).toBe(String(me._id));
    expect(notice).toMatchObject({ title: 'Maria fechou a manhã', body: '2 de 2 tarefas feitas.', soundGroup: 'casal' });
  });

  test('desmarcar antes do envio cancela', async () => {
    const a = await task('Lavar louça', partner);
    await done(partner, a);
    const [job] = await jobsOf('E.bloco-fechado');
    await done(partner, a, false);
    await queue.runTick({ now: job.sendAt });
    expect(sent()).toHaveLength(0);
  });

  test('fechar o mesmo bloco de novo no mesmo dia não repete', async () => {
    const a = await task('Lavar louça', partner);
    await done(partner, a);
    const [job] = await jobsOf('E.bloco-fechado');
    await queue.runTick({ now: job.sendAt });
    await done(partner, a, false);
    await done(partner, a);
    expect(await NotificationJob.countDocuments({ type: 'E.bloco-fechado' })).toBe(1);
    expect(sent()).toHaveLength(1);
  });

  test('quem concluiu a última tarefa não recebe', async () => {
    const a = await task('Lavar louça', partner);
    await done(me, a);
    expect(await jobsOf('E.bloco-fechado')).toHaveLength(0);
  });

  test('tarefas sem bloco não agendam bloco fechado', async () => {
    for (const extra of [{ period: 'dia-todo' }, { kind: 'unica', period: 'dia-todo' }, { kind: 'semanal', period: 'dia-todo' }, { kind: 'mensal', period: 'dia-todo' }]) {
      await done(partner, await task('X', partner, extra));
    }
    expect(await jobsOf('E.bloco-fechado')).toHaveLength(0);
  });

  test('o aviso "Dia completo" antigo não é mais gravado', async () => {
    await done(partner, await task('Lavar louça', partner));
    await new Promise((r) => setTimeout(r, 200));
    expect(await Notification.countDocuments({ category: 'tarefa-dia' })).toBe(0);
  });

  test('respeita a chave de desligar do que o parceiro fez', async () => {
    await Settings.create({ user: me._id, notifyOnPartnerActivity: false });
    await done(partner, await task('Lavar louça', partner));
    // Desligado pela pessoa: nem entra na fila (ajustes-de-avisos).
    expect(await jobsOf('E.bloco-fechado')).toHaveLength(0);
    expect(sent()).toHaveLength(0);
  });
});

describe('E.tarefa-feita (UC17)', () => {
  test('concluída às 22h30, dentro do silêncio: o aviso é criado e fica segurado, sem sair', async () => {
    fixDayClock('2026-12-19T01:30:00.000Z'); // 22h30 em São Paulo
    await done(partner, await task('Comprar ração', partner, { kind: 'unica', period: 'dia-todo' }));
    const [job] = await jobsOf('E.tarefa-feita');
    expect(job).toBeTruthy();
    await queue.runTick({ now: new Date(job.sendAt.getTime() + 30 * 60 * 1000) });
    expect(sent()).toHaveLength(0);
    expect((await NotificationJob.findById(job._id)).status).toBe('pending');
  });

  test('concluir uma tarefa sem bloco agenda o aviso ao par com o título, 2 minutos depois', async () => {
    const t = await task('Comprar ração', partner, { kind: 'unica', period: 'dia-todo' });
    await done(partner, t);
    const [job] = await jobsOf('E.tarefa-feita');
    expect(String(job.user)).toBe(String(me._id));
    await queue.runTick({ now: job.sendAt });
    expect(sent()[0][1]).toMatchObject({ title: 'Maria concluiu uma tarefa', body: 'Comprar ração.', soundGroup: 'casal' });
  });

  test('"o dia todo", semanal e mensal também; tarefa de bloco não', async () => {
    await done(partner, await task('A', partner, { period: 'dia-todo' }));
    await done(partner, await task('B', partner, { kind: 'semanal', period: 'dia-todo' }));
    await done(partner, await task('C', partner, { kind: 'mensal', period: 'dia-todo' }));
    await done(partner, await task('D', partner));
    await task('E', partner); // o bloco da manhã não fecha
    expect(await NotificationJob.countDocuments({ type: 'E.tarefa-feita' })).toBe(3);
  });

  test('desmarcar antes do envio cancela', async () => {
    const t = await task('Comprar ração', partner, { kind: 'unica', period: 'dia-todo' });
    await done(partner, t);
    const [job] = await jobsOf('E.tarefa-feita');
    await done(partner, t, false);
    await queue.runTick({ now: job.sendAt });
    expect(sent()).toHaveLength(0);
  });

  test('quem concluiu não recebe, mesmo sendo da lista do outro', async () => {
    const t = await task('Comprar ração', partner, { kind: 'unica', period: 'dia-todo' });
    await done(me, t);
    const jobs = await jobsOf('E.tarefa-feita');
    expect(jobs.map((j) => String(j.user))).toEqual([String(partner._id)]);
  });

  test('a chave de desligar "o que o parceiro fez" vale', async () => {
    await Settings.create({ user: me._id, notifyOnPartnerActivity: false });
    await done(partner, await task('Comprar ração', partner, { kind: 'unica', period: 'dia-todo' }));
    // Desligado pela pessoa: nem entra na fila (ajustes-de-avisos).
    expect(await jobsOf('E.tarefa-feita')).toHaveLength(0);
    expect(sent()).toHaveLength(0);
  });
});
