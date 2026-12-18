// Lembretes de compromisso e o botão de teste passam a entregar por deliver.
// `deliver` é trocado por uma versão de mentira; nada é enviado de verdade.
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Event = require('../../../src/models/Event');
const ReminderLog = require('../../../src/models/ReminderLog');
const notify = require('../../../src/services/notify/deliver');
const { checkAndSendReminders } = require('../../../src/services/reminderService');
const { tokenFor } = require('../../helpers/authToken');

let me;
let spy;

beforeAll(async () => {
  await db.connect();
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  spy = jest.spyOn(notify, 'deliver');
});

afterEach(async () => {
  spy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// Compromisso daqui a 1 dia (um dos lembretes padrão: 5, 3 e 1 dia antes).
async function eventTomorrow() {
  const now = new Date();
  const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  return Event.create({ title: 'Dentista', date: tomorrow, creator: me._id });
}

describe('lembrete de compromisso', () => {
  test('UC7: sem aparelho, deliver responde "não entregue" e a marca de "já enviado" é desfeita', async () => {
    spy.mockResolvedValue({ delivered: false, via: null, reason: 'no-device' });
    await eventTomorrow();

    const result = await checkAndSendReminders();

    expect(spy).toHaveBeenCalledTimes(1);
    expect(result.sent).toBe(0);
    expect(await ReminderLog.countDocuments()).toBe(0);
  });

  test('entregue: a marca fica e o aviso leva endereço do dia, etiqueta, grupo e validade', async () => {
    spy.mockResolvedValue({ delivered: true, via: 'android', reason: null });
    const event = await eventTomorrow();
    const day = event.date.toISOString().slice(0, 10);

    const result = await checkAndSendReminders();

    expect(result.sent).toBe(1);
    expect(await ReminderLog.countDocuments()).toBe(1);
    const [userId, notice] = spy.mock.calls[0];
    expect(String(userId)).toBe(String(me._id));
    expect(notice).toMatchObject({
      type: 'event-reminder',
      link: `/app/calendario?item=${event._id}&dia=${day}`,
      tag: `event-reminder:${event._id}:${day}`,
      soundGroup: 'atencao',
    });
    expect(notice.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
});

describe('botão de teste', () => {
  test('testa pelo caminho real e diz por onde chegou', async () => {
    spy.mockResolvedValue({ delivered: true, via: 'web', reason: null });

    const res = await request(app).post('/api/push/test').set('Authorization', `Bearer ${tokenFor(me)}`);

    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(res.body).toMatchObject({ sent: true, via: 'web' });
  });

  test('sem aparelho responde "não enviado" com o motivo', async () => {
    spy.mockResolvedValue({ delivered: false, via: null, reason: 'no-device' });

    const res = await request(app).post('/api/push/test').set('Authorization', `Bearer ${tokenFor(me)}`);

    expect(res.body).toMatchObject({ sent: false, reason: 'no-device' });
    expect(res.body.message).toBeTruthy();
  });
});
