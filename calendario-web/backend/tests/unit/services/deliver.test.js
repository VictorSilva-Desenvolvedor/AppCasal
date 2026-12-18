// deliver: o caminho único de envio. Firebase e web-push são trocados por
// versões de mentira; nenhum aviso de verdade sai daqui.
process.env.FCM_SERVICE_ACCOUNT_JSON = '{}';
process.env.VAPID_PUBLIC_KEY = 'chave-publica-de-teste';
process.env.VAPID_PRIVATE_KEY = 'chave-privada-de-teste';

jest.mock('firebase-admin/app', () => ({ initializeApp: jest.fn(), cert: jest.fn(() => ({})) }));
const mockFcmSend = jest.fn();
jest.mock('firebase-admin/messaging', () => ({ getMessaging: () => ({ send: mockFcmSend }) }));
jest.mock('web-push', () => ({ setVapidDetails: jest.fn(), sendNotification: jest.fn() }));

const webpush = require('web-push');
const mongoose = require('mongoose');
const db = require('../../helpers/db');
const DeviceToken = require('../../../src/models/DeviceToken');
const PushSubscription = require('../../../src/models/PushSubscription');
const { deliver } = require('../../../src/services/notify/deliver');

let userId;

beforeAll(async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  await db.connect();
});

beforeEach(() => {
  userId = new mongoose.Types.ObjectId();
  mockFcmSend.mockReset().mockResolvedValue('mensagem-1');
  webpush.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function givePhone(token = 'token-celular') {
  await DeviceToken.create({ user: userId, token });
}

async function giveBrowser(endpoint = 'https://push.example/abc') {
  await PushSubscription.create({ user: userId, endpoint, keys: { p256dh: 'p', auth: 'a' } });
}

const notice = { title: 'Oi', body: 'Teste', link: '/app/habitos' };

describe('deliver — sem dobro', () => {
  test('UC1: com celular e navegador, entrega só no celular', async () => {
    await givePhone();
    await giveBrowser();

    const result = await deliver(userId, notice);

    expect(result).toEqual({ delivered: true, via: 'android', reason: null });
    expect(mockFcmSend).toHaveBeenCalledTimes(1);
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  test('UC2: só com navegador, entrega no navegador', async () => {
    await giveBrowser();

    const result = await deliver(userId, notice);

    expect(result).toEqual({ delivered: true, via: 'web', reason: null });
    expect(mockFcmSend).not.toHaveBeenCalled();
    expect(webpush.sendNotification).toHaveBeenCalledTimes(1);
  });

  test('UC3: celular que não existe mais é apagado e o aviso vai pelo navegador na mesma chamada', async () => {
    await givePhone('token-morto');
    await giveBrowser();
    mockFcmSend.mockRejectedValue(Object.assign(new Error('não registrado'), {
      code: 'messaging/registration-token-not-registered',
    }));

    const result = await deliver(userId, notice);

    expect(result).toEqual({ delivered: true, via: 'web', reason: null });
    expect(await DeviceToken.countDocuments({ user: userId })).toBe(0);
    expect(webpush.sendNotification).toHaveBeenCalledTimes(1);
  });

  test('celular com falha passageira: tenta o navegador, e sem navegador responde "falhou"', async () => {
    await givePhone();
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    mockFcmSend.mockRejectedValue(Object.assign(new Error('fora do ar'), { code: 'messaging/internal-error' }));

    const result = await deliver(userId, notice);

    expect(result).toEqual({ delivered: false, via: null, reason: 'failed' });
    expect(await DeviceToken.countDocuments({ user: userId })).toBe(1);
  });

  test('sem aparelho nenhum responde "sem aparelho"', async () => {
    const result = await deliver(userId, notice);

    expect(result).toEqual({ delivered: false, via: null, reason: 'no-device' });
    expect(mockFcmSend).not.toHaveBeenCalled();
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  test('inscrição de navegador morta é apagada e conta como sem aparelho', async () => {
    await giveBrowser();
    webpush.sendNotification.mockRejectedValue(Object.assign(new Error('sumiu'), { statusCode: 410 }));

    const result = await deliver(userId, notice);

    expect(result).toEqual({ delivered: false, via: null, reason: 'no-device' });
    expect(await PushSubscription.countDocuments({ user: userId })).toBe(0);
  });
});
