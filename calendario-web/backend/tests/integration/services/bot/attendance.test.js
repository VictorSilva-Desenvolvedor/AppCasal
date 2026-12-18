// "Não fui" num compromisso comum: o robô pergunta se remarca, e a resposta
// muda o compromisso (habito-tarefa, UC27). IA de mentira.
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { sweepExpiredPending } = require('../../../../src/services/bot/pending');
const { makeActor } = require('../../../../src/services/actions/actor');
const { recordAttendance, askAfterMissed, rescheduleQuestion } = require('../../../../src/services/attendance');
const { eventDayKey } = require('../../../../src/utils/recurrence');

const NOW = new Date('2026-12-22T19:05:00Z'); // terça, 16:05 em São Paulo
let victor;
let event;

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await BotPending.init();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  event = await Event.create({ title: 'Dentista', date: new Date('2026-12-22T00:00:00Z'), time: '15:00', creator: victor._id, team: 'principal' });
  const actor = makeActor({ userId: victor._id, team: 'principal' });
  await recordAttendance(actor, { eventId: event._id, day: '2026-12-22', answer: 'nao-fui' });
  await askAfterMissed({
    actor,
    question: rescheduleQuestion(event),
    draft: { type: 'updateEvent', title: 'Dentista', eventId: String(event._id), day: '2026-12-22' },
    now: NOW,
  });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('a pergunta aparece na conversa e fica em aberto para quem respondeu', async () => {
  const pending = await BotPending.findOne({ user: victor._id });
  expect(pending.question).toBe('Você não foi em Dentista (15h). Quer remarcar? Diga o dia e a hora.');
  expect(await BotMessage.countDocuments({ text: pending.question })).toBe(1);
});

test('a resposta com dia e hora muda o compromisso', async () => {
  aiReturns({ actions: [action('answerPending', { itemId: 'Q1', date: '2026-12-24', time: '10:00' })] });

  const out = await receive({ team: 'principal', authorId: victor._id, text: 'quinta às 10h', clientId: 'a1', now: NOW });

  expect(out.outcome).toBe('done');
  const saved = await Event.findById(event._id);
  expect(eventDayKey(saved.date)).toBe('2026-12-24');
  expect(saved.time).toBe('10:00');
  expect(await BotPending.countDocuments()).toBe(0);
});

test('sem resposta em 1 hora, nada muda e nada é gravado por palpite', async () => {
  await sweepExpiredPending({ team: 'principal', now: new Date(NOW.getTime() + 61 * 60 * 1000) });

  const saved = await Event.findById(event._id);
  expect(eventDayKey(saved.date)).toBe('2026-12-22');
  expect(await BotAction.countDocuments()).toBe(0);
  expect(await BotPending.countDocuments()).toBe(0);
});

describe('"Não fui" na rotina (UC28)', () => {
  const Routine = require('../../../../src/models/Routine');
  const { createRoutine } = require('../../../../src/services/actions/routine');
  const { zonedDateTime } = require('../../../../src/utils/dayKey');
  const catalog = require('../../../../src/services/notify/catalog');
  require('../../../../src/services/notify/types');

  let routine;
  beforeEach(async () => {
    await BotPending.deleteMany({});
    const actor = makeActor({ userId: victor._id, team: 'principal' });
    ({ routine } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [2], time: '15:00' }, { now: zonedDateTime('2026-12-21', '08:00') }));
    await catalog.getType('A.rotina-foi').onAction.no({ job: { basis: { day: '2026-12-22' } }, item: routine, actor, now: NOW });
  });

  test('"pula" pula a semana da rotina', async () => {
    aiReturns({ actions: [action('answerPending', { itemId: 'Q1' })] });

    const out = await receive({ team: 'principal', authorId: victor._id, text: 'pula', clientId: 'r1', now: NOW });

    expect(out.outcome).toBe('done');
    expect((await Routine.findById(routine._id)).skippedWeeks).toEqual(['2026-12-21']);
    expect(await BotPending.countDocuments()).toBe(0);
  });

  test('com outro dia, nada é pulado e a pergunta fecha', async () => {
    aiReturns({ actions: [action('answerPending', { itemId: 'Q1', date: '2026-12-25' })] });

    await receive({ team: 'principal', authorId: victor._id, text: 'vou na sexta', clientId: 'r2', now: NOW });

    expect((await Routine.findById(routine._id)).skippedWeeks).toEqual([]);
    expect(await BotPending.countDocuments()).toBe(0);
  });
});
