// Avisos de hábito, família B (avisos-essenciais, UC5-UC7, UC11, UC15).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const Settings = require('../../../../src/models/Settings');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime, addDaysToKey } = require('../../../../src/utils/dayKey');

const TUESDAY = '2026-12-15';
const MONDAY = '2026-12-14';
const THURSDAY = '2026-12-17';
const sp = (hhmm, day) => zonedDateTime(day, hhmm);

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const habit = (extra = {}) =>
  Habit.create({
    name: 'Academia',
    type: 'individual',
    owner: me._id,
    reminderTime: '18:00',
    createdBy: me._id,
    team: 'principal',
    ...extra,
  });
const plan = (day, user = me, now = sp('00:10', day)) => queue.planDay({ user, dayKey: day, now });
const jobs = (type, user = me) => NotificationJob.find({ type, user: user._id }).sort({ sendAt: 1 });
const checkin = (h, user, day, hhmm = '10:00') =>
  HabitCheckin.create({ habit: h._id, user: user._id, day, team: 'principal', createdAt: sp(hhmm, day) });

describe('B.na-hora: só nos dias certos (UC5)', () => {
  test('hábito de segunda, quarta e sexta não tem aviso na terça', async () => {
    await habit({ frequency: { kind: 'dias_semana', daysOfWeek: [1, 3, 5] } });
    await plan(TUESDAY);
    expect(await jobs('B.na-hora')).toHaveLength(0);
    await plan(MONDAY);
    const [job] = await jobs('B.na-hora');
    expect(job.sendAt.toISOString()).toBe(sp('18:00', MONDAY).toISOString());
    expect(job.expiresAt.toISOString()).toBe(sp('20:00', MONDAY).toISOString());
  });

  test('hábito quinzenal não quebra o planejamento', async () => {
    await habit({ frequency: { kind: 'quinzenal' }, challengeStartDay: MONDAY });
    await plan(MONDAY);
    await plan(TUESDAY);
    expect((await jobs('B.na-hora')).map((j) => j.day)).toEqual([MONDAY]);
  });

  test('3 vezes por semana para de avisar quando a meta da semana foi batida', async () => {
    const h = await habit({ frequency: { kind: 'vezes_por_semana', timesPerWeek: 3 } });
    await plan(TUESDAY);
    expect(await jobs('B.na-hora')).toHaveLength(1);
    for (const day of ['2026-12-13', MONDAY, TUESDAY]) await checkin(h, me, day);
    await plan('2026-12-16');
    expect((await jobs('B.na-hora')).map((j) => j.day)).toEqual([TUESDAY]);
  });
});

describe('B.na-hora: só para quem ainda não fez (UC6)', () => {
  test('marcado antes do horário: o aviso é cancelado no envio', async () => {
    const h = await habit();
    await plan(TUESDAY);
    await checkin(h, me, TUESDAY, '17:00');
    await queue.runTick({ now: sp('18:00', TUESDAY) });
    expect(deliverSpy).not.toHaveBeenCalled();
    const [job] = await jobs('B.na-hora');
    expect(job.reason).toBe('done');
  });

  test('hábito de casal: só quem ainda não fez recebe', async () => {
    const h = await habit({ type: 'casal', owner: null });
    await plan(TUESDAY, me);
    await plan(TUESDAY, partner);
    await checkin(h, partner, TUESDAY, '17:00');
    await queue.runTick({ now: sp('18:00', TUESDAY) });
    expect(deliverSpy.mock.calls.map(([u]) => String(u))).toEqual([String(me._id)]);
    expect(deliverSpy.mock.calls[0][1]).toMatchObject({ title: 'Hora de Academia', body: 'Hoje ainda não foi marcado.', soundGroup: 'atencao' });
  });

  test('hábito com etapas completado pelo parceiro: cancelado para os dois', async () => {
    const h = await habit({ type: 'colaborativo', owner: null, subtasks: [{ label: 'Louça' }] });
    await plan(TUESDAY, me);
    await plan(TUESDAY, partner);
    await HabitCheckin.create({ habit: h._id, user: partner._id, day: TUESDAY, subtask: h.subtasks[0]._id, team: 'principal' });
    await queue.runTick({ now: sp('18:00', TUESDAY) });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('dia congelado: sem aviso', async () => {
    await habit({ freezeDays: [{ day: TUESDAY }] });
    await plan(TUESDAY);
    expect(await jobs('B.na-hora')).toHaveLength(0);
  });

  test('texto com sequência', async () => {
    await habit({ currentStreak: 12 });
    await plan(TUESDAY);
    await queue.runTick({ now: sp('18:00', TUESDAY) });
    expect(deliverSpy.mock.calls[0][1]).toMatchObject({ title: 'Hora de Academia', body: 'Sequência de 12 dias.' });
  });

  test('hábito arquivado ou com horário mudado: o aviso antigo não sai', async () => {
    const h = await habit();
    const h2 = await habit({ name: 'Leitura', reminderTime: '18:00' });
    await plan(TUESDAY);
    await Habit.updateOne({ _id: h._id }, { active: false });
    await Habit.updateOne({ _id: h2._id }, { reminderTime: '19:00' });
    await queue.runTick({ now: sp('18:00', TUESDAY) });
    expect(deliverSpy).not.toHaveBeenCalled();
  });
});

describe('B.na-hora: chave de desligar (UC11)', () => {
  test('quem silenciou os lembretes de hábito não recebe', async () => {
    await habit();
    await Settings.create({ user: me._id, habitRemindersMuted: true });
    await plan(TUESDAY);
    await queue.runTick({ now: sp('18:00', TUESDAY) });
    expect(deliverSpy).not.toHaveBeenCalled();
  });
});

describe('B.na-hora: hora de costume (UC15)', () => {
  const learn = async (h, hhmm = '18:10', days = 6, user = me) => {
    for (let i = 1; i <= days; i++) await checkin(h, user, addDaysToKey(THURSDAY, -i), hhmm);
  };

  test('hábito sem horário avisa na hora de costume', async () => {
    const h = await habit({ reminderTime: null });
    await learn(h);
    await plan(THURSDAY);
    const [job] = await jobs('B.na-hora');
    expect(job.sendAt.toISOString()).toBe(sp('18:10', THURSDAY).toISOString());
  });

  test('sem histórico (menos de 5 marcações), não tem B.na-hora', async () => {
    const h = await habit({ reminderTime: null });
    await learn(h, '18:10', 4);
    await plan(THURSDAY);
    expect(await jobs('B.na-hora')).toHaveLength(0);
  });

  test('hora de costume dentro do silêncio: sem aviso', async () => {
    const h = await habit({ reminderTime: null });
    await learn(h, '23:00');
    await plan(THURSDAY);
    expect(await jobs('B.na-hora')).toHaveLength(0);
  });

  test('horário preenchido ganha da hora de costume', async () => {
    const h = await habit({ reminderTime: '07:00' });
    await learn(h);
    await plan(THURSDAY);
    const [job] = await jobs('B.na-hora');
    expect(job.sendAt.toISOString()).toBe(sp('07:00', THURSDAY).toISOString());
  });

  test('N vezes por semana avisa só nos dias da semana de costume', async () => {
    const h = await habit({ reminderTime: null, frequency: { kind: 'vezes_por_semana', timesPerWeek: 7 } });
    // Marca às segundas e quartas, 3 semanas seguidas.
    for (const day of ['2026-11-30', '2026-12-02', '2026-12-07', '2026-12-09', MONDAY, '2026-12-16']) await checkin(h, me, day, '18:10');
    await plan(THURSDAY);
    expect(await jobs('B.na-hora')).toHaveLength(0);
    await HabitCheckin.deleteMany({ day: '2026-12-16' });
    await plan('2026-12-16'); // quarta
    expect(await jobs('B.na-hora')).toHaveLength(1);
  });

  test('hábito de casal: cada pessoa tem a sua hora', async () => {
    const h = await habit({ type: 'casal', owner: null, reminderTime: null });
    await learn(h, '07:00', 6, me);
    await learn(h, '21:00', 6, partner);
    await plan(THURSDAY, me);
    await plan(THURSDAY, partner);
    expect((await jobs('B.na-hora', me))[0].sendAt.toISOString()).toBe(sp('07:00', THURSDAY).toISOString());
    expect((await jobs('B.na-hora', partner))[0].sendAt.toISOString()).toBe(sp('21:00', THURSDAY).toISOString());
  });
});

describe('B.sequencia-em-risco (UC7)', () => {
  const risk = async (day = TUESDAY, user = me) => {
    await plan(day, user);
    await queue.runTick({ now: sp('21:00', day) });
    return deliverSpy.mock.calls.filter(([, n]) => n.type === 'B.sequencia-em-risco').map(([, n]) => n);
  };

  test('um hábito: um aviso às 21h, valendo até 23h59', async () => {
    await habit({ currentStreak: 12, reminderTime: '07:00' });
    await plan(TUESDAY);
    const [job] = await jobs('B.sequencia-em-risco');
    expect(job.sendAt.toISOString()).toBe(sp('21:00', TUESDAY).toISOString());
    expect(job.expiresAt.toISOString()).toBe(sp('23:59', TUESDAY).toISOString());
    const [sent] = await risk();
    expect(sent).toMatchObject({ title: 'Academia: 12 dias em risco', body: 'Ainda não foi marcado hoje. Vale até meia-noite.' });
  });

  test('vários: um aviso só por pessoa, com os que faltam', async () => {
    await habit({ currentStreak: 12, reminderTime: '07:00' });
    await habit({ name: 'Leitura', currentStreak: 5, reminderTime: '07:00' });
    await habit({ name: 'Água', currentStreak: 3, reminderTime: '07:00' });
    const sent = await risk();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ title: '3 sequências em risco', body: 'Academia (12), Leitura (5) e Água (3).' });
  });

  test('nenhum se tudo foi feito ou se a sequência é menor que 2', async () => {
    const h = await habit({ currentStreak: 12, reminderTime: '07:00' });
    await habit({ name: 'Leitura', currentStreak: 1, reminderTime: '07:00' });
    await checkin(h, me, TUESDAY);
    expect(await risk()).toHaveLength(0);
  });

  test('o texto é remontado se um deles foi feito antes das 21h', async () => {
    const h = await habit({ currentStreak: 12, reminderTime: '07:00' });
    await habit({ name: 'Leitura', currentStreak: 5, reminderTime: '07:00' });
    await plan(TUESDAY);
    await checkin(h, me, TUESDAY, '20:00');
    const sent = await risk();
    expect(sent[0]).toMatchObject({ title: 'Leitura: 5 dias em risco' });
  });

  test('hábito sem horário e sem histórico entra mesmo sem sequência', async () => {
    await habit({ name: 'Água', reminderTime: null, currentStreak: 0 });
    const [sent] = await risk();
    expect(sent).toMatchObject({ title: 'Água: ainda não foi marcado hoje', body: 'Vale até meia-noite.' });
  });

  test('hábito semanal entra quando os dias que restam não sobram para a meta', async () => {
    // Sexta: restam sexta e sábado; meta 2 e nenhum feito: precisa fazer hoje.
    await habit({ currentStreak: 4, reminderTime: '07:00', frequency: { kind: 'vezes_por_semana', timesPerWeek: 2 } });
    expect(await risk('2026-12-18')).toHaveLength(1);
    deliverSpy.mockClear();
    await NotificationJob.deleteMany({});
    expect(await risk(MONDAY)).toHaveLength(0); // segunda: ainda sobra semana
  });
});
