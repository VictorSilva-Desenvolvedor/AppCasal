// Avisos ao parceiro passam pela fila como E.direto (avisos-essenciais, UC12):
// o histórico do sino continua gravado, a chave de desligar continua valendo e,
// no lugar do envio direto, entra um aviso na fila. `deliver` é observado e
// trocado por uma versão de mentira; nada é enviado de verdade.
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const Settings = require('../../../src/models/Settings');
const Notification = require('../../../src/models/Notification');
const NotificationJob = require('../../../src/models/NotificationJob');
const notify = require('../../../src/services/notify/deliver');
const queue = require('../../../src/services/notify/queue');
const { notifyPartner } = require('../../../src/services/notificationService');
const { notifyPartnerNudge } = require('../../../src/services/habitNudgeService');
const { zonedDateTime } = require('../../../src/utils/dayKey');

let me;
let partner;
let spy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal', includeInHabits: true });
  partner = await User.create({ name: 'Ana', password: 'senha123', team: 'principal', includeInHabits: true });
  spy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});

afterEach(async () => {
  spy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

describe('UC12 — notifyPartner agenda um E.direto na fila', () => {
  test('grava o sino e agenda, sem enviar direto; a rodada envia com o texto de hoje e grupo "casal"', async () => {
    const before = new Date();
    await notifyPartner({
      actorId: me._id,
      title: 'Nova tarefa',
      body: 'Uma tarefa foi adicionada',
      link: '/app/tarefas?item=abc',
      category: 'tarefa',
    });

    const record = await Notification.findOne({ recipient: partner._id });
    expect(record.link).toBe('/app/tarefas?item=abc');
    expect(spy).not.toHaveBeenCalled();

    const [job] = await NotificationJob.find({});
    expect(job).toMatchObject({ type: 'E.direto', team: 'principal', status: 'pending', soundGroup: 'casal' });
    expect(String(job.user)).toBe(String(partner._id));
    expect(String(job.notification)).toBe(String(record._id));
    expect(job.expiresAt.getTime() - job.sendAt.getTime()).toBe(30 * 60 * 1000);
    expect(job.sendAt.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);

    await queue.runTick({ now: new Date(job.sendAt.getTime() + 1000) });
    expect(spy).toHaveBeenCalledTimes(1);
    const [userId, notice] = spy.mock.calls[0];
    expect(String(userId)).toBe(String(partner._id));
    expect(notice).toMatchObject({
      type: 'E.direto',
      title: 'Nova tarefa',
      body: 'Uma tarefa foi adicionada',
      link: '/app/tarefas?item=abc',
      soundGroup: 'casal',
    });
  });

  test('respeita a chave de desligar: grava o sino mas não agenda', async () => {
    await Settings.create({ user: partner._id, notifyOnPartnerActivity: false });
    await notifyPartner({ actorId: me._id, title: 'Oi', body: 'x', category: 'event' });
    expect(await Notification.countDocuments({ recipient: partner._id })).toBe(1);
    expect(await NotificationJob.countDocuments({})).toBe(0);
  });

  test('passa a respeitar o silêncio da noite: depois das 22h não sai', async () => {
    await notifyPartner({ actorId: me._id, title: 'Gasto', body: 'x', category: 'finance' });
    const night = zonedDateTime('2026-12-17', '22:30');
    await NotificationJob.updateMany({}, { sendAt: night, expiresAt: new Date(night.getTime() + 30 * 60 * 1000) });
    await queue.runTick({ now: night });
    expect(spy).not.toHaveBeenCalled();
    expect(await Notification.countDocuments({ recipient: partner._id })).toBe(1);
  });

  test('o empurrãozinho leva o endereço do hábito e uma etiqueta por hábito', async () => {
    const habit = await Habit.create({ name: 'Caminhar', type: 'casal', team: 'principal', createdBy: me._id });
    await notifyPartnerNudge({ user: me._id, day: '2026-12-18' }, habit);

    const [job] = await NotificationJob.find({});
    expect(job.link).toBe(`/app/habitos?item=${habit._id}`);
    expect(job.tag).toBe(`habit-nudge:${habit._id}`);
  });
});
