// O lote da manhã (texto-por-ia, UC8) e o registro de cada chamada (UC12):
// uma chamada por pessoa, a linha aprovada guardada em cada aviso; rodar de
// novo não gasta outra chamada. IA de mentira.
const db = require('../../../../helpers/db');
const User = require('../../../../../src/models/User');
const Habit = require('../../../../../src/models/Habit');
const Event = require('../../../../../src/models/Event');
const Settings = require('../../../../../src/models/Settings');
const AiUsage = require('../../../../../src/models/AiUsage');
const NotifyTextRun = require('../../../../../src/models/NotifyTextRun');
const NotificationJob = require('../../../../../src/models/NotificationJob');
const queue = require('../../../../../src/services/notify/queue');
const batch = require('../../../../../src/services/notify/text/batch');
const { useFakeNotifyAi, notifyAiWrites, notifyAiFails } = require('../../../../helpers/fakeNotifyAi');
const { zonedDateTime } = require('../../../../../src/utils/dayKey');

const DAY = '2026-12-18';
const sp = (hhmm) => zonedDateTime(DAY, hhmm);
const MORNING = sp('06:30');

let me;
let partner;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
afterEach(db.clearDatabase);
useFakeNotifyAi();

const LINES = ['Vai lá, que hoje conta.', 'Separa a roupa e segue o plano.', 'Respira e chega com calma.', 'Dá para encaixar antes do jantar.'];
// Uma linha diferente por aviso.
const distinct = (notices) => Object.fromEntries(notices.map((n, i) => [n.id, [LINES[i % LINES.length]]]));

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  await Habit.create({ name: 'Academia', type: 'individual', owner: me._id, reminderTime: '18:00', createdBy: me._id, team: 'principal' });
  await Habit.create({ name: 'Leitura', type: 'individual', owner: partner._id, reminderTime: '21:00', createdBy: partner._id, team: 'principal' });
  await Event.create({ title: 'Dentista', date: new Date(`${DAY}T00:00:00Z`), time: '15:00', creator: me._id, team: 'principal' });
  await queue.planDayForAll({ dayKey: DAY, now: sp('00:10') });
});

const aiJobs = (user) => NotificationJob.find({ user: user._id, type: { $in: ['A.1h', 'A.15min', 'A.na-hora', 'B.na-hora'] } }).sort({ sendAt: 1 });

test('uma chamada por pessoa; a linha aprovada fica em cada aviso com o tom e a assinatura', async () => {
  const spy = notifyAiWrites(distinct);
  const totals = await batch.writeForAll({ now: MORNING, kind: 'morning' });
  expect(spy).toHaveBeenCalledTimes(2);
  expect(totals.calls).toBe(2);

  const mine = await aiJobs(me);
  expect(mine.map((j) => j.type)).toEqual(['A.1h', 'A.15min', 'A.na-hora', 'B.na-hora']);
  for (const job of mine) {
    expect(LINES).toContain(job.aiLine);
    expect(job.aiFactsKey).toBeTruthy();
    expect(job.aiTone).toBe('carinhoso');
  }
  // O pedido leva o título pronto e os fatos.
  const [{ prompt }] = spy.mock.calls[0];
  const { notices } = JSON.parse(prompt.user);
  expect(notices[0]).toMatchObject({ type: 'A.1h', title: 'Dentista às 15h, em 1 hora', facts: { item: 'Dentista', time: '15h' } });
});

test('rodar de novo não gasta segunda chamada', async () => {
  const spy = notifyAiWrites(distinct);
  await batch.writeForUser({ user: me, now: MORNING, kind: 'morning' });
  await batch.writeForUser({ user: me, now: MORNING, kind: 'morning' });
  expect(spy).toHaveBeenCalledTimes(1);
});

test('o tom da pessoa vai no pedido', async () => {
  await Settings.create({ user: me._id, notify: { tone: 'direto', savedAt: new Date() } });
  const spy = notifyAiWrites(distinct);
  await batch.writeForUser({ user: me, now: MORNING, kind: 'morning' });
  const { notices } = JSON.parse(spy.mock.calls[0][0].prompt.user);
  expect(notices.every((n) => n.tone === 'direto')).toBe(true);
});

test('opção reprovada pelo conferente ou repetida dá lugar à seguinte; nenhuma boa: sem linha, com o motivo', async () => {
  notifyAiWrites((notices) => ({
    [notices[0].id]: ['Amanhã tem mais.', 'Vai lá, que hoje conta.'],
    [notices[1].id]: ['Vai lá, que hoje conta mesmo.', 'Respira e chega com calma.'],
    [notices[2].id]: ['Às 16h começa.'],
  }));
  await batch.writeForUser({ user: me, now: MORNING, kind: 'morning' });
  const [oneHour, fifteen, now, habit] = await aiJobs(me);
  expect(oneHour.aiLine).toBe('Vai lá, que hoje conta.');
  expect(fifteen.aiLine).toBe('Respira e chega com calma.');
  expect(now).toMatchObject({ aiLine: '', aiReason: 'check:number' });
  expect(habit).toMatchObject({ aiLine: '', aiReason: 'no-line' });

  // O registro da chamada (UC12): fornecedor, tempo, tokens, avisos e descartes.
  const [run] = await NotifyTextRun.find({ user: me._id });
  expect(run).toMatchObject({ kind: 'morning', provider: 'gemini', model: 'gemini-3.5-flash-lite', inputTokens: 1200, outputTokens: 150, notices: 4, accepted: 2, error: null });
  expect(run.discards).toEqual({ 'check:day': 1, repeat: 1, 'check:number': 1 });
});

test('cada chamada soma no AiUsage com o motivo "notify", separado do robô', async () => {
  notifyAiWrites(distinct);
  await batch.writeForAll({ now: MORNING, kind: 'morning' });
  const rows = await AiUsage.find({ team: 'principal' }).lean();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ purpose: 'notify', provider: 'gemini', calls: 2, failures: 0, inputTokens: 2400, outputTokens: 300 });
});

test('IA falhou: avisos sem linha, a falha conta e fica registrada', async () => {
  notifyAiFails('timeout');
  await batch.writeForUser({ user: me, now: MORNING, kind: 'morning' });
  const jobs = await aiJobs(me);
  expect(jobs.every((j) => j.aiLine === '' && j.aiReason === 'timeout')).toBe(true);
  const [usage] = await AiUsage.find({ purpose: 'notify' });
  expect(usage).toMatchObject({ calls: 1, failures: 1 });
  const [run] = await NotifyTextRun.find({ user: me._id });
  expect(run.error).toBe('timeout');
});

test('IA desligada: nenhuma chamada e nada muda', async () => {
  process.env.NOTIFY_AI_ENABLED = 'false';
  const spy = notifyAiWrites(distinct);
  expect(await batch.writeForAll({ now: MORNING, kind: 'morning' })).toMatchObject({ calls: 0, skipped: 'off' });
  expect(spy).not.toHaveBeenCalled();
});

test('opções todas reprovadas: o lote pequeno não pede de novo para os mesmos fatos; falha da chamada pede', async () => {
  const spy = notifyAiWrites((notices) => Object.fromEntries(notices.map((n) => [n.id, ['Amanhã tem mais.']])));
  await batch.writeForUser({ user: me, now: MORNING, kind: 'morning' });
  expect(spy).toHaveBeenCalledTimes(1);
  await batch.writeForUser({ user: me, now: sp('13:00'), kind: 'refresh' });
  expect(spy).toHaveBeenCalledTimes(1);

  await NotificationJob.updateMany({ user: me._id }, { $set: { aiFactsKey: null, aiReason: '' } });
  const failing = notifyAiFails('http-503');
  await batch.writeForUser({ user: me, now: sp('13:00'), kind: 'refresh' });
  await batch.writeForUser({ user: me, now: sp('13:30'), kind: 'refresh' });
  expect(failing).toHaveBeenCalledTimes(3);
});
