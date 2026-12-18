// notifyPartner passa a entregar por deliver: uma chamada só, com o registro
// do sino como identificador. `deliver` é observado e trocado por uma versão
// de mentira; nada é enviado de verdade.
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const Settings = require('../../../src/models/Settings');
const Notification = require('../../../src/models/Notification');
const notify = require('../../../src/services/notify/deliver');
const { notifyPartner } = require('../../../src/services/notificationService');
const { notifyPartnerNudge } = require('../../../src/services/habitNudgeService');

let me;
let partner;
let spy;

beforeAll(async () => {
  await db.connect();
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

describe('UC6 — notifyPartner usa deliver', () => {
  test('grava o sino e entrega uma vez, com o sino como identificador e grupo "casal"', async () => {
    await notifyPartner({
      actorId: me._id,
      title: 'Nova tarefa',
      body: 'Uma tarefa foi adicionada',
      link: '/app/tarefas?item=abc',
      category: 'tarefa',
    });

    const record = await Notification.findOne({ recipient: partner._id });
    expect(record).not.toBeNull();
    expect(record.link).toBe('/app/tarefas?item=abc');

    expect(spy).toHaveBeenCalledTimes(1);
    const [userId, notice] = spy.mock.calls[0];
    expect(String(userId)).toBe(String(partner._id));
    expect(notice).toMatchObject({
      type: 'tarefa',
      title: 'Nova tarefa',
      body: 'Uma tarefa foi adicionada',
      link: '/app/tarefas?item=abc',
      soundGroup: 'casal',
    });
    expect(String(notice.id)).toBe(String(record._id));
  });

  test('respeita a chave de desligar: grava o sino mas não entrega', async () => {
    await Settings.create({ user: partner._id, notifyOnPartnerActivity: false });

    await notifyPartner({ actorId: me._id, title: 'Oi', body: 'x', category: 'event' });

    expect(await Notification.countDocuments({ recipient: partner._id })).toBe(1);
    expect(spy).not.toHaveBeenCalled();
  });

  test('o empurrãozinho leva o endereço do hábito e uma etiqueta por hábito', async () => {
    const habit = await Habit.create({ name: 'Caminhar', type: 'casal', team: 'principal', createdBy: me._id });
    const checkin = { user: me._id, day: '2026-12-18' };

    await notifyPartnerNudge(checkin, habit);

    expect(spy).toHaveBeenCalledTimes(1);
    const [, notice] = spy.mock.calls[0];
    expect(notice.link).toBe(`/app/habitos?item=${habit._id}`);
    expect(notice.tag).toBe(`habit-nudge:${habit._id}`);
    expect(notice.type).toBe('habit-nudge');
  });
});
