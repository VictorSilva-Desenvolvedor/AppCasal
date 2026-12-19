const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const fakeEvolution = require('../../helpers/fakeEvolution');
const { fixDayClock, releaseClock } = require('../../helpers/dayClock');
const { tokenFor } = require('../../helpers/authToken');
const User = require('../../../src/models/User');
const WhatsappLink = require('../../../src/models/WhatsappLink');
const WhatsappLog = require('../../../src/models/WhatsappLog');
const inbox = require('../../../src/services/whatsapp/inbox');

// Rotas /api/whatsapp/* (whatsapp-na-vps). UC10: cadastro do grupo por lista.
// UC11: só o espaço dono do número enxerga; a conta Teste não vê nada.
const GROUP = '120363000000000001@g.us';
let evo;
let victor;
let clara;
let teste;
const as = (user) => ({ Authorization: `Bearer ${tokenFor(user)}` });

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  fixDayClock();
  inbox.resetMemo();
  evo = fakeEvolution.install();
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  teste = await User.create({ name: 'Teste', password: 'senha123', team: 'teste' });
  evo.addGroup({
    id: GROUP,
    subject: 'Nós dois',
    participants: [
      { id: '5511999990000@s.whatsapp.net', lid: '111@lid', name: 'Victor' },
      { id: '222@lid', phoneNumber: '5511988887777@s.whatsapp.net', name: 'Clara' },
    ],
  });
  evo.addGroup({ id: '120363000000000002@g.us', subject: 'Família', participants: [] });
});

afterEach(async () => {
  fakeEvolution.uninstall();
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function pairAndConnect() {
  await request(app).post('/api/whatsapp/pair').set(as(victor)).send({});
  evo.setState('open');
  await WhatsappLink.updateOne({ team: 'principal' }, { $set: { state: 'connected', stateSince: new Date(), lastSignalAt: new Date() } });
}

describe('UC11: só o espaço dono do número', () => {
  test('a conta Teste não vê estado, QR code nem consegue parear', async () => {
    for (const [method, path] of [
      ['get', '/api/whatsapp/status'],
      ['post', '/api/whatsapp/pair'],
      ['post', '/api/whatsapp/restart'],
      ['get', '/api/whatsapp/groups'],
      ['post', '/api/whatsapp/group'],
      ['get', '/api/whatsapp/participants'],
      ['post', '/api/whatsapp/members'],
      ['post', '/api/whatsapp/app-only'],
    ]) {
      const res = await request(app)[method](path).set(as(teste)).send({});
      expect([method, path, res.status]).toEqual([method, path, 404]);
    }
    expect(evo.calls).toHaveLength(0);
  });

  test('sem login: 401', async () => {
    expect((await request(app).get('/api/whatsapp/status')).status).toBe(401);
  });

  test('sem as variáveis, as rotas não existem para ninguém', async () => {
    fakeEvolution.clearEnv();
    expect((await request(app).get('/api/whatsapp/status').set(as(victor))).status).toBe(404);
  });
});

describe('parear', () => {
  test('quem pareia vira o dono; recebe QR e, com o número, o código', async () => {
    const res = await request(app).post('/api/whatsapp/pair').set(as(victor)).send({});
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ state: 'connecting', qr: 'data:image/png;base64,QRQR', pairingCode: null });
    expect(evo.instance.webhook.headers).toEqual({ 'x-appcasal-secret': 'segredo-dos-avisos' });
    expect(String((await WhatsappLink.findOne({ team: 'principal' })).owner)).toBe(String(victor._id));

    const code = await request(app).post('/api/whatsapp/pair').set(as(victor)).send({ number: '11 99999-0000' });
    expect(code.body.pairingCode).toBe('ABCD1234');
  });

  test('o par não pareia nem cadastra no lugar do dono, mas vê o estado', async () => {
    await request(app).post('/api/whatsapp/pair').set(as(victor)).send({});
    expect((await request(app).post('/api/whatsapp/pair').set(as(clara)).send({})).status).toBe(403);
    expect((await request(app).post('/api/whatsapp/group').set(as(clara)).send({ jid: GROUP })).status).toBe(403);
    const status = await request(app).get('/api/whatsapp/status').set(as(clara));
    expect(status.status).toBe(200);
    expect(status.body).toMatchObject({ isOwner: false, ownerName: 'Victor' });
    expect(status.body.qr).toBeUndefined();
  });

  test('a Evolution fora do ar: 503 com mensagem legível', async () => {
    evo.failNext('network');
    const res = await request(app).post('/api/whatsapp/pair').set(as(victor)).send({});
    expect(res.status).toBe(503);
    expect(res.body.message).toMatch(/não respondeu/);
  });
});

describe('UC10: cadastro do grupo por lista', () => {
  test('lista os grupos do número sem guardar a lista', async () => {
    await pairAndConnect();
    const res = await request(app).get('/api/whatsapp/groups').set(as(victor));
    expect(res.status).toBe(200);
    expect(res.body.groups).toEqual([
      { jid: GROUP, name: 'Nós dois', size: 2 },
      { jid: '120363000000000002@g.us', name: 'Família', size: 0 },
    ]);
    const link = await WhatsappLink.findOne({ team: 'principal' }).lean();
    expect(JSON.stringify(link)).not.toContain('Família');
  });

  test('escolher grava o grupo; os participantes vêm dele; marcar quem é quem grava os identificadores', async () => {
    await pairAndConnect();
    const chosen = await request(app).post('/api/whatsapp/group').set(as(victor)).send({ jid: GROUP });
    expect(chosen.status).toBe(200);
    expect(await WhatsappLink.findOne({ team: 'principal' })).toMatchObject({ groupJid: GROUP, groupName: 'Nós dois' });

    const people = await request(app).get('/api/whatsapp/participants').set(as(victor));
    expect(people.body.participants).toEqual([
      { id: '5511999990000@s.whatsapp.net', name: 'Victor', phone: '5511999990000' },
      { id: '222@lid', name: 'Clara', phone: '5511988887777' },
    ]);

    const saved = await request(app)
      .post('/api/whatsapp/members')
      .set(as(victor))
      .send({ owner: '5511999990000@s.whatsapp.net', partner: '222@lid' });
    expect(saved.status).toBe(200);
    expect(saved.body.confirmation).toBe(true);
    const link = await WhatsappLink.findOne({ team: 'principal' });
    expect(link.members.map((m) => ({ user: String(m.user), role: m.role, jids: m.jids }))).toEqual([
      { user: String(victor._id), role: 'owner', jids: ['5511999990000@s.whatsapp.net', '111@lid'] },
      { user: String(clara._id), role: 'partner', jids: ['222@lid', '5511988887777@s.whatsapp.net'] },
    ]);
    // O número vem de carona, quando legível.
    expect((await User.findById(clara._id)).whatsappNumber).toBe('5511988887777');
    // A confirmação do robô no grupo, com prefixo.
    expect(evo.sent).toHaveLength(1);
    expect(evo.sent[0].number).toBe(GROUP);
    expect(evo.sent[0].text).toContain('Victor');
    expect(evo.sent[0].text).toContain('Clara');

    const status = await request(app).get('/api/whatsapp/status').set(as(clara));
    expect(status.body).toMatchObject({ status: 'connected', group: { name: 'Nós dois' } });
    expect(status.body.members.map((m) => [m.role, m.name])).toEqual([
      ['owner', 'Victor'],
      ['partner', 'Clara'],
    ]);
  });

  test('a mesma pessoa não pode ser os dois, e só vale quem está no grupo', async () => {
    await pairAndConnect();
    await request(app).post('/api/whatsapp/group').set(as(victor)).send({ jid: GROUP });
    const same = await request(app).post('/api/whatsapp/members').set(as(victor)).send({ owner: '222@lid', partner: '222@lid' });
    expect(same.status).toBe(400);
    const outsider = await request(app).post('/api/whatsapp/members').set(as(victor)).send({ owner: '999@lid', partner: '222@lid' });
    expect(outsider.status).toBe(400);
    expect((await WhatsappLink.findOne({ team: 'principal' })).members).toHaveLength(0);
  });

  test('grupo que não é do número é recusado; trocar de grupo apaga quem é quem', async () => {
    await pairAndConnect();
    expect((await request(app).post('/api/whatsapp/group').set(as(victor)).send({ jid: '120363999@g.us' })).status).toBe(400);
    await request(app).post('/api/whatsapp/group').set(as(victor)).send({ jid: GROUP });
    await request(app).post('/api/whatsapp/members').set(as(victor)).send({ owner: '5511999990000@s.whatsapp.net', partner: '222@lid' });
    await request(app).post('/api/whatsapp/group').set(as(victor)).send({ jid: '120363000000000002@g.us' });
    expect((await WhatsappLink.findOne({ team: 'principal' })).members).toHaveLength(0);
  });

  test('a rota dos avisos passa a reconhecer o grupo novo na hora', async () => {
    await pairAndConnect();
    const seen = [];
    inbox.onGroupMessage((m) => seen.push(m));
    await request(app).post('/api/whatsapp/group').set(as(victor)).send({ jid: GROUP });
    await request(app)
      .post('/api/bot/whatsapp')
      .set({ 'x-appcasal-secret': 'segredo-dos-avisos' })
      .send({ event: 'messages.upsert', instance: 'appcasal', data: { key: { remoteJid: GROUP, id: 'X' } } });
    inbox.offGroupMessage();
    expect(seen).toHaveLength(1);
  });
});

describe('reiniciar e "só app"', () => {
  test('reiniciar à mão fica no registro', async () => {
    await pairAndConnect();
    const res = await request(app).post('/api/whatsapp/restart').set(as(clara));
    expect(res.status).toBe(200);
    expect(evo.restarts).toBe(1);
    expect(await WhatsappLog.countDocuments({ kind: 'restart', reason: 'manual' })).toBe(1);
  });

  test('"só app" à mão liga e desliga, e aparece no estado com as últimas quedas', async () => {
    await pairAndConnect();
    await WhatsappLog.create({ team: 'principal', kind: 'outage', startedAt: new Date(Date.now() - 3600000), endedAt: new Date(Date.now() - 600000) });
    await request(app).post('/api/whatsapp/app-only').set(as(clara)).send({ on: true });
    let status = await request(app).get('/api/whatsapp/status').set(as(victor));
    expect(status.body).toMatchObject({ status: 'app-only', appOnly: { forced: true, auto: false } });
    expect(status.body.outages).toHaveLength(1);
    expect(status.body.outages[0].minutes).toBe(50);
    await request(app).post('/api/whatsapp/app-only').set(as(victor)).send({ on: false });
    status = await request(app).get('/api/whatsapp/status').set(as(victor));
    expect(status.body.status).toBe('connected');
  });
});

describe('saúde do servidor', () => {
  test('GET /api/health traz o estado do WhatsApp quando ligado', async () => {
    await pairAndConnect();
    const res = await request(app).get('/api/health');
    expect(res.body.whatsapp).toMatchObject({ status: 'connected' });
    fakeEvolution.clearEnv();
    expect((await request(app).get('/api/health')).body.whatsapp).toBeNull();
  });
});

describe('UC23: nome do robô (robo-no-grupo)', () => {
  test('qualquer um dos dois troca; aparece no estado e nas linhas novas', async () => {
    await pairAndConnect();
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { groupJid: GROUP } });
    const res = await request(app).post('/api/whatsapp/robot-name').set(as(clara)).send({ name: '  Sapo  ' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ robotName: 'Sapo' });
    expect((await request(app).get('/api/whatsapp/status').set(as(victor))).body.robotName).toBe('Sapo');
    const { sendToGroup, MARK } = require('../../../src/services/whatsapp/sendToGroup');
    await sendToGroup({ team: 'principal', text: 'oi' });
    expect(evo.sent.at(-1).text).toBe(`${MARK}🤖 Sapo: oi`);
  });

  test('vazio volta ao só 🤖; nome com emoji, marca ou longo demais é recusado', async () => {
    await pairAndConnect();
    expect((await request(app).post('/api/whatsapp/robot-name').set(as(victor)).send({ name: '' })).body).toEqual({ robotName: '' });
    for (const name of ['🤖 Robô', 'a\u2063b', 'x'.repeat(21), 'Sapo: ']) {
      const res = await request(app).post('/api/whatsapp/robot-name').set(as(victor)).send({ name });
      expect([name, res.status]).toEqual([name, 400]);
    }
  });

  test('outro espaço: 404', async () => {
    expect((await request(app).post('/api/whatsapp/robot-name').set(as(teste)).send({ name: 'X' })).status).toBe(404);
  });
});

// resumo-no-grupo (UC15): liga, desliga e horário das mensagens automáticas.
describe('POST /api/whatsapp/group-posts', () => {
  test('começa desligado; qualquer um dos dois liga e muda o horário; aparece no estado', async () => {
    await pairAndConnect();
    const before = (await request(app).get('/api/whatsapp/status').set(as(victor))).body.groupPosts;
    expect(before).toEqual({ enabled: false, morningTime: '07:00', lastMorningAt: null });
    const res = await request(app).post('/api/whatsapp/group-posts').set(as(clara)).send({ enabled: true, morningTime: '08:30' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ enabled: true, morningTime: '08:30' });
    const after = (await request(app).get('/api/whatsapp/status').set(as(victor))).body.groupPosts;
    expect(after).toMatchObject({ enabled: true, morningTime: '08:30' });
  });

  test('só o que veio muda; a última hora do resumo enviado aparece no estado', async () => {
    await pairAndConnect();
    await request(app).post('/api/whatsapp/group-posts').set(as(victor)).send({ enabled: true });
    const GroupPost = require('../../../src/models/GroupPost');
    const sentAt = new Date('2026-12-18T10:04:00.000Z');
    await GroupPost.create({ team: 'principal', subject: 'manha', day: '2026-12-18', key: 'k1', state: 'sent', sentAt });
    const res = await request(app).post('/api/whatsapp/group-posts').set(as(victor)).send({ morningTime: '07:30' });
    expect(res.body).toEqual({ enabled: true, morningTime: '07:30' });
    const status = (await request(app).get('/api/whatsapp/status').set(as(victor))).body.groupPosts;
    expect(status.lastMorningAt).toBe(sentAt.toISOString());
  });

  test('horário fora de 7h a 10h ou mal escrito: 400', async () => {
    await pairAndConnect();
    for (const morningTime of ['06:59', '10:01', '7h', '25:00', '']) {
      const res = await request(app).post('/api/whatsapp/group-posts').set(as(victor)).send({ morningTime });
      expect([morningTime, res.status]).toEqual([morningTime, 400]);
    }
    expect((await request(app).post('/api/whatsapp/group-posts').set(as(victor)).send({ enabled: 'sim' })).status).toBe(400);
  });

  test('outro espaço: 404', async () => {
    expect((await request(app).post('/api/whatsapp/group-posts').set(as(teste)).send({ enabled: true })).status).toBe(404);
  });
});
