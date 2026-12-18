// O aviso único da rotina (habito-tarefa, UC12; o "foi?" da rotina, UC28, fica
// no fim deste arquivo).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Routine = require('../../../../src/models/Routine');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');
const { buildMorningSummary, buildNightSummary } = require('../../../../src/services/notify/summaries');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createRoutine } = require('../../../../src/services/actions/routine');
const { zonedDateTime, todayKeyInTimezone, dayOfWeekFromKey } = require('../../../../src/utils/dayKey');

const WEDNESDAY = '2026-12-16';
const sp = (hhmm, day = WEDNESDAY) => zonedDateTime(day, hhmm);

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
  jest.restoreAllMocks();
  await db.clearDatabase();
});

async function psi(extra = {}) {
  const actor = makeActor({ userId: me._id, team: 'principal' });
  const { routine } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [3], time: '15:00', ...extra }, { now: sp('08:00', '2026-12-14') });
  await NotificationJob.deleteMany({});
  return routine;
}
const plan = (user = me, day = WEDNESDAY) => queue.planDay({ user, dayKey: day, now: sp('00:10', day) });
// Avisos de compromisso e de hábito (os resumos H.* ficam de fora daqui).
const jobsOf = (user = me) => NotificationJob.find({ user: user._id, type: /^[AB]\./ }).sort({ sendAt: 1 });

describe('A.rotina-1h (UC12)', () => {
  test('a rotina planeja um aviso 1 hora antes, só para o dono, e nada das peças', async () => {
    const routine = await psi();

    await plan();
    await plan(partner);

    const mine = await jobsOf();
    expect(mine.map((j) => j.type)).toEqual(['A.rotina-1h', 'A.rotina-foi']);
    expect(mine[0].sendAt.toISOString()).toBe(sp('14:00').toISOString());
    expect(mine[0].itemType).toBe('Routine');
    expect(String(mine[0].itemId)).toBe(String(routine._id));
    expect(await jobsOf(partner)).toHaveLength(0);
  });

  test('o aviso sai com o nome, a hora e o botão "Feito"', async () => {
    await psi();
    await plan();

    await queue.runTick({ now: sp('14:00') });

    expect(deliverSpy).toHaveBeenCalledTimes(1);
    const [, notice] = deliverSpy.mock.calls[0];
    expect(notice.title).toBe('Psicólogo em 1 hora');
    expect(notice.body).toBe('Às 15h.');
    expect(notice.buttons.map((b) => b.code)).toEqual(['done']);
  });

  test('"Feito" no aviso marca o hábito da rotina no dia', async () => {
    // A marcação confere o dia de verdade: o aviso aqui é de hoje.
    const today = todayKeyInTimezone();
    const routine = await psi({ daysOfWeek: [dayOfWeekFromKey(today)] });
    const def = catalog.getType('A.rotina-1h');
    const actor = makeActor({ userId: me._id, team: 'principal' });

    const { message } = await def.onAction.done({ job: { basis: { day: today } }, item: routine, actor });

    expect(message).toBe('Rotina marcada.');
    expect(await HabitCheckin.countDocuments({ habit: routine.habit, user: me._id, day: today })).toBe(1);
  });

  test('semana já feita cancela o aviso; semana pulada nem planeja', async () => {
    const routine = await psi();
    await plan();
    await HabitCheckin.create({ habit: routine.habit, user: me._id, day: '2026-12-14', team: 'principal' });

    await queue.runTick({ now: sp('14:00') });

    expect(deliverSpy).not.toHaveBeenCalled();
    const [job] = await jobsOf();
    expect([job.status, job.reason]).toEqual(['canceled', 'done']);

    await NotificationJob.deleteMany({});
    await HabitCheckin.deleteMany({});
    await Routine.updateOne({ _id: routine._id }, { skippedWeeks: ['2026-12-14'] });
    await plan();
    expect(await jobsOf()).toHaveLength(0);
  });

  test('em outro dia da semana, nada', async () => {
    await psi();
    await plan(me, '2026-12-17');
    expect(await jobsOf()).toHaveLength(0);
  });
});

describe('resumos contam a rotina uma vez (UC12)', () => {
  test('a manhã traz uma linha da rotina e nenhum compromisso ou hábito dela', async () => {
    await psi();

    const summary = await buildMorningSummary({ user: me, dayKey: WEDNESDAY });

    expect(summary.counts).toEqual({ events: 0, habits: 0, tasks: 0, routines: 1 });
    expect(summary.lines).toEqual([{ subject: 'routines', text: '15h Psicólogo' }]);
    expect(summary.title).toBe('Hoje: 1 rotina');
  });

  test('o fechamento põe a rotina não feita no que ficou aberto', async () => {
    await psi();

    const summary = await buildNightSummary({ user: me, dayKey: WEDNESDAY });

    expect(summary.lines[2]).toEqual({ subject: 'open', text: 'Ficou aberto: Psicólogo' });
  });

  test('o par não vê a rotina do outro no resumo', async () => {
    await psi();
    expect(await buildMorningSummary({ user: partner, dayKey: WEDNESDAY })).toBeNull();
  });
});

describe('A.rotina-foi (UC28)', () => {
  const foiJobs = () => NotificationJob.find({ user: me._id, type: 'A.rotina-foi' });
  const BotPending = require('../../../../src/models/BotPending');
  const TaskItem = require('../../../../src/models/TaskItem');
  const { withRoutineState } = require('../../../../src/services/routineState');

  test('planeja o "foi?" 1 hora depois do horário, só para o dono', async () => {
    await psi();
    await plan();
    await plan(partner);

    const [job, ...rest] = await foiJobs();
    expect(rest).toHaveLength(0);
    expect(job.sendAt.toISOString()).toBe(sp('16:00').toISOString());
    expect(catalog.getType('A.rotina-foi').timed).toBe(false);
    expect(await NotificationJob.countDocuments({ user: partner._id, type: 'A.rotina-foi' })).toBe(0);
  });

  test('só sai se a rotina não foi marcada até lá', async () => {
    const routine = await psi();
    await plan();
    await HabitCheckin.create({ habit: routine.habit, user: me._id, day: WEDNESDAY, team: 'principal' });

    await queue.runTick({ now: sp('16:00') });

    expect(deliverSpy).not.toHaveBeenCalled();
    const [job] = await foiJobs();
    expect([job.status, job.reason]).toEqual(['canceled', 'done']);
  });

  test('sai com "Fui" e "Não fui"', async () => {
    await psi();
    await plan();

    await queue.runTick({ now: sp('16:00') });

    const notices = deliverSpy.mock.calls.map(([, n]) => n).filter((n) => n.title === 'Psicólogo: foi?');
    expect(notices).toHaveLength(1);
    expect(notices[0].buttons.map((b) => b.label)).toEqual(['Fui', 'Não fui']);
  });

  test('"Fui" marca o hábito do dia e a tarefa aparece feita', async () => {
    const today = todayKeyInTimezone();
    const routine = await psi({ daysOfWeek: [dayOfWeekFromKey(today)] });
    const actor = makeActor({ userId: me._id, team: 'principal' });

    const { message } = await catalog.getType('A.rotina-foi').onAction.done({ job: { basis: { day: today } }, item: routine, actor });

    expect(message).toBe('Rotina marcada.');
    expect(await HabitCheckin.countDocuments({ habit: routine.habit, user: me._id, day: today })).toBe(1);
    const [task] = await withRoutineState(await TaskItem.find({ _id: routine.task }), today);
    expect(task.completed).toBe(true);
  });

  test('"Não fui" não marca nem quebra, e pergunta outro dia ou pular', async () => {
    const routine = await psi();
    const actor = makeActor({ userId: me._id, team: 'principal' });

    const { message } = await catalog
      .getType('A.rotina-foi')
      .onAction.no({ job: { basis: { day: WEDNESDAY } }, item: routine, actor, now: sp('16:05') });

    expect(message).toBe('Anotado. Responda na conversa.');
    expect(await HabitCheckin.countDocuments()).toBe(0);
    const pending = await BotPending.findOne({ user: me._id });
    expect(pending.question).toBe('Você não foi em Psicólogo (15h). Vai em outro dia desta semana ou pula a semana?');
    expect(pending.draft.type).toBe('skipRoutineWeek');
    expect(String(pending.draft.routineId)).toBe(String(routine._id));
    expect(pending.guess).toBeNull();
    const saved = await Routine.findById(routine._id);
    expect(saved.skippedWeeks).toEqual([]);
  });
});
