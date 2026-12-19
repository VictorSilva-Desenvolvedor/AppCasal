// Resumo semanal e parcial do casal (catalogo-completo, UC18): segunda a
// domingo, lendo o placar diário gravado antes de cada virada.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const DailyScore = require('../../../../src/models/DailyScore');
const BotMessage = require('../../../../src/models/BotMessage');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { weekScore, postWeeklyToConversation } = require('../../../../src/services/notify/sources/weekly');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const SUNDAY = '2026-12-20';
const WEDNESDAY = '2026-12-16';
const sp = (day, hhmm) => zonedDateTime(day, hhmm);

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

const score = (user, day, tasksDone, habitsDone, habitsTotal = 4) =>
  DailyScore.create({ team: 'principal', user: user._id, day, tasksDone, tasksTotal: 9, habitsDone, habitsTotal });
const sentOf = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([, n]) => n);

describe('H.semanal (UC18)', () => {
  test('domingo 19h: de segunda a domingo, com o melhor dia', async () => {
    await score(me, '2026-12-13', 9, 4); // domingo anterior: fora
    await score(me, '2026-12-14', 5, 3); // segunda
    await score(me, '2026-12-16', 8, 4); // quarta: melhor dia
    await score(me, '2026-12-19', 2, 1); // sábado
    // Tarefa semanal concluída na semana conta; a da semana anterior não.
    await TaskItem.create({ title: 'Trocar lençol', kind: 'semanal', belongsTo: me._id, createdBy: me._id, team: 'principal', completed: true, completedAt: sp('2026-12-17', '10:00') });
    await TaskItem.create({ title: 'Velha', kind: 'unica', belongsTo: me._id, createdBy: me._id, team: 'principal', completed: true, completedAt: sp('2026-12-12', '10:00') });

    const week = await weekScore(me, SUNDAY);
    expect(week).toMatchObject({ habitsDone: 8, habitsTotal: 12, tasksDone: 16, bestDay: '2026-12-16' });

    await queue.planDay({ user: me, dayKey: SUNDAY, now: sp(SUNDAY, '00:10') });
    const [job] = await NotificationJob.find({ type: 'H.semanal', user: me._id });
    expect(job.sendAt.toISOString()).toBe(sp(SUNDAY, '19:00').toISOString());
    await NotificationJob.updateMany({ type: { $ne: 'H.semanal' } }, { $set: { status: 'canceled' } });
    await queue.runTick({ now: sp(SUNDAY, '19:00') });
    expect(sentOf('H.semanal')[0]).toMatchObject({ title: 'Semana: 8 de 12 hábitos, 16 tarefas', body: 'Melhor dia: quarta.', soundGroup: 'sistema' });
  });

  test('só no domingo', async () => {
    await score(me, '2026-12-14', 5, 3);
    await queue.planDay({ user: me, dayKey: '2026-12-19', now: sp('2026-12-19', '00:10') });
    expect(await NotificationJob.countDocuments({ type: 'H.semanal' })).toBe(0);
  });

  test('o resumo inteiro vai para a conversa uma vez', async () => {
    await score(me, '2026-12-14', 5, 3);
    await score(partner, '2026-12-15', 4, 2);
    await postWeeklyToConversation({ team: 'principal', dayKey: SUNDAY });
    await postWeeklyToConversation({ team: 'principal', dayKey: SUNDAY });
    const messages = await BotMessage.find({ team: 'principal', role: 'bot' });
    expect(messages).toHaveLength(1);
    expect(messages[0].text).toContain('Resumo da semana (14/12 a 20/12)');
    expect(messages[0].text).toContain('Victor: 3 de 4 hábitos, 5 tarefas');
    expect(messages[0].text).toContain('Maria: 2 de 4 hábitos, 4 tarefas');
  });
});

describe('H.casal-semana (UC18)', () => {
  test('quarta 20h: pontos dos dois desde segunda', async () => {
    await score(me, '2026-12-14', 5, 3);
    await score(me, '2026-12-15', 4, 2);
    await score(partner, '2026-12-14', 6, 4);
    await score(partner, '2026-12-13', 9, 9); // domingo anterior: fora

    await queue.planDay({ user: me, dayKey: WEDNESDAY, now: sp(WEDNESDAY, '00:10') });
    await NotificationJob.updateMany({ type: { $ne: 'H.casal-semana' } }, { $set: { status: 'canceled' } });
    await queue.runTick({ now: sp(WEDNESDAY, '20:00') });
    expect(sentOf('H.casal-semana')[0]).toMatchObject({ title: 'Até quarta: você 14, Maria 10', body: 'Pontos bordados na semana.' });
  });

  test('sem dados na semana, não sai', async () => {
    await queue.planDay({ user: me, dayKey: WEDNESDAY, now: sp(WEDNESDAY, '00:10') });
    expect(await NotificationJob.countDocuments({ type: 'H.casal-semana' })).toBe(0);
  });
});
