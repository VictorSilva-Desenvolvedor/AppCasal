// Os lotes da IA dos avisos ligados ao relógio (texto-por-ia, Missão 15):
// o das 6h30 e o pequeno, um de cada vez e fora da rodada do minuto; ao
// ligar o servidor depois das 6h30, o lote roda sem segurar o boot.
const db = require('../../../../helpers/db');
const User = require('../../../../../src/models/User');
const Habit = require('../../../../../src/models/Habit');
const NotificationJob = require('../../../../../src/models/NotificationJob');
const queue = require('../../../../../src/services/notify/queue');
const batch = require('../../../../../src/services/notify/text/batch');
const { defaultJobs, createClock, writeTextsIfLate } = require('../../../../../src/services/clock');
const { useFakeNotifyAi, notifyAiWrites } = require('../../../../helpers/fakeNotifyAi');
const { zonedDateTime } = require('../../../../../src/utils/dayKey');

const DAY = '2026-12-18';
const sp = (hhmm) => zonedDateTime(DAY, hhmm);

function setNow(date) {
  jest
    .useFakeTimers({
      doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'queueMicrotask', 'nextTick', 'hrtime', 'performance'],
    })
    .setSystemTime(date);
}

let me;
const quiet = { warn() {}, error() {}, log() {} };

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
useFakeNotifyAi();
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  await Habit.create({ name: 'Academia', type: 'individual', owner: me._id, reminderTime: '18:00', createdBy: me._id, team: 'principal' });
  await queue.planDay({ user: me, dayKey: DAY, now: sp('00:10') });
});
afterEach(async () => {
  await batch.idle();
  jest.useRealTimers();
  await db.clearDatabase();
});

const write = () => notifyAiWrites((notices) => Object.fromEntries(notices.map((n) => [n.id, ['Vai lá, que hoje conta.']])));

test('o despertador das 6h30 escreve as linhas do dia', async () => {
  setNow(sp('06:30'));
  const spy = write();
  const clock = createClock({ jobs: defaultJobs(), schedule: () => ({ stop() {} }), logger: quiet });
  await clock.tick(clock.jobs.find((j) => j.name === 'texto-dos-avisos'));
  expect(spy).toHaveBeenCalledTimes(1);
  expect((await NotificationJob.findOne({ type: 'B.na-hora' })).aiLine).toBe('Vai lá, que hoje conta.');
  expect(clock.status().jobs['texto-dos-avisos'].ok).toBe(true);
});

test('o lote pequeno só chama quando há o que escrever', async () => {
  setNow(sp('16:00'));
  const spy = write();
  const clock = createClock({ jobs: defaultJobs(), schedule: () => ({ stop() {} }), logger: quiet });
  const refresh = clock.jobs.find((j) => j.name === 'refazer-textos');
  await clock.tick(refresh);
  await clock.tick(refresh);
  expect(spy).toHaveBeenCalledTimes(1);
});

test('ao ligar depois das 6h30 o lote roda sem segurar o boot; antes, não', async () => {
  const spy = write();
  setNow(sp('05:00'));
  expect(writeTextsIfLate()).toBeNull();
  setNow(sp('09:00'));
  const pending = writeTextsIfLate();
  expect(pending).toBeInstanceOf(Promise);
  await pending;
  expect(spy).toHaveBeenCalledTimes(1);
});
