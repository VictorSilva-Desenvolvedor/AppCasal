// O motor aplicado ao dia (medir-avisos, UC8 e UC9): o horário movido vale
// no planejamento; o tipo em descanso não é planejado e o planejador completa
// o dia com outra fonte leve, mantendo o total.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const NotificationJob = require('../../../../src/models/NotificationJob');
const NotifyAdjustment = require('../../../../src/models/NotifyAdjustment');
const NotifyDayPlan = require('../../../../src/models/NotifyDayPlan');
const catalog = require('../../../../src/services/notify/catalog');
const queue = require('../../../../src/services/notify/queue');
const planner = require('../../../../src/services/notify/planner');
const tuning = require('../../../../src/services/notify/tuning');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime, timeKeyFromDate } = require('../../../../src/utils/dayKey');

const MIN = 60 * 1000;
const DAY = '2026-12-18';
const MORNING = zonedDateTime(DAY, '07:00');

let me;
let facts = [];

// Tipo leve que pode descansar (silencioso, Completo) e uma fonte de fato.
const LIGHT = {
  code: 'H.teste-leve',
  family: 'H',
  soundGroup: 'sistema',
  priority: 60,
  validityMs: 60 * MIN,
  build: () => ({ title: 'Leve', body: 'fato' }),
  planDay: ({ user, dayKey }) => [{ key: `H.teste-leve:${user._id}:${dayKey}`, sendAt: zonedDateTime(dayKey, '12:00') }],
};
const FLEX = {
  code: 'H.teste-flex',
  family: 'H',
  soundGroup: 'sistema',
  priority: 60,
  validityMs: 60 * MIN,
  build: () => ({ title: 'Flex', body: 'fato' }),
  planDay: ({ user, dayKey }) => [{ key: `H.teste-flex:${user._id}:${dayKey}`, sendAt: zonedDateTime(dayKey, '12:30'), expiresAt: zonedDateTime(dayKey, '13:30') }],
};
const FACT = {
  code: 'F.teste-fato',
  family: 'F',
  soundGroup: 'sistema',
  priority: 70,
  validityMs: 60 * MIN,
  light: 'facts',
  build: () => ({ title: 'Fato', body: 'novo' }),
  lightPlan: ({ user, dayKey }) => facts.map((t, i) => ({ key: `F.teste-fato:${user._id}:${dayKey}:${i}`, sendAt: zonedDateTime(dayKey, t) })),
};
const TYPES = [LIGHT, FLEX, FACT];

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  TYPES.forEach(catalog.defineType);
  const { FLEX_WINDOWS } = require('../../../../src/services/notify/timetable');
  FLEX_WINDOWS['H.teste-flex'] = { early: 60, late: 60 };
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'teste-motor' });
  // Só a fonte leve do teste repõe: as de verdade ficam desligadas.
  const preferences = require('../../../../src/services/notify/preferences');
  const otherLights = catalog.listTypes().filter((d) => d.light && d.code !== 'F.teste-fato').map((d) => d.code);
  await Settings.create({ user: me._id, notify: { ...preferences.applyPatch(preferences.defaults(), { mutedTypes: otherLights }), savedAt: new Date() } });
  facts = ['15:00'];
  jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android' });
});

afterEach(async () => {
  jest.restoreAllMocks();
  await db.clearDatabase();
});

afterAll(async () => {
  TYPES.forEach((t) => catalog.removeType(t.code));
  delete require('../../../../src/services/notify/timetable').FLEX_WINDOWS['H.teste-flex'];
  await db.closeDatabase();
});

// O dia já cheio (acima do piso): 30 avisos na fila.
async function fullDay() {
  for (let i = 0; i < 30; i++) {
    await NotificationJob.create({
      team: me.team, user: me._id, type: 'G.teste', key: `cheio:${i}`, priority: 90, day: DAY,
      sendAt: zonedDateTime(DAY, '08:00'), expiresAt: zonedDateTime(DAY, '23:00'), status: 'pending',
    });
  }
}

const adjust = (extra) => NotifyAdjustment.create({ team: me.team, user: me._id, reason: {}, ...extra });
const ofType = (type) => NotificationJob.find({ user: me._id, type }).lean();

describe('horário movido (UC8)', () => {
  test('o planejamento usa a hora nova, e a validade anda junto', async () => {
    await adjust({ type: 'H.teste-flex', kind: 'move', fromTime: '12:30', toTime: '13:00', delta: 30 });
    await queue.planDay({ user: me, dayKey: DAY, now: MORNING });
    const [job] = await ofType('H.teste-flex');
    expect(timeKeyFromDate(job.sendAt)).toBe('13:00');
    expect(timeKeyFromDate(job.expiresAt)).toBe('14:00');
  });

  test('mudança desfeita não vale', async () => {
    await adjust({ type: 'H.teste-flex', kind: 'move', delta: 30, undoneAt: new Date() });
    await queue.planDay({ user: me, dayKey: DAY, now: MORNING });
    const [job] = await ofType('H.teste-flex');
    expect(timeKeyFromDate(job.sendAt)).toBe('12:30');
  });
});

describe('descanso e reposição (UC9)', () => {
  test('tipo em descanso não é planejado; o planejador completa com outra fonte e o total se mantém', async () => {
    await fullDay();
    await queue.planDay({ user: me, dayKey: DAY, now: MORNING });
    const before = await planner.balanceDay({ user: me, dayKey: DAY, now: MORNING });
    expect(await ofType('H.teste-leve')).toHaveLength(1);
    expect(await ofType('F.teste-fato')).toHaveLength(0);

    await NotificationJob.deleteMany({ type: { $in: ['H.teste-leve', 'F.teste-fato'] } });
    await NotifyDayPlan.deleteMany({});
    await adjust({ type: 'H.teste-leve', kind: 'rest', restDays: 14, until: new Date(MORNING.getTime() + 14 * 24 * 60 * MIN) });
    await queue.planDay({ user: me, dayKey: DAY, now: MORNING });
    const after = await planner.balanceDay({ user: me, dayKey: DAY, now: MORNING });
    expect(await ofType('H.teste-leve')).toHaveLength(0);
    expect(await ofType('F.teste-fato')).toHaveLength(1);
    expect(after.forecast).toBe(before.forecast);
    expect(after).toMatchObject({ rested: ['H.teste-leve'], restGap: 1, restAdded: 1, restShort: 0 });
  });

  test('sem fato disponível, o dia fica menor e isso é registrado', async () => {
    facts = [];
    await fullDay();
    await adjust({ type: 'H.teste-leve', kind: 'rest', restDays: 14, until: new Date(MORNING.getTime() + 14 * 24 * 60 * MIN) });
    await queue.planDay({ user: me, dayKey: DAY, now: MORNING });
    const plan = await planner.balanceDay({ user: me, dayKey: DAY, now: MORNING });
    expect(plan).toMatchObject({ restGap: 1, restAdded: 0, restShort: 1 });
  });

  test('a recontagem do dia não repõe de novo', async () => {
    facts = ['15:00', '16:00'];
    await fullDay();
    await adjust({ type: 'H.teste-leve', kind: 'rest', restDays: 14, until: new Date(MORNING.getTime() + 14 * 24 * 60 * MIN) });
    await queue.planDay({ user: me, dayKey: DAY, now: MORNING });
    await planner.balanceDay({ user: me, dayKey: DAY, now: MORNING });
    await planner.balanceDay({ user: me, dayKey: DAY, now: zonedDateTime(DAY, '12:00') });
    expect(await ofType('F.teste-fato')).toHaveLength(1);
  });

  test('aviso pendente de tipo que entrou em descanso é cancelado na rodada', async () => {
    const job = await queue.schedule({ team: me.team, user: me._id, type: 'H.teste-leve', key: 'pend', sendAt: zonedDateTime(DAY, '11:59') });
    await adjust({ type: 'H.teste-leve', kind: 'rest', restDays: 14, until: new Date(MORNING.getTime() + 14 * 24 * 60 * MIN) });
    await queue.runTick({ now: zonedDateTime(DAY, '12:00') });
    expect((await NotificationJob.findById(job._id).lean())).toMatchObject({ status: 'canceled', reason: 'resting' });
  });

  test('ignorado de novo na volta: descansa 28; depois 56', () => {
    const def = catalog.getType('H.teste-leve');
    const now = MORNING;
    const ignored = Array.from({ length: 10 }, (_, i) => ({
      type: 'H.teste-leve', status: 'sent', tracked: true, sentGroup: 'sistema',
      sentAt: new Date(now.getTime() - (i + 2) * 24 * 60 * MIN), expiresAt: new Date(now.getTime() - (i + 1) * 24 * 60 * MIN),
    }));
    expect(tuning.decideRest({ def, typeJobs: ignored, now })).toMatchObject({ restDays: 14 });
    expect(tuning.decideRest({ def, typeJobs: ignored, now, previousRests: 1 })).toMatchObject({ restDays: 28 });
    expect(tuning.decideRest({ def, typeJobs: ignored, now, previousRests: 2 })).toMatchObject({ restDays: 56 });
    // Com reação acima de 20%, não descansa.
    const mixed = ignored.map((j, i) => (i < 3 ? { ...j, openedAt: j.sentAt } : j));
    expect(tuning.decideRest({ def, typeJobs: mixed, now })).toBeNull();
  });

  test('tipo que toca, de compromisso ou do robô nunca descansa', () => {
    expect(tuning.canRest(catalog.getType('H.teste-leve'))).toBe(true);
    expect(tuning.canRest(catalog.getType('B.na-hora'))).toBe(false);
    expect(tuning.canRest(catalog.getType('A.contagem'))).toBe(false);
    expect(tuning.canRest(catalog.getType('G.como-esta'))).toBe(false);
    expect(tuning.canRest(catalog.getType('H.manha'))).toBe(false);
  });
});
