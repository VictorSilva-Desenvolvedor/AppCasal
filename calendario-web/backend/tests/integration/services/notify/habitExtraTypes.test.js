// Hábitos, o resto (catalogo-completo, UC13): marco, recorde, desafio,
// recuperação, parcial e parcial da semana.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

let me;
let deliverSpy;
const DAY = '2026-12-16'; // quarta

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

const at = (hhmm, day = DAY) => zonedDateTime(day, hhmm);
const habit = (extra = {}) =>
  Habit.create({ name: 'Leitura', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal', createdAt: new Date('2026-11-01T12:00:00Z'), ...extra });
const mark = (h, extra = {}) => HabitCheckin.create({ habit: h._id, user: me._id, day: DAY, team: 'principal', createdAt: at('09:00'), ...extra });
const plan = (day = DAY, now = at('00:10', day)) => queue.planDay({ user: me, dayKey: day, now });
const jobs = (type) => NotificationJob.find({ type, user: me._id });
const sentOf = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([, n]) => n);
async function sendAll(from, minutes = 60) {
  for (let i = 0; i <= minutes; i += 6) await queue.runTick({ now: new Date(from.getTime() + i * 60 * 1000) });
}

describe('B.marco e B.recorde (UC13)', () => {
  test('o dia completo que leva a 7 avisa o marco, uma vez', async () => {
    const h = await habit({ currentStreak: 6, bestStreak: 6 });
    await mark(h);
    await plan();
    await plan();
    const [job] = await jobs('B.marco');
    expect((await jobs('B.marco')).length).toBe(1);
    expect(job.sendAt).toEqual(at('09:02'));
    await sendAll(job.sendAt, 0);
    expect(sentOf('B.marco')[0]).toMatchObject({ title: 'Leitura: 7 dias seguidos', body: 'Com o de hoje, uma semana inteira.' });
  });

  test('fora dos números do marco, nada; sem o check-in de hoje, nada', async () => {
    const h = await habit({ currentStreak: 7, bestStreak: 20 });
    await mark(h);
    await plan();
    expect(await jobs('B.marco')).toHaveLength(0);
    const h2 = await habit({ name: 'Água', currentStreak: 6 });
    await plan();
    expect((await jobs('B.marco')).filter((j) => String(j.itemId) === String(h2._id))).toHaveLength(0);
  });

  test('check-in apagado antes do envio: não sai', async () => {
    const h = await habit({ currentStreak: 2 });
    const c = await mark(h);
    await plan();
    await HabitCheckin.deleteOne({ _id: c._id });
    await sendAll(at('09:02'), 0);
    expect(sentOf('B.marco')).toHaveLength(0);
  });

  test('passar o recorde (de 7 ou mais) avisa o recorde', async () => {
    const h = await habit({ currentStreak: 15, bestStreak: 15 });
    await mark(h);
    await plan();
    await sendAll(at('09:02'), 0);
    expect(sentOf('B.recorde')[0]).toMatchObject({ title: 'Leitura: novo recorde, 16 dias', body: 'O anterior era 15.' });
  });
});

describe('B.desafio (UC13)', () => {
  test('desafio conta dias seguidos: metade e faltam 3', async () => {
    const h = await habit({ durationType: 'desafio', challengeDays: 30, currentStreak: 14 });
    await mark(h);
    await plan();
    await sendAll(at('09:02'), 0);
    expect(sentOf('B.desafio')[0]).toMatchObject({ title: 'Leitura: 15 de 30 dias seguidos', body: 'Metade do desafio.' });

    await Habit.updateOne({ _id: h._id }, { currentStreak: 26 });
    await NotificationJob.deleteMany({});
    deliverSpy.mockClear();
    await plan();
    await sendAll(at('09:02'), 0);
    expect(sentOf('B.desafio')[0]).toMatchObject({ title: 'Leitura: 27 de 30 dias seguidos', body: 'Faltam 3 dias.' });
  });

  test('dia parado: "N de M" pelo rodízio', async () => {
    await habit({ durationType: 'desafio', challengeDays: 30, currentStreak: 10 });
    const entries = await catalog.getType('B.desafio').lightPlan({ user: me, dayKey: DAY });
    expect(entries).toHaveLength(1);
    expect(entries[0].basis).toEqual({ n: 10, total: 30, step: 'count' });
  });
});

describe('B.recuperacao (UC13)', () => {
  test('manhã seguinte à quebra, e depois de cada dia cumprido', async () => {
    const h = await habit({ recoveryChallenge: { active: true, brokenStreakLength: 12, startDay: '2026-12-15', daysCompleted: 0, restoredAmount: 6 } });
    await plan();
    await sendAll(at('08:00'), 0);
    expect(sentOf('B.recuperacao')[0]).toMatchObject({ title: 'Leitura parou em 12 dias', body: '3 dias seguidos e a sequência volta para 9.' });

    await Habit.updateOne({ _id: h._id }, { 'recoveryChallenge.daysCompleted': 1 });
    await plan('2026-12-17');
    await sendAll(at('08:00', '2026-12-17'), 0);
    expect(sentOf('B.recuperacao')[1]).toMatchObject({ title: 'Leitura: recuperação, 1 de 3', body: 'Mais 2 dias e a sequência volta para 9.' });
  });
});

describe('B.parcial e B.parcial-semana (UC13)', () => {
  test('meta em quantidade: 12h e 17h, só quando o número muda; meta batida não cobra', async () => {
    const h = await habit({ name: 'Água', goalType: 'quantitativo', targetValue: 8, unit: 'copos' });
    await mark(h, { value: 3 });
    await plan();
    await sendAll(at('12:00'), 0);
    expect(sentOf('B.parcial')[0]).toMatchObject({ title: 'Água: 3 de 8 copos', body: 'Faltam 5 até o fim do dia.' });
    await sendAll(at('17:00'), 0);
    expect(sentOf('B.parcial')).toHaveLength(1);

    await HabitCheckin.create({ habit: h._id, user: me._id, day: DAY, team: 'principal', value: 5, createdAt: at('17:30') });
    const extra = await catalog.getType('B.parcial').lightPlan({ user: me, dayKey: DAY });
    expect(extra).toHaveLength(0); // já bateu: nenhum ponto extra
  });

  test('vezes por semana: quarta ao meio-dia, com quantos faltam', async () => {
    const h = await habit({ name: 'Academia', frequency: { kind: 'vezes_por_semana', timesPerWeek: 3 } });
    await HabitCheckin.create({ habit: h._id, user: me._id, day: '2026-12-14', team: 'principal' });
    await plan();
    await sendAll(at('12:00'), 0);
    expect(sentOf('B.parcial-semana')[0]).toMatchObject({ title: 'Academia: 1 de 3 nesta semana', body: 'Restam 4 dias, até sábado.' });
  });
});
