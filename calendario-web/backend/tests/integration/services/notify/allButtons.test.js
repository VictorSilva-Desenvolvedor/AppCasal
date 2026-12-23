// Botões em quase todos os avisos (botoes-no-aviso, decisão A de 22/12/2026):
// "Como você está?" registra o humor pelo próprio aviso; o começo do período
// ganha "Feito"/"Abrir" e "Adiar 1h"; quem não declara botão ganha "Abrir".
// `deliver` é simulado.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const EmotionEntry = require('../../../../src/models/EmotionEntry');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const catalog = require('../../../../src/services/notify/catalog');
const { answerNotice } = require('../../../../src/services/notify/answer');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-22';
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

const buttonsOf = (type) =>
  deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([, n]) => n.buttons.map((b) => b.code));
const task = (title) =>
  TaskItem.create({ title, kind: 'diaria', period: 'manha', belongsTo: me._id, createdBy: me._id, team: 'principal' });

describe('C.abre-periodo', () => {
  // 23/12/2026: um botão por tarefa, com o id no código (itemButtons.test.js).
  test('uma tarefa: "Feito" e "Adiar 1h"', async () => {
    const t = await task('Tirar lixo');
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    await queue.runTick({ now: sp('08:00') });
    expect(buttonsOf('C.abre-periodo')).toEqual([[`done:${t._id}`, 'snooze']]);
  });

  test('duas: um "✓" para cada e "Adiar 1h"', async () => {
    const ids = [];
    for (const t of ['Lavar louça', 'Regar plantas']) ids.push(String((await task(t))._id));
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    await queue.runTick({ now: sp('08:00') });
    expect(buttonsOf('C.abre-periodo')).toEqual([[`done:${ids[0]}`, `done:${ids[1]}`, 'snooze']]);
  });

  test('"Feito" conclui a única tarefa', async () => {
    const t = await task('Tirar lixo');
    await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
    await queue.runTick({ now: sp('08:00') });
    const job = await NotificationJob.findOne({ type: 'C.abre-periodo', status: 'sent' });

    await answerNotice({ userId: me._id, jobId: job._id, action: `done:${t._id}`, now: sp('08:05') });

    expect((await TaskItem.findById(t._id)).completed).toBe(true);
  });
});

describe('G.como-esta: humor pelo aviso', () => {
  async function sendQuestion() {
    const entries = await catalog.getType('G.como-esta').lightPlan({ user: me, dayKey: DAY });
    const tarde = entries.find((e) => e.basis.period === 'tarde');
    await queue.schedule({ ...tarde, type: 'G.como-esta', team: 'principal', user: me._id, day: DAY });
    await queue.runTick({ now: sp('13:00') });
    return NotificationJob.findOne({ type: 'G.como-esta', status: 'sent' });
  }

  test('três botões de humor', async () => {
    await sendQuestion();
    expect(buttonsOf('G.como-esta')).toEqual([['humor-bem', 'humor-meio', 'humor-mal']]);
    const labels = deliverSpy.mock.calls[0][1].buttons.map((b) => b.label);
    expect(labels).toEqual(['Bem', 'Mais ou menos', 'Mal']);
  });

  test.each([
    ['humor-bem', 'feliz'],
    ['humor-meio', 'indiferente'],
    ['humor-mal', 'triste'],
  ])('%s registra %s na faixa do aviso', async (action, emotion) => {
    const job = await sendQuestion();

    const res = await answerNotice({ userId: me._id, jobId: job._id, action, now: sp('13:05') });

    expect(res).toEqual(expect.objectContaining({ status: 'answered', message: 'Emoção registrada.' }));
    const entries = await EmotionEntry.find({ user: me._id });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toEqual(expect.objectContaining({ day: DAY, period: 'tarde', emotion, intensity: 3 }));
  });

  test('tocar duas vezes registra uma vez só', async () => {
    const job = await sendQuestion();
    const first = await answerNotice({ userId: me._id, jobId: job._id, action: 'humor-bem', now: sp('13:05') });
    const second = await answerNotice({ userId: me._id, jobId: job._id, action: 'humor-bem', now: sp('13:06') });

    expect(second).toEqual(first);
    expect(await EmotionEntry.countDocuments({ user: me._id })).toBe(1);
  });

  test('já registrou no app antes do toque: não registra de novo', async () => {
    const job = await sendQuestion();
    await EmotionEntry.create({ user: me._id, team: 'principal', day: DAY, period: 'tarde', emotion: 'calmo', intensity: 4 });

    const res = await answerNotice({ userId: me._id, jobId: job._id, action: 'humor-mal', now: sp('13:05') });

    expect(res.message).toBe('Já estava registrado.');
    expect(await EmotionEntry.countDocuments({ user: me._id })).toBe(1);
  });
});

describe('"Abrir" para quem não declara botão', () => {
  test('tipo sem botões ganha "Abrir"', async () => {
    const def = catalog.getType('H.placar');
    expect(def.buttons).toBeUndefined();
    expect(await catalog.buttonsFor(def, {}, {})).toEqual([catalog.BUTTONS.open]);
  });

  test('todos os tipos sem botões próprios saem com "Abrir"', async () => {
    const bare = catalog.listTypes().filter((d) => !d.buttons);
    expect(bare.length).toBeGreaterThan(10);
    for (const def of bare) expect(await catalog.buttonsFor(def, {}, {})).toEqual([catalog.BUTTONS.open]);
  });

  test('"Abrir" não passa pelo servidor', async () => {
    await NotificationJob.create({
      team: 'principal', user: me._id, type: 'H.placar', key: 'k', sendAt: sp('20:00'), expiresAt: sp('23:00'),
      status: 'sent', sentAt: sp('20:00'), actions: ['open'], priority: 60, family: 'H', soundGroup: 'sistema',
    });
    const job = await NotificationJob.findOne({ key: 'k' });
    await expect(answerNotice({ userId: me._id, jobId: job._id, action: 'open', now: sp('20:05') })).rejects.toMatchObject({ status: 400 });
  });
});
