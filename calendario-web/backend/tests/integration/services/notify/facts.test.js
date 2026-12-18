// Fatos do aviso (catalogo-completo, UC3): o aviso guarda os fatos com que foi
// montado; o mesmo fato com o mesmo valor não sai duas vezes no dia.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const MIN = 60 * 1000;
let value = 3;
const FACT_TYPE = {
  code: 'B.teste-fato',
  family: 'B',
  soundGroup: 'sistema',
  priority: catalog.PRIORITY.routine,
  validityMs: 60 * MIN,
  build: () => ({ title: `Água: ${value} de 8`, body: 'Faltam alguns.', facts: { habit: 'Água', done: value } }),
};
const SLOW_TYPE = { ...FACT_TYPE, code: 'D.teste-lento', factRepeatDays: 7 };

let me;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  catalog.defineType(FACT_TYPE);
  catalog.defineType(SLOW_TYPE);
});
afterAll(async () => {
  catalog.removeType(FACT_TYPE.code);
  catalog.removeType(SLOW_TYPE.code);
  await db.closeDatabase();
});
beforeEach(async () => {
  value = 3;
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const at = (hhmm, day = '2026-12-18') => zonedDateTime(day, hhmm);
const put = (type, hhmm, day) =>
  queue.schedule({ type, team: 'principal', user: me._id, sendAt: at(hhmm, day), key: `${type}:${day || 'd'}:${hhmm}` });

describe('fatos do aviso (UC3)', () => {
  test('o aviso enviado guarda os fatos', async () => {
    const job = await put('B.teste-fato', '12:00');
    await queue.runTick({ now: at('12:00') });
    const saved = await NotificationJob.findById(job._id);
    expect(saved.status).toBe('sent');
    expect(saved.facts).toEqual({ habit: 'Água', done: 3 });
    expect(saved.factKey).toBeTruthy();
  });

  test('o mesmo fato com o mesmo valor não sai duas vezes no dia; valor novo sai', async () => {
    await put('B.teste-fato', '12:00');
    const second = await put('B.teste-fato', '15:00');
    await queue.runTick({ now: at('12:00') });
    await queue.runTick({ now: at('15:00') });
    expect(deliverSpy).toHaveBeenCalledTimes(1);
    expect((await NotificationJob.findById(second._id)).reason).toBe('same-fact');

    value = 5;
    await put('B.teste-fato', '17:00');
    await queue.runTick({ now: at('17:00') });
    expect(deliverSpy).toHaveBeenCalledTimes(2);
  });

  test('no dia seguinte o mesmo fato pode voltar; o tipo de rodízio lento espera 7 dias', async () => {
    await put('B.teste-fato', '12:00');
    await put('D.teste-lento', '12:10');
    await queue.runTick({ now: at('12:00') });
    await queue.runTick({ now: at('12:10') });
    await put('B.teste-fato', '12:00', '2026-12-19');
    await put('D.teste-lento', '12:10', '2026-12-19');
    await queue.runTick({ now: at('12:00', '2026-12-19') });
    await queue.runTick({ now: at('12:10', '2026-12-19') });
    expect(deliverSpy.mock.calls.map(([, n]) => n.type)).toEqual(['B.teste-fato', 'D.teste-lento', 'B.teste-fato']);
  });
});
