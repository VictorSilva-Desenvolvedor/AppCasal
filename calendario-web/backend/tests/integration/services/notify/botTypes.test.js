// Robô (catalogo-completo, UC16): pergunta pendente, pergunta vencendo,
// "confira", contador do dia e "como você está".
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const EmotionEntry = require('../../../../src/models/EmotionEntry');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const catalog = require('../../../../src/services/notify/catalog');
const { openPending } = require('../../../../src/services/bot/pending');
const { executeAction } = require('../../../../src/services/bot/execute');
const { answerNotice } = require('../../../../src/services/notify/answer');
const receiveModule = require('../../../../src/services/bot/receive');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-18';
const at = (hhmm, day = DAY) => zonedDateTime(day, hhmm);
const MIN = 60 * 1000;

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

const sent = (prefix = 'G.') => deliverSpy.mock.calls.map(([, n]) => n).filter((n) => n.type.startsWith(prefix));
const ask = async (now, guess = { type: 'createEvent', title: 'Aniversário da Ana' }) => {
  const msg = await BotMessage.create({ team: 'principal', author: me._id, text: 'aniversário da Ana dia 3' });
  return openPending({ team: 'principal', userId: me._id, messageId: msg._id, action: { type: 'createEvent', title: 'Aniversário da Ana' }, missing: ['recurrence'], question: 'O aniversário da Ana é todo ano?', guess, now });
};

describe('G.pergunta e G.pergunta-vencendo (UC16)', () => {
  test('sai 2 minutos depois, com "Responder"; 30 min antes de vencer, o palpite', async () => {
    const now = at('10:00');
    await ask(now);
    await queue.runTick({ now: new Date(now.getTime() + 2 * MIN) });
    const [q] = sent();
    expect(q).toMatchObject({ type: 'G.pergunta', title: 'O aniversário da Ana é todo ano?', body: 'Responda por aqui.', soundGroup: 'conversa' });
    expect(q.buttons.map((b) => b.code)).toEqual(['reply']);

    deliverSpy.mockClear();
    await queue.runTick({ now: new Date(now.getTime() + 30 * MIN) });
    expect(sent()).toEqual([expect.objectContaining({ type: 'G.pergunta-vencendo', title: 'Em 30 min eu gravo o palpite', body: 'Aniversário da Ana.' })]);
  });

  test('respondida antes, os dois somem', async () => {
    const now = at('10:00');
    await ask(now);
    await BotPending.deleteMany({});
    await queue.runTick({ now: new Date(now.getTime() + 2 * MIN) });
    await queue.runTick({ now: new Date(now.getTime() + 30 * MIN) });
    expect(sent()).toHaveLength(0);
    expect(await NotificationJob.countDocuments({ type: /^G\.pergunta/, status: 'canceled' })).toBe(2);
  });

  test('sem palpite seguro, sem o aviso de vencendo', async () => {
    await ask(at('10:00'), null);
    expect(await NotificationJob.countDocuments({ type: 'G.pergunta-vencendo' })).toBe(0);
  });

  test('pergunta trocada: o aviso da anterior some', async () => {
    const now = at('10:00');
    await ask(now);
    await ask(new Date(now.getTime() + MIN));
    await queue.runTick({ now: new Date(now.getTime() + 3 * MIN) });
    expect(sent('G.pergunta')).toHaveLength(1);
    expect(await NotificationJob.countDocuments({ type: 'G.pergunta', status: 'canceled' })).toBe(1);
  });

  test('"Responder" no aviso vai para o robô ligado à pergunta', async () => {
    const now = at('10:00');
    const pending = await ask(now);
    await queue.runTick({ now: new Date(now.getTime() + 2 * MIN) });
    const job = await NotificationJob.findOne({ type: 'G.pergunta', status: 'sent' });
    const receiveSpy = jest.spyOn(receiveModule, 'receive').mockResolvedValue({});
    const out = await answerNotice({ userId: me._id, jobId: job._id, action: 'reply', text: 'sim', now: new Date(now.getTime() + 3 * MIN) });
    expect(out.message).toBe('Respondido. Está na conversa.');
    expect(receiveSpy).toHaveBeenCalledWith(expect.objectContaining({ text: 'sim', replyTo: String(pending._id), authorId: String(me._id) }));
  });
});

describe('G.confira e G.confira-dia', () => {
  const guessed = (now, title = 'Dentista') =>
    executeAction({ type: 'createEvent', title, date: DAY, time: '15:00', ids: {} }, { team: 'principal', requesterId: me._id, needsReview: true, now });

  test('gravado com dúvida avisa; conferido antes, some', async () => {
    const now = at('11:00');
    const out = await guessed(now);
    expect(out.status).toBe('done');
    await queue.runTick({ now: new Date(now.getTime() + 2 * MIN) });
    expect(sent()).toEqual([expect.objectContaining({ type: 'G.confira', title: 'Gravei "Dentista"', body: 'Confira.' })]);

    deliverSpy.mockClear();
    await NotificationJob.deleteMany({});
    const again = await guessed(now, 'Mecânico');
    await BotAction.updateOne({ _id: again.action.id }, { needsReview: false });
    await queue.runTick({ now: new Date(now.getTime() + 2 * MIN) });
    expect(sent()).toHaveLength(0);
  });

  test('20h com o número e os nomes; não repete o mesmo número no dia seguinte', async () => {
    await guessed(at('09:00'));
    await NotificationJob.deleteMany({});
    await queue.planDay({ user: me, dayKey: DAY, now: at('00:10') });
    await queue.runTick({ now: at('20:00') });
    expect(sent()).toEqual([expect.objectContaining({ type: 'G.confira-dia', title: '1 item para conferir', body: 'Dentista.' })]);

    deliverSpy.mockClear();
    const next = '2026-12-19';
    await queue.planDay({ user: me, dayKey: next, now: at('00:10', next) });
    await queue.runTick({ now: at('20:00', next) });
    expect(sent()).toHaveLength(0);
  });
});

describe('G.como-esta (UC16)', () => {
  test('uma por faixa sem registro de humor; some quando registra', async () => {
    await EmotionEntry.create({ user: me._id, team: 'principal', day: DAY, period: 'manha', emotion: 'feliz', intensity: 3 });
    const entries = await catalog.getType('G.como-esta').lightPlan({ user: me, dayKey: DAY });
    expect(entries.map((e) => e.basis.period)).toEqual(['tarde', 'noite']);

    for (const e of entries) await queue.schedule({ ...e, type: 'G.como-esta', team: 'principal', user: me._id, day: DAY });
    await queue.runTick({ now: at('13:00') });
    expect(sent()).toEqual([expect.objectContaining({ type: 'G.como-esta', title: 'Como você está nesta tarde?', body: 'Um toque e pronto.' })]);

    deliverSpy.mockClear();
    await EmotionEntry.create({ user: me._id, team: 'principal', day: DAY, period: 'noite', emotion: 'feliz', intensity: 3 });
    await queue.runTick({ now: at('19:30') });
    expect(sent()).toHaveLength(0);
  });

  test('o toque abre a folha de emoções na tela inicial (UC6, emocoes-popup)', async () => {
    const entries = await catalog.getType('G.como-esta').lightPlan({ user: me, dayKey: DAY });
    expect(entries.every((e) => e.link === '/app?emocao=1')).toBe(true);
    await queue.schedule({ ...entries[1], type: 'G.como-esta', team: 'principal', user: me._id, day: DAY });
    await queue.runTick({ now: at('13:00') });
    expect(sent()).toEqual([expect.objectContaining({ type: 'G.como-esta', link: '/app?emocao=1' })]);
  });

  test('não há pergunta de madrugada (UC7, emocoes-popup)', async () => {
    const entries = await catalog.getType('G.como-esta').lightPlan({ user: me, dayKey: DAY });
    expect(entries.map((e) => e.basis.period)).toEqual(['manha', 'tarde', 'noite']);
  });
});
