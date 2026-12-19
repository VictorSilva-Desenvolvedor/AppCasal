const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const fakeEvolution = require('../../helpers/fakeEvolution');
const { fixDayClock, releaseClock, DAY_NOON } = require('../../helpers/dayClock');
const WhatsappLink = require('../../../src/models/WhatsappLink');
const inbox = require('../../../src/services/whatsapp/inbox');

// POST /api/bot/whatsapp (whatsapp-na-vps): a porta dos avisos da Evolution.
// UC3: todo aviso de mensagem conta como sinal, gravado no máximo a cada 5 min.
// UC4: recusa sem o segredo e nunca grava nem registra o corpo.
const GROUP = '120363000000000001@g.us';
const SECRET = { 'x-appcasal-secret': 'segredo-dos-avisos' };
const SECRET_TEXT = 'segredo da conversa privada';

const message = (remoteJid, text = SECRET_TEXT) => ({
  event: 'messages.upsert',
  instance: 'appcasal',
  apikey: 'chave-evolution-teste',
  data: {
    key: { remoteJid, fromMe: false, id: `M${Math.random()}`, participant: '5511988887777@s.whatsapp.net' },
    pushName: 'Alguém',
    message: { conversation: text },
  },
});

const post = (body, headers = SECRET) => request(app).post('/api/bot/whatsapp').set(headers).send(body);

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  fixDayClock();
  fakeEvolution.install();
  inbox.resetMemo();
  await WhatsappLink.create({ team: 'principal', state: 'connected', groupJid: GROUP });
});

afterEach(async () => {
  inbox.offGroupMessage();
  fakeEvolution.uninstall();
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

describe('UC4: o segredo', () => {
  test('sem o segredo ou com o errado: 401, nada gravado', async () => {
    expect((await post(message(GROUP), {})).status).toBe(401);
    expect((await post(message(GROUP), { 'x-appcasal-secret': 'errado' })).status).toBe(401);
    expect((await WhatsappLink.findOne({ team: 'principal' })).lastSignalAt).toBeNull();
  });

  test('segredo no endereço não vale', async () => {
    const res = await request(app).post('/api/bot/whatsapp?secret=segredo-dos-avisos').send(message(GROUP));
    expect(res.status).toBe(401);
  });

  test('sem as variáveis do WhatsApp, a rota não existe', async () => {
    fakeEvolution.clearEnv();
    expect((await post(message(GROUP))).status).toBe(404);
  });

  test('não passa pelo login do app', async () => {
    expect((await post(message(GROUP))).status).toBe(200);
  });
});

describe('UC4: nada da conversa é gravado nem registrado', () => {
  test('conversa privada: 200, só o sinal; nenhum registro tem o texto', async () => {
    const spies = ['log', 'info', 'warn', 'error'].map((m) => jest.spyOn(console, m).mockImplementation(() => {}));
    try {
      const res = await post(message('5511988887777@s.whatsapp.net'));
      expect(res.status).toBe(200);
      expect(JSON.stringify(res.body)).not.toContain(SECRET_TEXT);

      const collections = await mongoose.connection.db.listCollections().toArray();
      for (const { name } of collections) {
        const docs = await mongoose.connection.db.collection(name).find({}).toArray();
        expect(JSON.stringify(docs)).not.toContain(SECRET_TEXT);
        expect(JSON.stringify(docs)).not.toContain('chave-evolution-teste');
      }
      for (const spy of spies) {
        expect(JSON.stringify(spy.mock.calls)).not.toContain(SECRET_TEXT);
      }
    } finally {
      spies.forEach((s) => s.mockRestore());
    }
  });

  test('outra instância e tipo desconhecido: 200 e nada muda', async () => {
    expect((await post({ ...message(GROUP), instance: 'outra' })).status).toBe(200);
    expect((await post({ event: 'presence.update', instance: 'appcasal', data: {} })).status).toBe(200);
    expect((await WhatsappLink.findOne({ team: 'principal' })).lastSignalAt).toBeNull();
  });

  test('corpo que quebra o tratamento: 200 e o erro não leva o conteúdo', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    inbox.onGroupMessage(() => {
      throw new Error(`falhou com ${SECRET_TEXT}`);
    });
    try {
      expect((await post(message(GROUP))).status).toBe(200);
      expect(JSON.stringify(spy.mock.calls)).not.toContain(SECRET_TEXT);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('UC3: o sinal', () => {
  test('qualquer mensagem conta, mas a hora é gravada no máximo a cada 5 minutos', async () => {
    const t0 = new Date(DAY_NOON).getTime();
    await post(message('5511988887777@s.whatsapp.net'));
    const first = (await WhatsappLink.findOne({ team: 'principal' })).lastSignalAt.getTime();
    expect(first).toBeGreaterThanOrEqual(t0);

    jest.setSystemTime(t0 + 2 * 60 * 1000);
    await post(message('120363999999999999@g.us'));
    expect((await WhatsappLink.findOne({ team: 'principal' })).lastSignalAt.getTime()).toBe(first);

    jest.setSystemTime(t0 + 6 * 60 * 1000);
    await post(message(GROUP));
    expect((await WhatsappLink.findOne({ team: 'principal' })).lastSignalAt.getTime()).toBeGreaterThanOrEqual(t0 + 6 * 60 * 1000);
  });

  test('mensagem do grupo vai para quem tratar, com o conteúdo; as outras não', async () => {
    const seen = [];
    inbox.onGroupMessage((msg) => seen.push(msg));
    await post(message('5511988887777@s.whatsapp.net'));
    await post(message(GROUP, 'dentista quinta 15h'));
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ team: 'principal', event: 'messages.upsert' });
    expect(seen[0].data.message.conversation).toBe('dentista quinta 15h');
  });
});

describe('estado da ligação', () => {
  test('conectado grava o estado, o número e conta como sinal', async () => {
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { state: 'connecting' } });
    await post({ event: 'CONNECTION_UPDATE', instance: 'appcasal', data: { state: 'open', statusReason: 200, wuid: '5511999990000@s.whatsapp.net' } });
    const link = await WhatsappLink.findOne({ team: 'principal' });
    expect(link).toMatchObject({ state: 'connected', phone: '5511999990000' });
    expect(link.stateSince).not.toBeNull();
    expect(link.lastSignalAt).not.toBeNull();
  });

  test('queda comum abre a queda; desconectado no celular (401) liga o "só app"', async () => {
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { lastSignalAt: new Date() } });
    await post({ event: 'connection.update', instance: 'appcasal', data: { state: 'close', statusReason: 428 } });
    let link = await WhatsappLink.findOne({ team: 'principal' });
    expect(link).toMatchObject({ state: 'disconnected', lastStatusReason: 428, appOnlyAuto: false });
    expect(link.outageStartedAt).not.toBeNull();

    await post({ event: 'connection.update', instance: 'appcasal', data: { state: 'close', statusReason: 401 } });
    link = await WhatsappLink.findOne({ team: 'principal' });
    expect(link).toMatchObject({ state: 'disconnected', lastStatusReason: 401, appOnlyAuto: true });
  });
});

describe('quem escreveu no grupo', () => {
  test('autor conhecido por uma forma: a forma que faltava fica anotada', async () => {
    const User = require('../../../src/models/User');
    const victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
    await WhatsappLink.updateOne(
      { team: 'principal' },
      { $set: { members: [{ user: victor._id, role: 'owner', jids: ['5511999990000@s.whatsapp.net'] }] } }
    );
    const body = message(GROUP, 'oi');
    body.data.key.participant = '111@lid';
    body.data.key.participantAlt = '5511999990000@s.whatsapp.net';
    await post(body);
    expect((await WhatsappLink.findOne({ team: 'principal' })).members[0].jids).toEqual(['5511999990000@s.whatsapp.net', '111@lid']);
  });

  test('autor desconhecido não entra em lugar nenhum', async () => {
    const body = message(GROUP, 'oi');
    body.data.key.participant = '999@lid';
    body.data.key.participantAlt = '5511900000000@s.whatsapp.net';
    await post(body);
    expect((await WhatsappLink.findOne({ team: 'principal' })).members).toHaveLength(0);
  });
});
