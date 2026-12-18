// Contagem regressiva de 10, 5, 3 e 1 dia (avisos-essenciais, UC18).
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Event = require('../../../src/models/Event');
const NotificationJob = require('../../../src/models/NotificationJob');
const queue = require('../../../src/services/notify/queue');
const { createEvent } = require('../../../src/services/actions/createEvent');
const { makeActor } = require('../../../src/services/actions/actor');
const { convertReminderOffsets } = require('../../../src/services/reminderOffsets');
const { zonedDateTime } = require('../../../src/utils/dayKey');

let me;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
});
afterEach(db.clearDatabase);

const event = (reminderOffsets, date = '2026-12-27') =>
  Event.create({ title: 'Viagem', date: new Date(`${date}T00:00:00Z`), creator: me._id, team: 'principal', reminderOffsets });

test('compromisso novo sem lista nasce com 10, 5, 3 e 1', async () => {
  const { event: e } = await createEvent(makeActor({ userId: me._id, team: 'principal' }), { title: 'Viagem', date: '2026-12-27' });
  expect(e.reminderOffsets).toEqual([10, 5, 3, 1]);
  expect((await Event.create({ title: 'X', date: new Date(), creator: me._id })).reminderOffsets).toEqual([10, 5, 3, 1]);
});

test('a conversão muda só quem tinha exatamente 5, 3 e 1, e rodar duas vezes não duplica', async () => {
  const old = await event([5, 3, 1]);
  const custom = await event([7, 2]);
  const partial = await event([5, 3]);
  expect(await convertReminderOffsets()).toBe(1);
  expect(await convertReminderOffsets()).toBe(0);
  expect((await Event.findById(old._id)).reminderOffsets).toEqual([10, 5, 3, 1]);
  expect((await Event.findById(custom._id)).reminderOffsets).toEqual([7, 2]);
  expect((await Event.findById(partial._id)).reminderOffsets).toEqual([5, 3]);
});

test('compromisso a 7 dias não recebe o aviso de 10; o de 10 dias recebe', async () => {
  await event([10, 5, 3, 1], '2026-12-24'); // a 7 dias
  await event([10, 5, 3, 1], '2026-12-27'); // a 10 dias
  await queue.planDay({ user: me, dayKey: '2026-12-17', now: zonedDateTime('2026-12-17', '00:10') });
  const jobs = await NotificationJob.find({ type: 'A.contagem' });
  expect(jobs.map((j) => j.basis.day)).toEqual(['2026-12-27']);
});
