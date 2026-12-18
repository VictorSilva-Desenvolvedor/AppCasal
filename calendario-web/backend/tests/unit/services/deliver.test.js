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

describe('deliver — validade', () => {
  test('UC4: aviso vencido não é enviado e volta como "vencido"', async () => {
    await givePhone();
    await giveBrowser();

    const result = await deliver(userId, { ...notice, expiresAt: new Date(Date.now() - 1000) });

    expect(result).toEqual({ delivered: false, via: null, reason: 'expired' });
    expect(mockFcmSend).not.toHaveBeenCalled();
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  test('UC5 (prazo): o prazo viaja para o Firebase em milissegundos', async () => {
    await givePhone();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await deliver(userId, { ...notice, expiresAt });

    const [message] = mockFcmSend.mock.calls[0];
    expect(message.android.ttl).toBeGreaterThan(14 * 60 * 1000);
    expect(message.android.ttl).toBeLessThanOrEqual(15 * 60 * 1000);
  });

  test('UC5 (prazo): o prazo viaja para o push do navegador em segundos', async () => {
    await giveBrowser();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await deliver(userId, { ...notice, expiresAt });

    const [, , options] = webpush.sendNotification.mock.calls[0];
    expect(options.TTL).toBeGreaterThan(14 * 60);
    expect(options.TTL).toBeLessThanOrEqual(15 * 60);
  });

  test('sem validade, nenhum prazo é imposto', async () => {
    await givePhone();

    await deliver(userId, notice);

    const [message] = mockFcmSend.mock.calls[0];
    expect(message.android.ttl).toBeUndefined();
  });
});

describe('deliver — campos do aviso', () => {
  const full = {
    id: new mongoose.Types.ObjectId(),
    type: 'habit-nudge',
    title: 'Empurrãozinho',
    body: 'Sua vez!',
    link: '/app/habitos?item=abc',
    tag: 'habit-nudge:abc',
    soundGroup: 'casal',
  };

  test('UC5: no Android vão identificador, etiqueta, endereço, grupo, e o canal é o grupo', async () => {
    await givePhone();

    await deliver(userId, full);

    const [message] = mockFcmSend.mock.calls[0];
    expect(message.notification).toEqual({ title: 'Empurrãozinho', body: 'Sua vez!' });
    expect(message.data).toEqual({
      id: String(full.id),
      type: 'habit-nudge',
      link: '/app/habitos?item=abc',
      tag: 'habit-nudge:abc',
      soundGroup: 'casal',
    });
    expect(message.android.notification.channelId).toBe('casal');
    expect(message.android.notification.tag).toBe('habit-nudge:abc');
    expect(message.android.notification.defaultSound).toBe(true);
  });

  test('UC5: no navegador vão os mesmos campos e o grupo sem som vira "silencioso"', async () => {
    await giveBrowser();

    await deliver(userId, { ...full, soundGroup: 'conversa' });

    const [, body] = webpush.sendNotification.mock.calls[0];
    expect(JSON.parse(body)).toEqual({
      id: String(full.id),
      type: 'habit-nudge',
      title: 'Empurrãozinho',
      body: 'Sua vez!',
      link: '/app/habitos?item=abc',
      tag: 'habit-nudge:abc',
      soundGroup: 'conversa',
      silent: true,
      expiresAt: null,
      buttons: [],
    });
  });

  test('no navegador vão também os botões e a validade (botoes-no-aviso)', async () => {
    await giveBrowser();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await deliver(userId, { ...full, expiresAt, buttons: [{ code: 'done', label: 'Feito' }] });

    const [, body] = webpush.sendNotification.mock.calls[0];
    expect(JSON.parse(body)).toMatchObject({ expiresAt: expiresAt.getTime(), buttons: [{ code: 'done', label: 'Feito' }] });
  });

  test('grupo silencioso no Android: canal do grupo e sem som padrão', async () => {
    await givePhone();

    await deliver(userId, { ...full, soundGroup: 'sistema' });

    const [message] = mockFcmSend.mock.calls[0];
    expect(message.android.notification.channelId).toBe('sistema');
    expect(message.android.notification.defaultSound).toBe(false);
  });

  test('sem grupo (ou grupo desconhecido) sai em "atencao", com som, como antes', async () => {
    await givePhone();

    await deliver(userId, { title: 'Oi', body: 'x', soundGroup: 'inventado' });

    const [message] = mockFcmSend.mock.calls[0];
    expect(message.android.notification.channelId).toBe('atencao');
    expect(message.android.notification.defaultSound).toBe(true);
    expect(message.android.notification.tag).toBeUndefined();
  });
});
