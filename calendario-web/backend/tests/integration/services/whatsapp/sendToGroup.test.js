const db = require('../../../helpers/db');
const fakeEvolution = require('../../../helpers/fakeEvolution');
const WhatsappLink = require('../../../../src/models/WhatsappLink');
const { sendToGroup, MARK, PREFIX } = require('../../../../src/services/whatsapp/sendToGroup');

// UC5: o envio recusa qualquer destino que não seja o grupo cadastrado, e todo
// texto sai com o prefixo visível e a marca invisível.
const GROUP = '120363000000000001@g.us';
let evo;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  evo = fakeEvolution.install();
  evo.instance = { name: 'appcasal' };
  evo.setState('open');
  await WhatsappLink.create({ team: 'principal', state: 'connected', groupJid: GROUP, groupName: 'Nós dois' });
});

afterEach(async () => {
  fakeEvolution.uninstall();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('sai para o grupo com marca e prefixo, e o identificador fica guardado', async () => {
  const res = await sendToGroup({ team: 'principal', text: 'Grupo cadastrado.' });
  expect(res).toEqual({ id: 'ROBO1' });
  expect(evo.sent).toEqual([{ number: GROUP, text: `${MARK}${PREFIX}Grupo cadastrado.`, id: 'ROBO1' }]);
  expect(MARK).toMatch(/^[\u2060-\u2064]$/);
  expect(PREFIX.startsWith('🤖')).toBe(true);
  expect((await WhatsappLink.findOne({ team: 'principal' })).sentIds).toEqual(['ROBO1']);
});

test('várias linhas: o prefixo vai uma vez, na primeira', async () => {
  await sendToGroup({ team: 'principal', text: 'Linha 1\nLinha 2' });
  expect(evo.sent[0].text).toBe(`${MARK}${PREFIX}Linha 1\nLinha 2`);
});

test('qualquer outro destino é recusado, sem chamar a Evolution', async () => {
  await expect(sendToGroup({ team: 'principal', text: 'oi', to: '5511988887777@s.whatsapp.net' })).rejects.toMatchObject({ code: 'WRONG_DESTINATION' });
  await expect(sendToGroup({ team: 'principal', text: 'oi', to: '120363999999999999@g.us' })).rejects.toMatchObject({ code: 'WRONG_DESTINATION' });
  expect(evo.sent).toHaveLength(0);
});

test('sem grupo cadastrado, ou de outro espaço, recusa', async () => {
  await WhatsappLink.updateOne({ team: 'principal' }, { $set: { groupJid: '' } });
  await expect(sendToGroup({ team: 'principal', text: 'oi' })).rejects.toMatchObject({ code: 'NO_GROUP' });
  await expect(sendToGroup({ team: 'teste', text: 'oi' })).rejects.toMatchObject({ code: 'NO_GROUP' });
  expect(evo.sent).toHaveLength(0);
});

test('modo "só app" não escreve no grupo', async () => {
  await WhatsappLink.updateOne({ team: 'principal' }, { $set: { appOnlyForced: true } });
  await expect(sendToGroup({ team: 'principal', text: 'oi' })).rejects.toMatchObject({ code: 'APP_ONLY' });
  expect(evo.sent).toHaveLength(0);
});

test('texto vazio é recusado', async () => {
  await expect(sendToGroup({ team: 'principal', text: '   ' })).rejects.toMatchObject({ code: 'EMPTY' });
});

test('guarda só os últimos 50 identificadores', async () => {
  await WhatsappLink.updateOne({ team: 'principal' }, { $set: { sentIds: Array.from({ length: 50 }, (_, i) => `OLD${i}`) } });
  await sendToGroup({ team: 'principal', text: 'oi' });
  const { sentIds } = await WhatsappLink.findOne({ team: 'principal' });
  expect(sentIds).toHaveLength(50);
  expect(sentIds[0]).toBe('OLD1');
  expect(sentIds.at(-1)).toBe('ROBO1');
});

// robo-no-grupo: citar, reagir, o nome do robô e o disjuntor.
describe('robo-no-grupo', () => {
  const { reactInGroup, resetCounters, LIMITS } = require('../../../../src/services/whatsapp/sendToGroup');
  const NotificationJob = require('../../../../src/models/NotificationJob');
  const User = require('../../../../src/models/User');
  const original = { remoteJid: GROUP, id: 'M1', fromMe: false, participant: '111@lid' };

  beforeEach(() => resetCounters());

  test('responde citando a mensagem original, com o autor', async () => {
    await sendToGroup({ team: 'principal', text: 'Que dia?', quote: { key: original, text: 'dentista' } });
    const call = evo.calls.find((c) => c.path.includes('sendText'));
    expect(call.json.quoted).toEqual({ key: original, message: { conversation: 'dentista' } });
  });

  test('reage só no grupo cadastrado, com o autor no key', async () => {
    await reactInGroup({ team: 'principal', key: original, emoji: '✅' });
    expect(evo.reactions).toEqual([{ key: original, reaction: '✅' }]);
    await expect(reactInGroup({ team: 'principal', key: { ...original, remoteJid: '5511@s.whatsapp.net' }, emoji: '✅' })).rejects.toMatchObject({
      code: 'WRONG_DESTINATION',
    });
  });

  test('UC23: o nome do robô entra depois do emoji', async () => {
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { robotName: 'Sapo' } });
    await sendToGroup({ team: 'principal', text: 'Dentista, qui 24/12 às 15h' });
    expect(evo.sent[0].text).toBe(`${MARK}🤖 Sapo: Dentista, qui 24/12 às 15h`);
  });

  test('UC14: passou do teto por minuto, o robô para, entra em "só app" e o dono é avisado', async () => {
    const owner = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { owner: owner._id } });
    for (let i = 0; i < LIMITS.perMinute; i += 1) await sendToGroup({ team: 'principal', text: `linha ${i}` });
    await expect(sendToGroup({ team: 'principal', text: 'uma a mais' })).rejects.toMatchObject({ code: 'CIRCUIT_OPEN' });
    expect(evo.sent).toHaveLength(LIMITS.perMinute);
    const link = await WhatsappLink.findOne({ team: 'principal' });
    expect(link.appOnlyForced).toBe(true);
    const job = await NotificationJob.findOne({ type: 'G.robo-pausado' });
    expect(String(job.user)).toBe(String(owner._id));
    await expect(reactInGroup({ team: 'principal', key: original, emoji: '✅' })).rejects.toMatchObject({ code: 'APP_ONLY' });
  });

  test('UC14: as reações contam no teto por hora', async () => {
    const t0 = Date.now();
    const spy = jest.spyOn(Date, 'now');
    try {
      for (let i = 0; i < LIMITS.perHour; i += 1) {
        spy.mockReturnValue(t0 + i * 61 * 1000 / (LIMITS.perHour / 50));
        await reactInGroup({ team: 'principal', key: { ...original, id: `M${i}` }, emoji: '✅' });
      }
      spy.mockReturnValue(t0 + 50 * 60 * 1000);
      await expect(reactInGroup({ team: 'principal', key: original, emoji: '✅' })).rejects.toMatchObject({ code: 'CIRCUIT_OPEN' });
    } finally {
      spy.mockRestore();
    }
  });
});
