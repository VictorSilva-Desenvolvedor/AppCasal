const fakeEvolution = require('../../../helpers/fakeEvolution');
const client = require('../../../../src/services/whatsapp/evolutionClient');

// O cliente da Evolution (whatsapp-na-vps): toda chamada passa por ele, e os
// testes trocam a rede por uma Evolution de mentira.
let evo;

beforeEach(() => {
  evo = fakeEvolution.install();
});

afterEach(() => fakeEvolution.uninstall());

test('sem as variáveis, recusa sem chamar a rede', async () => {
  fakeEvolution.clearEnv();
  await expect(client.connectionState()).rejects.toMatchObject({ code: 'WHATSAPP_DISABLED' });
  expect(evo.calls).toHaveLength(0);
});

test('toda chamada leva a chave no cabeçalho apikey', async () => {
  await client.ensureInstance();
  expect(evo.calls.every((c) => c.headers.apikey === 'chave-evolution-teste')).toBe(true);
});

test('ensureInstance cria a ligação com as opções que mantêm o celular tocando e aponta os avisos', async () => {
  await client.ensureInstance();
  expect(evo.instance.create).toMatchObject({ instanceName: 'appcasal', integration: 'WHATSAPP-BAILEYS', qrcode: false });
  expect(evo.instance.settings).toEqual({
    rejectCall: false,
    groupsIgnore: false,
    alwaysOnline: false,
    readMessages: false,
    readStatus: false,
    syncFullHistory: false,
  });
  expect(evo.instance.webhook).toEqual({
    enabled: true,
    url: 'http://host.docker.internal:3000/api/bot/whatsapp',
    headers: { 'x-appcasal-secret': 'segredo-dos-avisos' },
    byEvents: false,
    base64: false,
    events: ['MESSAGES_UPSERT', 'MESSAGES_UPDATE', 'MESSAGES_EDITED', 'MESSAGES_DELETE', 'CONNECTION_UPDATE', 'QRCODE_UPDATED'],
  });

  // De novo: não cria outra, só reaplica as opções.
  await client.ensureInstance();
  expect(evo.calls.filter((c) => c.path === '/instance/create')).toHaveLength(1);
});

test('estado: open, connecting e close viram os do app', async () => {
  await client.ensureInstance();
  expect(await client.connectionState()).toBe('disconnected');
  evo.setState('open');
  expect(await client.connectionState()).toBe('connected');
  evo.setState('connecting');
  expect(await client.connectionState()).toBe('connecting');
});

test('parear: QR code sem número, código de 8 letras com número', async () => {
  await client.ensureInstance();
  expect(await client.connect()).toEqual({ state: 'connecting', qr: 'data:image/png;base64,QRQR', pairingCode: null });
  const withCode = await client.connect({ number: '+55 (11) 99999-0000' });
  expect(withCode.pairingCode).toBe('ABCD1234');
  expect(evo.calls.at(-1).query).toEqual({ number: '5511999990000' });
  evo.setState('open');
  expect(await client.connect()).toEqual({ state: 'connected', qr: null, pairingCode: null });
});

test('reiniciar: com a ligação fechada, pede para conectar de novo', async () => {
  await client.ensureInstance();
  evo.setState('open');
  expect(await client.restart()).toBe('restarted');
  expect(evo.restarts).toBe(1);
  evo.setState('close');
  expect(await client.restart()).toBe('reconnecting');
  expect(evo.calls.at(-1).path).toBe('/instance/connect/appcasal');
});

test('grupos e participantes', async () => {
  await client.ensureInstance();
  evo.addGroup({
    id: '120363000000000001@g.us',
    subject: 'Nós dois',
    participants: [
      { id: '5511999990000@s.whatsapp.net', lid: '111@lid', name: 'Victor', admin: 'superadmin' },
      { id: '222@lid', phoneNumber: '5511988887777@s.whatsapp.net', name: 'Clara' },
    ],
  });
  expect(await client.fetchGroups()).toEqual([{ jid: '120363000000000001@g.us', name: 'Nós dois', size: 2 }]);
  expect(evo.calls.at(-1).query).toEqual({ getParticipants: 'false' });
  expect(await client.participants('120363000000000001@g.us')).toEqual([
    { jids: ['5511999990000@s.whatsapp.net', '111@lid'], name: 'Victor', phone: '5511999990000' },
    { jids: ['222@lid', '5511988887777@s.whatsapp.net'], name: 'Clara', phone: '5511988887777' },
  ]);
});

test('enviar texto devolve o identificador; reação vai com a chave da mensagem', async () => {
  await client.ensureInstance();
  expect(await client.sendText('120363000000000001@g.us', 'oi')).toEqual({ id: 'ROBO1' });
  expect(evo.sent).toEqual([{ number: '120363000000000001@g.us', text: 'oi', id: 'ROBO1' }]);
  await client.sendReaction({ remoteJid: '120363000000000001@g.us', id: 'M1', fromMe: false }, '✅');
  expect(evo.reactions).toEqual([{ key: { remoteJid: '120363000000000001@g.us', id: 'M1', fromMe: false }, reaction: '✅' }]);
});

test('Evolution fora do ar vira um erro só, sem lançar a mensagem crua', async () => {
  evo.failNext('network');
  await expect(client.connectionState()).rejects.toMatchObject({ code: 'EVOLUTION_UNREACHABLE' });
  evo.failNext(500);
  await expect(client.connectionState()).rejects.toMatchObject({ code: 'EVOLUTION_ERROR', status: 500 });
});
