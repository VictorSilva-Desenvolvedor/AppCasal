// Botões úteis nos avisos de tarefas e resumos (botoes-no-aviso, 23/12/2026):
// cada tarefa (ou hábito) ganha o próprio botão "✓ <nome>", com o id no
// código (`done:<id>`), até caber em três; "Ver todas" abre a folha marcável;
// "+1" no parcial de quantidade. Marcar um item da lista: o aviso some e, se
// sobrou item, volta em silêncio só com o que falta. `deliver` é simulado.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const catalog = require('../../../../src/services/notify/catalog');
const { answerNotice } = require('../../../../src/services/notify/answer');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-23';
const sp = (hhmm) => zonedDateTime(DAY, hhmm);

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
});
afterEach(async () => {
  jest.restoreAllMocks();
  await db.clearDatabase();
});

const sent = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([, n]) => n);
const codesOf = (type) => sent(type).map((n) => n.buttons.map((b) => b.code));
const task = (title, order = 0) =>
  TaskItem.create({ title, order, kind: 'diaria', period: 'manha', belongsTo: me._id, createdBy: me._id, team: 'principal' });
const habit = (extra = {}) =>
  Habit.create({ name: 'Academia', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal', ...extra });

async function openPeriod() {
  await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
  await queue.runTick({ now: sp('08:00') });
  return NotificationJob.findOne({ type: 'C.abre-periodo', status: 'sent' });
}

describe('C.abre-periodo e C.fecha-periodo: um botão por tarefa', () => {
  test('uma tarefa: "Feito" (com o id) e "Adiar 1h"', async () => {
    const t = await task('Tirar lixo');
    await openPeriod();
    expect(codesOf('C.abre-periodo')).toEqual([[`done:${t._id}`, 'snooze']]);
    expect(sent('C.abre-periodo')[0].buttons[0].label).toBe('Feito');
  });

  test('duas tarefas: "✓" de cada uma e "Adiar 1h"', async () => {
    const a = await task('Lavar louça', 0);
    const b = await task('Regar plantas', 1);
    await openPeriod();
    expect(codesOf('C.abre-periodo')).toEqual([[`done:${a._id}`, `done:${b._id}`, 'snooze']]);
    expect(sent('C.abre-periodo')[0].buttons.map((x) => x.label)).toEqual(['✓ Lavar louça', '✓ Regar plantas', 'Adiar 1h']);
  });

  test('três ou mais: as duas primeiras e "Ver todas", que abre a folha marcável', async () => {
    const a = await task('Arrumar a cama e trocar o lençol', 0);
    const b = await task('Regar plantas', 1);
    await task('Tirar lixo', 2);
    await openPeriod();
    const [notice] = sent('C.abre-periodo');
    expect(notice.buttons.map((x) => x.code)).toEqual([`done:${a._id}`, `done:${b._id}`, 'open']);
    expect(notice.buttons[0].label.length).toBeLessThanOrEqual(18);
    expect(notice.buttons[2].label).toBe('Ver todas');
    expect(notice.link).toBe('/app?marcar=tarefas-manha');
  });

  test('"✓" conclui só aquela tarefa; tocar de novo dá a mesma resposta', async () => {
    const a = await task('Lavar louça', 0);
    const b = await task('Regar plantas', 1);
    const job = await openPeriod();

    const first = await answerNotice({ userId: me._id, jobId: job._id, action: `done:${b._id}`, now: sp('08:05') });
    const again = await answerNotice({ userId: me._id, jobId: job._id, action: `done:${b._id}`, now: sp('08:06') });

    expect(first).toEqual({ status: 'answered', action: `done:${b._id}`, message: 'Tarefa concluída.' });
    expect(again).toEqual(first);
    expect((await TaskItem.findById(b._id)).completed).toBe(true);
    expect((await TaskItem.findById(a._id)).completed).toBe(false);
  });

  test('sobrou tarefa: o aviso volta em silêncio só com o que falta', async () => {
    const a = await task('Lavar louça', 0);
    const b = await task('Regar plantas', 1);
    const job = await openPeriod();
    await answerNotice({ userId: me._id, jobId: job._id, action: `done:${b._id}`, now: sp('08:05') });

    const next = await NotificationJob.findOne({ type: 'C.abre-periodo', status: 'pending' });
    expect(next).toEqual(expect.objectContaining({ followUp: true, tag: job.tag }));
    await queue.runTick({ now: sp('08:06') });

    const [, again] = sent('C.abre-periodo');
    expect(again.title).toBe('Manhã: 1 tarefa');
    expect(again.soundGroup).toBe('sistema');
    expect(again.buttons.map((x) => x.code)).toEqual([`done:${a._id}`, 'snooze']);
  });

  test('marcou a última: nada volta', async () => {
    const a = await task('Lavar louça');
    const job = await openPeriod();
    await answerNotice({ userId: me._id, jobId: job._id, action: `done:${a._id}`, now: sp('08:05') });
    expect(await NotificationJob.countDocuments({ type: 'C.abre-periodo', status: 'pending' })).toBe(0);
  });

  test('já concluída pela tela antes do toque: "Já estava feita."', async () => {
    const a = await task('Lavar louça', 0);
    const b = await task('Regar plantas', 1);
    const job = await openPeriod();
    await TaskItem.updateOne({ _id: b._id }, { completed: true, completedAt: new Date() });
    const res = await answerNotice({ userId: me._id, jobId: job._id, action: `done:${b._id}`, now: sp('08:05') });
    expect(res.message).toBe('Já estava feita.');
    expect((await TaskItem.findById(a._id)).completed).toBe(false);
  });

  test('código de outro item que o aviso não mostrou: recusado', async () => {
    await task('Lavar louça');
    const outra = await TaskItem.create({ title: 'Outra', kind: 'unica', belongsTo: me._id, createdBy: me._id, team: 'principal' });
    const job = await openPeriod();
    await expect(answerNotice({ userId: me._id, jobId: job._id, action: `done:${outra._id}`, now: sp('08:05') })).rejects.toMatchObject({
      code: 'BAD_ACTION',
    });
  });

  test('aviso antigo, com o "done" de antes: continua valendo', async () => {
    const t = await task('Tirar lixo');
    const job = await openPeriod();
    await NotificationJob.updateOne({ _id: job._id }, { actions: ['done', 'snooze'] });
    await answerNotice({ userId: me._id, jobId: job._id, action: 'done', now: sp('08:05') });
    expect((await TaskItem.findById(t._id)).completed).toBe(true);
  });
});

describe('H.manha: as tarefas de hoje', () => {
  async function sendMorning() {
    const [entry] = await catalog.getType('H.manha').planDay({ user: me, dayKey: DAY });
    await queue.schedule({ ...entry, type: 'H.manha', team: 'principal', user: me._id, day: DAY });
    await queue.runTick({ now: sp('07:00') });
    return NotificationJob.findOne({ type: 'H.manha', status: 'sent' });
  }

  test('"✓" das tarefas e "Ver todas"; marcar conclui', async () => {
    const a = await task('Lavar louça', 0);
    const b = await task('Regar plantas', 1);
    await task('Tirar lixo', 2);
    const job = await sendMorning();
    const [notice] = sent('H.manha');
    expect(notice.buttons.map((x) => x.code)).toEqual([`done:${a._id}`, `done:${b._id}`, 'open']);
    expect(notice.link).toBe('/app?marcar=tarefas');

    await answerNotice({ userId: me._id, jobId: job._id, action: `done:${a._id}`, now: sp('07:05') });
    expect((await TaskItem.findById(a._id)).completed).toBe(true);
  });

  test('sem tarefa: "Abrir"', async () => {
    await habit();
    await sendMorning();
    expect(codesOf('H.manha')).toEqual([['open']]);
  });
});

describe('B.sequencia-em-risco: um botão por hábito', () => {
  async function sendRisk() {
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    await queue.runTick({ now: sp('21:00') });
    return NotificationJob.findOne({ type: 'B.sequencia-em-risco', status: 'sent' });
  }

  test('dois hábitos simples: "✓" de cada e "Ver todas"; marcar faz o check-in', async () => {
    const a = await habit({ currentStreak: 4 });
    const b = await habit({ name: 'Leitura', currentStreak: 3 });
    const job = await sendRisk();
    const [notice] = sent('B.sequencia-em-risco');
    expect(notice.buttons.map((x) => x.code)).toEqual([`done:${a._id}`, `done:${b._id}`, 'open']);
    expect(notice.link).toBe('/app?marcar=habitos');

    await answerNotice({ userId: me._id, jobId: job._id, action: `done:${b._id}`, now: sp('21:05') });
    expect(await HabitCheckin.countDocuments({ habit: b._id, day: DAY })).toBe(1);
  });

  test('um só: "Feito"', async () => {
    const a = await habit({ currentStreak: 4 });
    await sendRisk();
    expect(codesOf('B.sequencia-em-risco')).toEqual([[`done:${a._id}`, 'open']]);
  });
});

describe('B.parcial: "+1"', () => {
  test('soma 1 à meta de quantidade do dia; tocar de novo não soma outra vez', async () => {
    const h = await habit({ name: 'Água', goalType: 'quantitativo', targetValue: 8, unit: 'copos' });
    await HabitCheckin.create({ habit: h._id, user: me._id, day: DAY, team: 'principal', value: 3 });
    const [entry] = await catalog.getType('B.parcial').planDay({ user: me, dayKey: DAY });
    await queue.schedule({ ...entry, type: 'B.parcial', team: 'principal', user: me._id, day: DAY });
    await queue.runTick({ now: sp('12:00') });
    const job = await NotificationJob.findOne({ type: 'B.parcial', status: 'sent' });
    expect(codesOf('B.parcial')).toEqual([[`plus1:${h._id}`, 'open']]);
    expect(sent('B.parcial')[0].buttons[0].label).toBe('+1 copos');

    const res = await answerNotice({ userId: me._id, jobId: job._id, action: `plus1:${h._id}`, now: sp('12:05') });
    await answerNotice({ userId: me._id, jobId: job._id, action: `plus1:${h._id}`, now: sp('12:06') });

    expect(res.message).toBe('Água: 4 de 8 copos.');
    const total = (await HabitCheckin.find({ habit: h._id, day: DAY })).reduce((s, c) => s + c.value, 0);
    expect(total).toBe(4);
  });
});
