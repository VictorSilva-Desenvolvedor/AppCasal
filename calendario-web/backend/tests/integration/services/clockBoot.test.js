const TaskItem = require('../../../src/models/TaskItem');
const Habit = require('../../../src/models/Habit');
const User = require('../../../src/models/User');
const { recoverMissedWork } = require('../../../src/services/clock');
const { todayKeyInTimezone, addDaysToKey } = require('../../../src/utils/dayKey');
const db = require('../../helpers/db');
const { fixDayClock, releaseClock } = require('../../helpers/dayClock');

beforeAll(async () => {
  await db.connect();
});

beforeEach(() => {
  // Hora de dia: o silêncio da noite não pode segurar os avisos do teste.
  fixDayClock();
});

afterEach(async () => {
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

describe('recuperação no boot (UC4)', () => {
  it('refaz a virada das tarefas e a avaliação de ontem; repetir não muda nada', async () => {
    const today = todayKeyInTimezone();
    const yesterday = addDaysToKey(today, -1);
    const twoDaysAgo = addDaysToKey(today, -2);
    const user = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    await TaskItem.create({
      title: 'Beber água',
      kind: 'diaria',
      belongsTo: user._id,
      createdBy: user._id,
      completed: true,
      completedAt: new Date(),
      lastResetKey: yesterday,
    });
    await Habit.create({
      name: 'Ler',
      type: 'individual',
      owner: user._id,
      createdBy: user._id,
      team: 'principal',
      lastEvaluatedDay: twoDaysAgo,
    });

    await recoverMissedWork({ logger: { error: jest.fn() } });

    const item = await TaskItem.findOne();
    const habit = await Habit.findOne();
    expect(item.completed).toBe(false);
    expect(item.lastResetKey).toBe(today);
    expect(habit.lastEvaluatedDay).toBe(yesterday);

    const snapshot = JSON.stringify([await TaskItem.findOne().lean(), await Habit.findOne().lean()]);
    await recoverMissedWork({ logger: { error: jest.fn() } });
    expect(JSON.stringify([await TaskItem.findOne().lean(), await Habit.findOne().lean()])).toBe(snapshot);
  });
});

describe('fila de avisos na subida (fila-de-avisos, missão 12)', () => {
  it('planeja o dia e roda uma rodada: o aviso que venceu com o servidor fora sai', async () => {
    const NotificationJob = require('../../../src/models/NotificationJob');
    const queue = require('../../../src/services/notify/queue');
    const notify = require('../../../src/services/notify/deliver');
    const spy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
    const planSpy = jest.spyOn(queue, 'planDayForAll');
    try {
      const user = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
      await queue.schedule({ team: 'principal', user: user._id, type: 'G.teste', key: 'boot', sendAt: new Date(Date.now() - 60 * 1000) });

      await recoverMissedWork({ logger: { error: jest.fn() } });

      expect(planSpy).toHaveBeenCalled();
      expect(spy).toHaveBeenCalledTimes(1);
      expect((await NotificationJob.findOne({ key: 'boot' })).status).toBe('sent');
    } finally {
      spy.mockRestore();
      planSpy.mockRestore();
    }
  });
});
