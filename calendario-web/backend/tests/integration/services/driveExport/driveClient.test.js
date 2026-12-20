// Cliente do Drive (contexto-no-drive, Missão 3) com o Drive de mentira:
// acha ou cria a pasta "AppCasal — robô" e a subpasta `conversas`, cria e
// reescreve um arquivo. Nenhuma chamada de rede de verdade.
const User = require('../../../../src/models/User');
const DriveLink = require('../../../../src/models/DriveLink');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const driveAuth = require('../../../../src/services/driveExport/auth');
const client = require('../../../../src/services/driveExport/driveClient');

let google;
let victor;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  google = fakeGoogle.install();
  process.env.DRIVE_EXPORT_ENABLED = 'true';
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  google.addAccount({ code: 'cod-drive', email: 'victor@gmail.com', sub: 'sub-victor', scope: fakeGoogle.DRIVE_GRANT });
  await driveAuth.exchangeCode({ code: 'cod-drive', userId: victor._id, team: 'principal' });
});

afterEach(async () => {
  fakeGoogle.uninstall();
  delete process.env.DRIVE_EXPORT_ENABLED;
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('cria a pasta e a subpasta uma vez só e guarda os ids', async () => {
  const first = await client.ensureFolders('principal');
  const second = await client.ensureFolders('principal');
  expect(second).toEqual(first);
  const folders = google.driveFiles().filter((f) => f.mimeType === fakeGoogle.FOLDER_MIME);
  expect(folders.map((f) => f.name).sort()).toEqual(['AppCasal — robô', 'conversas']);
  expect(google.driveFile('conversas').parents).toEqual([first.folderId]);
  const link = await DriveLink.findOne({ team: 'principal' });
  expect(link).toMatchObject({ folderId: first.folderId, conversationsFolderId: first.conversationsFolderId });
});

test('pasta já existente (criada pelo app antes) é achada pelo nome, sem duplicar', async () => {
  const { folderId } = await client.ensureFolders('principal');
  await DriveLink.updateOne({ team: 'principal' }, { $set: { folderId: '', conversationsFolderId: '' } });
  expect((await client.ensureFolders('principal')).folderId).toBe(folderId);
  expect(google.driveFiles().filter((f) => f.name === 'AppCasal — robô')).toHaveLength(1);
});

test('pasta apagada à mão: cria de novo', async () => {
  const { folderId } = await client.ensureFolders('principal');
  google.trashDriveFile(folderId);
  const again = await client.ensureFolders('principal');
  expect(again.folderId).not.toBe(folderId);
  expect(google.driveFile('AppCasal — robô').id).toBe(again.folderId);
});

test('cria o arquivo e depois reescreve o mesmo, como markdown', async () => {
  const { conversationsFolderId } = await client.ensureFolders('principal');
  const id = await client.writeFile('principal', { parentId: conversationsFolderId, path: 'conversas/2026-12-18.md', content: '# um' });
  const again = await client.writeFile('principal', { parentId: conversationsFolderId, path: 'conversas/2026-12-18.md', content: '# dois' });
  expect(again).toBe(id);
  const file = google.driveFile('2026-12-18.md');
  expect(file).toMatchObject({ id, content: '# dois', parents: [conversationsFolderId] });
  expect(file.contentType).toMatch(/^text\/markdown/);
  expect(google.driveFiles().filter((f) => f.name === '2026-12-18.md')).toHaveLength(1);
});

test('arquivo apagado à mão: escreve um novo', async () => {
  const { folderId } = await client.ensureFolders('principal');
  const id = await client.writeFile('principal', { parentId: folderId, path: 'contexto.md', content: 'a' });
  google.trashDriveFile(id);
  const again = await client.writeFile('principal', { parentId: folderId, path: 'contexto.md', content: 'b' });
  expect(again).not.toBe(id);
  expect(google.driveFile('contexto.md')).toMatchObject({ id: again, content: 'b' });
});

test('Drive fora do ar: erro passageiro, com o estado', async () => {
  google.failNext(503, { match: '/drive/' });
  await expect(client.ensureFolders('principal')).rejects.toMatchObject({ status: 503, retryable: true });
});

test('sem a permissão do Drive: erro que pede reconectar', async () => {
  google.addAccount({ code: 'cod-sem-drive', email: 'outra@gmail.com', sub: 'sub-outra' });
  const tokens = await require('../../../../src/services/google/auth').tokenRequest({ code: 'cod-sem-drive', grant_type: 'authorization_code', redirect_uri: fakeGoogle.TEST_ENV.GOOGLE_REDIRECT_URI });
  const { encrypt } = require('../../../../src/services/google/crypto');
  await DriveLink.updateOne({ team: 'principal' }, { $set: { accessToken: encrypt(tokens.body.access_token), refreshToken: encrypt(tokens.body.refresh_token) } });
  await expect(client.ensureFolders('principal')).rejects.toMatchObject({ status: 403, reconnect: true });
});
