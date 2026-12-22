// Botões no aviso (botoes-no-aviso, UC1): o tipo declara os botões no
// catalog, e eles viajam no aviso por `deliver`, no máximo três, com código e
// rótulo. `deliver` é simulado na rodada.
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const NotificationJob = require('../../../src/models/NotificationJob');
const queue = require('../../../src/services/notify/queue');
const catalog = require('../../../src/services/notify/catalog');
const notify = require('../../../src/services/notify/deliver');

const MIN = 60 * 1000;
// 12:00 em São Paulo
const NOON = new Date('2026-12-18T15:00:00Z');

const FOUR_BUTTONS = {
  code: 'G.teste-botoes',
  family: 'G',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.test,
  validityMs: 60 * MIN,
  buttons: () => [
    { code: 'done', label: 'Feito' },
    { code: 'reply', label: 'Responder' },
    { code: 'open', label: 'Abrir' },
    { code: 'extra', label: 'Quarto' },
  ],
  build: () => ({ title: 'Com botões', body: 'Teste' }),
};

const SNOOZABLE = {
  code: 'G.teste-adiar',
  family: 'G',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.test,
  validityMs: 60 * MIN,
  // Até as 13h: depois das 12h, adiar 1h passaria do limite.
  snoozeUntil: () => new Date('2026-12-18T16:00:00Z'),
  buttons: () => [catalog.BUTTONS.done, catalog.BUTTONS.snooze],
  build: () => ({ title: 'Adiável', body: 'Teste' }),
};

let me;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  [FOUR_BUTTONS, SNOOZABLE].forEach(catalog.defineType);
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});

afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  [FOUR_BUTTONS, SNOOZABLE].forEach((t) => catalog.removeType(t.code));
  await db.closeDatabase();
});

const scheduleAt = (type, sendAt) =>
  queue.schedule({ team: 'principal', user: me._id, type, key: `${type}:${sendAt.getTime()}`, sendAt });

describe('botões no aviso (UC1)', () => {
  test('os botões do tipo viajam no aviso, no máximo três, com código e rótulo', async () => {
    const job = await scheduleAt('G.teste-botoes', NOON);
    await queue.runTick({ now: NOON });

    const notice = deliverSpy.mock.calls[0][1];
    expect(notice.buttons).toEqual([
      { code: 'done', label: 'Feito' },
      { code: 'reply', label: 'Responder' },
      { code: 'open', label: 'Abrir' },
    ]);
    // O aviso enviado guarda quais botões foram, para a rota conferir depois.
    const sent = await NotificationJob.findById(job._id);
    expect(sent.actions).toEqual(['done', 'reply', 'open']);
  });

  test('tipo sem botões manda só "Abrir" (decisão A, 22/12/2026)', async () => {
    await scheduleAt('G.teste', NOON);
    await queue.runTick({ now: NOON });
    expect(deliverSpy.mock.calls[0][1].buttons).toEqual([{ code: 'open', label: 'Abrir' }]);
  });

  test('"Adiar 1h" só aparece enquanto a volta cabe no limite do tipo', async () => {
    await scheduleAt('G.teste-adiar', new Date(NOON.getTime() - 30 * MIN));
    await queue.runTick({ now: new Date(NOON.getTime() - 30 * MIN) });
    expect(deliverSpy.mock.calls[0][1].buttons.map((b) => b.code)).toEqual(['done', 'snooze']);

    deliverSpy.mockClear();
    await scheduleAt('G.teste-adiar', new Date(NOON.getTime() + 10 * MIN));
    await queue.runTick({ now: new Date(NOON.getTime() + 10 * MIN) });
    expect(deliverSpy.mock.calls[0][1].buttons.map((b) => b.code)).toEqual(['done']);
  });

  test('"Adiar 1h" some depois de três adiamentos', async () => {
    const job = await scheduleAt('G.teste-adiar', new Date(NOON.getTime() - 30 * MIN));
    await NotificationJob.updateOne({ _id: job._id }, { $set: { snoozeCount: 3 } });
    await queue.runTick({ now: new Date(NOON.getTime() - 30 * MIN) });
    expect(deliverSpy.mock.calls[0][1].buttons.map((b) => b.code)).toEqual(['done']);
  });
});

describe('normalizeNotice', () => {
  test('corta em três e descarta botão sem código ou sem rótulo', () => {
    const ready = notify.normalizeNotice({
      title: 'x',
      buttons: [
        { code: 'done', label: 'Feito' },
        { code: '', label: 'Sem código' },
        { code: 'snooze' },
        { code: 'reply', label: 'Responder' },
        { code: 'open', label: 'Abrir' },
        { code: 'extra', label: 'Quarto' },
      ],
    });
    expect(ready.buttons).toEqual([
      { code: 'done', label: 'Feito' },
      { code: 'reply', label: 'Responder' },
      { code: 'open', label: 'Abrir' },
    ]);
  });

  test('sem botões, lista vazia', () => {
    expect(notify.normalizeNotice({ title: 'x' }).buttons).toEqual([]);
  });
});
