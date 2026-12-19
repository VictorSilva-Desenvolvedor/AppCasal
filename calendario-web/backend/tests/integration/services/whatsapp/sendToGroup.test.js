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
