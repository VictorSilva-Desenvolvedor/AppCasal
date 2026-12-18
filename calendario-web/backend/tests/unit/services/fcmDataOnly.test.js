// Celular antigo × celular novo (botoes-no-aviso, UC8): o app com versão 2 ou
// maior recebe "só dados" (o app monta o aviso, com botões); o resto continua
// recebendo "aviso pronto", sem botões. Firebase de mentira.
process.env.FCM_SERVICE_ACCOUNT_JSON = '{}';

jest.mock('firebase-admin/app', () => ({ initializeApp: jest.fn(), cert: jest.fn(() => ({})) }));
const mockFcmSend = jest.fn();
jest.mock('firebase-admin/messaging', () => ({ getMessaging: () => ({ send: mockFcmSend }) }));

const mongoose = require('mongoose');
const request = require('supertest');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const DeviceToken = require('../../../src/models/DeviceToken');
const { deliver } = require('../../../src/services/notify/deliver');
const { tokenFor } = require('../../helpers/authToken');

let userId;

beforeAll(async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  await db.connect();
});

beforeEach(() => {
  userId = new mongoose.Types.ObjectId();
  mockFcmSend.mockReset().mockResolvedValue('mensagem-1');
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
const notice = {
  id: 'job-1',
  type: 'B.na-hora',
  title: 'Hora de Academia',
  body: 'Sequência de 3 dias.',
  link: '/app/habitos?item=h1',
  tag: 'B:h1:2026-12-18',
  soundGroup: 'conversa',
  expiresAt,
  buttons: [{ code: 'done', label: 'Feito' }, { code: 'snooze', label: 'Adiar 1h' }],
};

describe('forma do envio por aparelho (UC8)', () => {
  test('aparelho com versão 2 recebe "só dados" com os botões', async () => {
    await DeviceToken.create({ user: userId, token: 'novo', appVersion: 2 });

    await deliver(userId, notice);

    const message = mockFcmSend.mock.calls[0][0];
    expect(message.notification).toBeUndefined();
    expect(message.android.notification).toBeUndefined();
    expect(message.android.priority).toBe('high');
    expect(message.data).toMatchObject({
      id: 'job-1',
      type: 'B.na-hora',
      title: 'Hora de Academia',
      body: 'Sequência de 3 dias.',
      link: '/app/habitos?item=h1',
      tag: 'B:h1:2026-12-18',
      soundGroup: 'conversa',
      silent: '1',
      expiresAt: String(expiresAt.getTime()),
    });
    expect(JSON.parse(message.data.buttons)).toEqual(notice.buttons);
    // Firebase só aceita texto nos dados.
    Object.values(message.data).forEach((v) => expect(typeof v).toBe('string'));
  });

  test('aparelho sem versão recebe "aviso pronto", sem botões', async () => {
    await DeviceToken.create({ user: userId, token: 'antigo' });

    await deliver(userId, notice);

    const message = mockFcmSend.mock.calls[0][0];
    expect(message.notification).toEqual({ title: 'Hora de Academia', body: 'Sequência de 3 dias.' });
    expect(message.android.notification.channelId).toBe('conversa');
    expect(message.data.buttons).toBeUndefined();
  });

  test('cada aparelho da pessoa recebe a sua forma', async () => {
    await DeviceToken.create({ user: userId, token: 'antigo', appVersion: 1 });
    await DeviceToken.create({ user: userId, token: 'novo', appVersion: 3 });

    await deliver(userId, notice);

    const byToken = Object.fromEntries(mockFcmSend.mock.calls.map(([m]) => [m.token, m]));
    expect(byToken.antigo.notification).toBeDefined();
    expect(byToken.novo.notification).toBeUndefined();
  });
});

describe('registro do aparelho guarda a versão do app', () => {
  const app = () => require('../../../src/app');

  test('versão informada é gravada; sem versão, fica vazia', async () => {
    const me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
    const auth = { Authorization: `Bearer ${tokenFor(me)}` };

    await request(app()).post('/api/push/device-token').set(auth).send({ token: 'tk', appVersion: '2' }).expect(201);
    expect((await DeviceToken.findOne({ token: 'tk' })).appVersion).toBe(2);

    await request(app()).post('/api/push/device-token').set(auth).send({ token: 'tk2' }).expect(201);
    expect((await DeviceToken.findOne({ token: 'tk2' })).appVersion).toBeNull();

    // Atualizar o app e registrar de novo troca a versão.
    await request(app()).post('/api/push/device-token').set(auth).send({ token: 'tk2', appVersion: 2 }).expect(201);
    expect((await DeviceToken.findOne({ token: 'tk2' })).appVersion).toBe(2);
  });

  test('versão que não é número inteiro positivo é ignorada', async () => {
    const me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
    const auth = { Authorization: `Bearer ${tokenFor(me)}` };
    await request(app()).post('/api/push/device-token').set(auth).send({ token: 'tk', appVersion: 'abc' }).expect(201);
    expect((await DeviceToken.findOne({ token: 'tk' })).appVersion).toBeNull();
  });
});
