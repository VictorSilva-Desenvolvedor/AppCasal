// Botões dos tipos essenciais (botoes-no-aviso, UC9): hábito na hora,
// sequência em risco e fim de período. `deliver` é simulado.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-17';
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
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const habit = (extra = {}) =>
  Habit.create({ name: 'Academia', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal', ...extra });
const task = (title) =>
  TaskItem.create({ title, kind: 'diaria', period: 'manha', belongsTo: me._id, createdBy: me._id, team: 'principal' });
const plan = () => queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
const buttonsOf = (type) =>
  deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([, n]) => n.buttons.map((b) => b.code));

describe('B.na-hora', () => {
  test('hábito simples: "Feito" e "Adiar 1h"', async () => {
    await habit({ reminderTime: '18:00' });
    await plan();
    await queue.runTick({ now: sp('18:00') });
    expect(buttonsOf('B.na-hora')).toEqual([['done', 'snooze']]);
  });

  test('hábito de quantidade: "Abrir" no lugar de "Feito"', async () => {
    await habit({ reminderTime: '18:00', goalType: 'quantitativo', targetValue: 8, unit: 'copos' });
    await plan();
    await queue.runTick({ now: sp('18:00') });
    expect(buttonsOf('B.na-hora')).toEqual([['open', 'snooze']]);
  });

  test('de casal e espelhado também têm "Feito"', async () => {
    await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    await habit({ reminderTime: '18:00', type: 'casal', owner: null });
    await habit({ name: 'Leitura', reminderTime: '18:00', type: 'espelhado', owner: null });
    await plan();
    await queue.runTick({ now: sp('18:00') });
    await queue.runTick({ now: sp('18:10') });
    const mine = deliverSpy.mock.calls.filter(([u, n]) => String(u) === String(me._id) && n.type === 'B.na-hora');
    expect(mine.map(([, n]) => n.buttons.map((b) => b.code))).toEqual([['done', 'snooze'], ['done', 'snooze']]);
  });
});

describe('B.sequencia-em-risco', () => {
  // 23/12/2026: um "✓" por hábito de um toque e "Ver todas" (itemButtons.test.js).
  test('um hábito simples em risco: "Feito" e "Abrir"', async () => {
    const h = await habit({ currentStreak: 4 });
    await plan();
    await queue.runTick({ now: sp('21:00') });
    expect(buttonsOf('B.sequencia-em-risco')).toEqual([[`done:${h._id}`, 'open']]);
  });

  test('dois em risco: um "✓" para cada e "Ver todas"', async () => {
    const a = await habit({ currentStreak: 4 });
    const b = await habit({ name: 'Leitura', currentStreak: 3 });
    await plan();
    await queue.runTick({ now: sp('21:00') });
    expect(buttonsOf('B.sequencia-em-risco')).toEqual([[`done:${a._id}`, `done:${b._id}`, 'open']]);
  });
});

describe('C.fecha-periodo', () => {
  test('uma tarefa pendente: "Feito" (o "Adiar" não cabe mais no período)', async () => {
    const t = await task('Tirar lixo');
    await plan();
    await queue.runTick({ now: sp('11:30') });
    expect(buttonsOf('C.fecha-periodo')).toEqual([[`done:${t._id}`, 'open']]);
  });

  test('três pendentes: as duas primeiras e "Ver todas"', async () => {
    const ids = [];
    for (const t of ['Lavar louça', 'Regar plantas', 'Tirar lixo']) ids.push(String((await task(t))._id));
    await plan();
    await queue.runTick({ now: sp('11:30') });
    expect(buttonsOf('C.fecha-periodo')).toEqual([[`done:${ids[0]}`, `done:${ids[1]}`, 'open']]);
  });

  test('"Feito" conclui a única tarefa pendente', async () => {
    const t = await task('Tirar lixo');
    await plan();
    await queue.runTick({ now: sp('11:30') });
    const job = await NotificationJob.findOne({ type: 'C.fecha-periodo', status: 'sent' });
    const { answerNotice } = require('../../../../src/services/notify/answer');

    const res = await answerNotice({ userId: me._id, jobId: job._id, action: `done:${t._id}`, now: sp('11:35') });

    expect(res.status).toBe('answered');
    expect((await TaskItem.findById(t._id)).completed).toBe(true);
  });
});
