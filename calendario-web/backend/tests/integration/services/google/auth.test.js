const User = require('../../../../src/models/User');
const GoogleLink = require('../../../../src/models/GoogleLink');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const auth = require('../../../../src/services/google/auth');
const { isGoogleEnabled } = require('../../../../src/services/google/config');

// Autorização por pessoa (UC11): endereço de consentimento, troca do código,
// tokens guardados cifrados e renovação sozinha.
let google;
let victor;
let clara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  google = fakeGoogle.install();
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  google.addAccount({ code: 'cod-victor', email: 'victor@gmail.com', sub: 'sub-victor' });
  google.addAccount({ code: 'cod-clara', email: 'clara@gmail.com', sub: 'sub-clara' });
});

afterEach(async () => {
  fakeGoogle.uninstall();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const actor = (user) => ({ userId: String(user._id), team: user.team });

test('sem as variáveis, a função fica desligada', () => {
  expect(isGoogleEnabled()).toBe(true);
  delete process.env.GOOGLE_CLIENT_SECRET;
  expect(isGoogleEnabled()).toBe(false);
  expect(() => auth.consentUrl(actor(victor))).toThrow(expect.objectContaining({ code: 'GOOGLE_DISABLED' }));
});

test('só os espaços de casal liberados podem conectar (padrão: principal)', () => {
  expect(isGoogleEnabled({ ...process.env, GOOGLE_TEAMS: '' }, 'principal')).toBe(true);
  expect(isGoogleEnabled(process.env, 'teste')).toBe(false);
  expect(isGoogleEnabled({ ...process.env, GOOGLE_TEAMS: 'principal,teste' }, 'teste')).toBe(true);
});

test('o endereço de consentimento pede os escopos mínimos, offline, e leva uma marca assinada da pessoa', () => {
  const url = new URL(auth.consentUrl(actor(victor)));
  expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
  const p = url.searchParams;
  expect(p.get('client_id')).toBe(fakeGoogle.TEST_ENV.GOOGLE_CLIENT_ID);
  expect(p.get('redirect_uri')).toBe(fakeGoogle.TEST_ENV.GOOGLE_REDIRECT_URI);
  expect(p.get('response_type')).toBe('code');
  expect(p.get('scope')).toBe('openid email https://www.googleapis.com/auth/calendar.app.created');
  expect(p.get('access_type')).toBe('offline');
  expect(p.get('prompt')).toBe('consent');
  expect(auth.readState(p.get('state'))).toEqual({ userId: String(victor._id), team: 'principal' });
});

test('marca adulterada ou de outro propósito é recusada', () => {
  const state = new URL(auth.consentUrl(actor(victor))).searchParams.get('state');
  expect(() => auth.readState(`${state}x`)).toThrow(expect.objectContaining({ code: 'GOOGLE_BAD_STATE' }));
  const sessionToken = require('jsonwebtoken').sign({ id: String(victor._id) }, process.env.JWT_SECRET);
  expect(() => auth.readState(sessionToken)).toThrow(expect.objectContaining({ code: 'GOOGLE_BAD_STATE' }));
});

test('UC11: trocar o código guarda e-mail e tokens cifrados', async () => {
  const link = await auth.exchangeCode({ code: 'cod-victor', ...actor(victor) });
  expect(link.status).toBe('connected');
  expect(link.email).toBe('victor@gmail.com');
  const raw = await GoogleLink.findOne({ user: victor._id }).lean();
  expect(raw.refreshToken).not.toMatch(/refresh-sub-victor/);
  expect(raw.accessToken).not.toMatch(/acesso-sub-victor/);
  expect(raw.refreshToken.length).toBeGreaterThan(20);
});

test('UC11: o acesso é renovado sozinho quando vence; a conta de um não dá acesso à do outro', async () => {
  await auth.exchangeCode({ code: 'cod-victor', ...actor(victor) });
  await auth.exchangeCode({ code: 'cod-clara', ...actor(clara) });

  const first = await auth.accessTokenFor(victor._id);
  expect(first).toMatch(/^acesso-sub-victor-/);
  expect(await auth.accessTokenFor(clara._id)).toMatch(/^acesso-sub-clara-/);

  // Venceu: a próxima pede um acesso novo com o refresh.
  await GoogleLink.updateOne({ user: victor._id }, { accessExpiresAt: new Date(Date.now() - 1000) });
  const renewed = await auth.accessTokenFor(victor._id);
  expect(renewed).toMatch(/^acesso-sub-victor-/);
  expect(renewed).not.toBe(first);
  const refreshCalls = google.calls.filter((c) => c.form?.grant_type === 'refresh_token');
  expect(refreshCalls).toHaveLength(1);
});

test('código inválido não conecta', async () => {
  await expect(auth.exchangeCode({ code: 'cod-errado', ...actor(victor) })).rejects.toThrow();
  expect(await GoogleLink.findOne({ user: victor._id, status: 'connected' })).toBeNull();
});

test('sem a caixinha da agenda marcada, recusa e não conecta (nem estraga a conexão de antes)', async () => {
  google.addAccount({ code: 'cod-sem-agenda', email: 'victor@gmail.com', sub: 'sub-victor', scope: 'openid email' });
  await expect(auth.exchangeCode({ code: 'cod-sem-agenda', ...actor(victor) })).rejects.toMatchObject({ code: 'GOOGLE_SCOPE_MISSING' });
  expect(await GoogleLink.findOne({ user: victor._id })).toBeNull();

  await auth.exchangeCode({ code: 'cod-victor', ...actor(victor) });
  google.addAccount({ code: 'cod-sem-agenda-2', email: 'victor@gmail.com', sub: 'sub-victor', scope: 'openid email' });
  await expect(auth.exchangeCode({ code: 'cod-sem-agenda-2', ...actor(victor) })).rejects.toMatchObject({ code: 'GOOGLE_SCOPE_MISSING' });
  expect(await GoogleLink.findOne({ user: victor._id })).toMatchObject({ status: 'connected', email: 'victor@gmail.com' });
});

test('reconectar com outra conta Google esquece a agenda antiga', async () => {
  await auth.exchangeCode({ code: 'cod-victor', ...actor(victor) });
  await GoogleLink.updateOne({ user: victor._id }, { calendarId: 'agenda-velha' });
  google.addAccount({ code: 'cod-outra', email: 'outra@gmail.com', sub: 'sub-outra' });
  const link = await auth.exchangeCode({ code: 'cod-outra', ...actor(victor) });
  expect(link.email).toBe('outra@gmail.com');
  expect(link.calendarId).toBe('');
});

test('desconectar apaga os tokens e tenta revogar no Google', async () => {
  await auth.exchangeCode({ code: 'cod-victor', ...actor(victor) });
  await auth.disconnect(victor._id);
  const raw = await GoogleLink.findOne({ user: victor._id }).lean();
  expect(raw.status).toBe('disconnected');
  expect(raw.refreshToken).toBe('');
  expect(google.calls.some((c) => c.url.endsWith('/revoke'))).toBe(true);
});
