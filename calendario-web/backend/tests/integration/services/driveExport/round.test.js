// A rodada do Drive no relógio (contexto-no-drive, Missão 4).
// UC3: sem mensagens novas não chama o Drive; com novas, reescreve só o
// arquivo do dia. UC4: Drive fora do ar ou autorização retirada: registra o
// erro, não derruba nada e tenta de novo.
const User = require('../../../../src/models/User');
const BotMessage = require('../../../../src/models/BotMessage');
const DriveLink = require('../../../../src/models/DriveLink');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const driveAuth = require('../../../../src/services/driveExport/auth');
const round = require('../../../../src/services/driveExport/round');
const { defaultJobs } = require('../../../../src/services/clock');

let google;
let victor;

// 12h de São Paulo, 18/12/2026.
const T = (minutes) => new Date(Date.parse('2026-12-18T15:00:00Z') + minutes * 60 * 1000);

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  fixDayClock();
  google = fakeGoogle.install();
  process.env.DRIVE_EXPORT_ENABLED = 'true';
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  google.addAccount({ code: 'cod-drive', email: 'victor@gmail.com', sub: 'sub-victor', scope: fakeGoogle.DRIVE_GRANT });
  await driveAuth.exchangeCode({ code: 'cod-drive', userId: victor._id, team: 'principal' });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(async () => {
  fakeGoogle.uninstall();
  delete process.env.DRIVE_EXPORT_ENABLED;
  delete process.env.DRIVE_EXPORT_TEAM;
  releaseClock();
  jest.restoreAllMocks();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function message(at, fields = {}) {
  const when = new Date(at);
  return new BotMessage({ team: 'principal', source: 'app', author: victor._id, outcome: 'done', createdAt: when, updatedAt: when, ...fields }).save({ timestamps: false });
}

const uploads = (name) => google.calls.filter((c) => c.method === 'PATCH' && c.url.includes('/upload/') && google.driveFiles().find((f) => c.url.includes(`/${f.id}?`))?.name === name);

test('o relógio tem a rodada de 10 minutos e a reescrita do contexto à noite', () => {
  const jobs = defaultJobs();
  expect(jobs.find((j) => j.name === 'drive-conversas')).toMatchObject({ cron: '*/10 * * * *' });
  expect(jobs.find((j) => j.name === 'drive-contexto')).toMatchObject({ cron: '30 0 * * *' });
});

test('desligado (sem DRIVE_EXPORT_ENABLED ou sem as chaves do Google): não faz nada', async () => {
  delete process.env.DRIVE_EXPORT_ENABLED;
  const before = google.calls.length;
  expect(await round.runRound({ now: T(1) })).toEqual({ skipped: 'desligado' });
  expect(await round.writeContext({ now: T(1) })).toEqual({ skipped: 'desligado' });
  expect(google.calls.length).toBe(before);
});

test('ninguém conectou: não faz nada', async () => {
  await DriveLink.deleteMany({});
  expect(await round.runRound({ now: T(1) })).toEqual({ skipped: 'desconectado' });
});

test('primeira rodada: LEIA-ME, contexto e o arquivo do dia', async () => {
  await message(T(0), { text: 'marca dentista' });
  const out = await round.runRound({ now: T(1) });
  expect(out).toMatchObject({ days: ['2026-12-18'] });
  expect(google.driveFile('LEIA-ME.md').content).toContain('# AppCasal — robô');
  expect(google.driveFile('contexto.md').content).toContain('# Contexto do casal');
  expect(google.driveFile('2026-12-18.md').content).toContain('marca dentista');
  const link = await DriveLink.findOne({ team: 'principal' });
  expect(link.sentUntil.toISOString()).toBe(T(1).toISOString());
  expect(link.readmeWrittenAt).not.toBeNull();
});

test('UC3: rodada sem mensagens novas não chama o Drive (nem renova o acesso)', async () => {
  await message(T(0), { text: 'oi' });
  await round.runRound({ now: T(1) });
  const before = google.calls.length;
  expect(await round.runRound({ now: T(11) })).toEqual({ skipped: 'sem novidade' });
  expect(google.calls.length).toBe(before);
});

test('UC3: com mensagem nova, reescreve só o arquivo do dia dela', async () => {
  await message(T(-24 * 60), { text: 'de ontem' });
  await message(T(0), { text: 'de hoje' });
  await round.runRound({ now: T(1) });
  expect(google.driveFile('2026-12-17.md').content).toContain('de ontem');
  const yesterdayUploads = uploads('2026-12-17.md').length;

  await message(T(5), { text: 'mais uma de hoje' });
  const out = await round.runRound({ now: T(11) });
  expect(out.days).toEqual(['2026-12-18']);
  expect(google.driveFile('2026-12-18.md').content).toContain('mais uma de hoje');
  expect(uploads('2026-12-17.md').length).toBe(yesterdayUploads);
  expect(uploads('LEIA-ME.md')).toHaveLength(1);
});

test('UC3: resposta ou desfecho que chega depois também conta como novidade', async () => {
  const msg = await message(T(0), { text: 'oi', outcome: 'processing' });
  await round.runRound({ now: T(1) });
  await BotMessage.updateOne({ _id: msg._id }, { $set: { reply: 'Oi!', outcome: 'done', updatedAt: T(3) } }, { timestamps: false });
  await round.runRound({ now: T(11) });
  expect(google.driveFile('2026-12-18.md').content).toContain('Robô: Oi!');
});

test('a equipe teste nunca vai para o Drive', async () => {
  await message(T(0), { text: 'do principal' });
  await round.runRound({ now: T(1) });
  await new BotMessage({ team: 'teste', source: 'app', text: 'da equipe teste', outcome: 'done', createdAt: T(5), updatedAt: T(5) }).save({ timestamps: false });
  expect(await round.runRound({ now: T(11) })).toEqual({ skipped: 'sem novidade' });
  expect(google.driveFiles().some((f) => (f.content || '').includes('da equipe teste'))).toBe(false);
});

test('conferência: DRIVE_EXPORT_TEAM=teste manda só a equipe teste, numa pasta com "(teste)"', async () => {
  process.env.DRIVE_EXPORT_TEAM = 'teste';
  const tester = await User.create({ name: 'Teste', password: 'senha123', team: 'teste' });
  google.addAccount({ code: 'cod-teste', email: 'victor@gmail.com', sub: 'sub-victor', scope: fakeGoogle.DRIVE_GRANT });
  await driveAuth.exchangeCode({ code: 'cod-teste', userId: tester._id, team: 'teste' });
  await message(T(0), { text: 'do principal' });
  await new BotMessage({ team: 'teste', source: 'app', author: tester._id, text: 'da equipe teste', outcome: 'done', createdAt: T(0), updatedAt: T(0) }).save({ timestamps: false });
  await round.runRound({ now: T(1) });
  expect(google.driveFile('AppCasal — robô (teste)')).not.toBeNull();
  expect(google.driveFile('2026-12-18.md').content).toContain('da equipe teste');
  expect(google.driveFile('2026-12-18.md').content).not.toContain('do principal');
});

test('UC4: Drive fora do ar: registra, não lança, e manda na rodada seguinte', async () => {
  await message(T(0), { text: 'oi' });
  google.failNext(503, { match: '/drive/' });
  const out = await round.runRound({ now: T(1) });
  expect(out.error).toMatch(/503/);
  let link = await DriveLink.findOne({ team: 'principal' });
  expect(link).toMatchObject({ status: 'connected', failures: 1 });
  expect(link.lastError).toMatch(/503/);
  expect(link.sentUntil).toBeNull();
  expect(console.error).toHaveBeenCalled();

  await round.runRound({ now: T(11) });
  expect(google.driveFile('2026-12-18.md').content).toContain('oi');
  link = await DriveLink.findOne({ team: 'principal' });
  expect(link).toMatchObject({ failures: 0, lastError: '' });
});

test('UC4: rede caiu no meio: também só registra', async () => {
  await message(T(0), { text: 'oi' });
  google.failNext('network', { match: '/drive/' });
  const out = await round.runRound({ now: T(1) });
  expect(out.error).toMatch(/Sem resposta do Drive/);
});

test('UC4: autorização retirada: fica "precisa reconectar" e para de tentar', async () => {
  await message(T(0), { text: 'oi' });
  google.revoke('sub-victor');
  google.expireAccess();
  await DriveLink.updateOne({ team: 'principal' }, { $set: { accessExpiresAt: new Date(0) } });
  const out = await round.runRound({ now: T(1) });
  expect(out.error).toBeTruthy();
  const link = await DriveLink.findOne({ team: 'principal' });
  expect(link.status).toBe('needs-reconnect');
  expect(await round.runRound({ now: T(11) })).toEqual({ skipped: 'desconectado' });
});

test('UC4: permissão do Drive negada pelo Google: precisa reconectar', async () => {
  await message(T(0), { text: 'oi' });
  google.failNext(403, { match: '/drive/', body: { error: { code: 403, errors: [{ reason: 'insufficientPermissions' }], message: 'Insufficient Permission' } } });
  await round.runRound({ now: T(1) });
  expect((await DriveLink.findOne({ team: 'principal' })).status).toBe('needs-reconnect');
});

test('desconectado pelo dono: o envio para', async () => {
  await driveAuth.disconnect({ team: 'principal', userId: victor._id });
  await message(T(0), { text: 'oi' });
  const before = google.calls.length;
  expect(await round.runRound({ now: T(1) })).toEqual({ skipped: 'desconectado' });
  expect(google.calls.length).toBe(before);
});

test('à noite: reescreve o contexto.md', async () => {
  await round.runRound({ now: T(1) });
  const out = await round.writeContext({ now: T(13 * 60) });
  expect(out).toEqual({ written: true });
  expect(google.driveFile('contexto.md').content).toContain('Atualizado em 19/12/2026 às 01:00');
});
