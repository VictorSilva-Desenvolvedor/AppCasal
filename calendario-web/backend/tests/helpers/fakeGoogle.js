// Um Google de mentira (agenda-google): troca o transporte de
// services/google/transport.js por uma memória com as contas, os tokens, as
// agendas e os eventos. Nenhum teste fala com o Google de verdade.
//
// Uso:
//   const google = fakeGoogle.install();   // em beforeEach
//   google.addAccount({ code: 'cod-victor', email: 'victor@gmail.com', sub: 's1' });
//   google.failNext(503)                    // a próxima chamada à agenda falha
//   fakeGoogle.uninstall();                 // em afterEach
const transport = require('../../src/services/google/transport');

const TEST_ENV = {
  GOOGLE_CLIENT_ID: 'cliente-teste.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'segredo-teste',
  GOOGLE_REDIRECT_URI: 'https://app.teste/api/google/callback',
  GOOGLE_TOKEN_KEY: 'a'.repeat(64),
};

function setEnv() {
  Object.assign(process.env, TEST_ENV);
}

function clearEnv() {
  for (const key of Object.keys(TEST_ENV)) delete process.env[key];
}

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

function createFake() {
  let seq = 0;
  const accounts = new Map(); // code -> { email, sub }
  const refreshTokens = new Map(); // refresh -> sub
  const accessTokens = new Map(); // access -> sub
  const calendars = new Map(); // calendarId -> { sub, summary, events: Map }
  const failures = []; // { status, body, match }
  const calls = [];

  const api = {
    calls,
    calendars,
    addAccount({ code, email, sub }) {
      accounts.set(code, { email, sub });
    },
    // A próxima chamada que casar com `match` (texto do caminho; padrão: a
    // agenda) responde com este estado.
    failNext(status, { match = '/calendar/', body = { error: { code: status, message: 'falha de mentira' } }, times = 1 } = {}) {
      for (let i = 0; i < times; i += 1) failures.push({ status, body, match });
    },
    // O dono retirou o acesso: refresh e acesso param de valer.
    revoke(sub) {
      for (const [token, owner] of [...refreshTokens, ...accessTokens]) {
        if (owner === sub) {
          refreshTokens.delete(token);
          accessTokens.delete(token);
        }
      }
    },
    // O acesso venceu (o refresh continua valendo).
    expireAccess() {
      accessTokens.clear();
    },
    eventsOf(calendarId) {
      const cal = calendars.get(calendarId);
      return cal ? [...cal.events.values()] : [];
    },
    calendarOf(sub) {
      return [...calendars.entries()].find(([, c]) => c.sub === sub)?.[0] || null;
    },
    handle,
  };

  function json(status, body) {
    return { status, body };
  }

  function issueTokens(sub) {
    seq += 1;
    const access = `acesso-${sub}-${seq}`;
    accessTokens.set(access, sub);
    return { access_token: access, expires_in: 3599, token_type: 'Bearer' };
  }

  function handle(req) {
    calls.push(req);
    const url = new URL(req.url);
    const fail = failures.findIndex((f) => url.pathname.includes(f.match) || req.url.includes(f.match));
    if (fail >= 0) {
      const [f] = failures.splice(fail, 1);
      if (f.status === 'network') throw new Error('rede caiu');
      return json(f.status, f.body);
    }

    if (url.host === 'oauth2.googleapis.com' && url.pathname === '/token') {
      const form = req.form || {};
      if (form.client_id !== TEST_ENV.GOOGLE_CLIENT_ID || form.client_secret !== TEST_ENV.GOOGLE_CLIENT_SECRET) {
        return json(401, { error: 'invalid_client' });
      }
      if (form.grant_type === 'authorization_code') {
        const account = accounts.get(form.code);
        if (!account || form.redirect_uri !== TEST_ENV.GOOGLE_REDIRECT_URI) return json(400, { error: 'invalid_grant' });
        accounts.delete(form.code);
        seq += 1;
        const refresh = `refresh-${account.sub}-${seq}`;
        refreshTokens.set(refresh, account.sub);
        const idToken = `${b64url({ alg: 'none' })}.${b64url({ sub: account.sub, email: account.email, email_verified: true })}.x`;
        return json(200, { ...issueTokens(account.sub), refresh_token: refresh, id_token: idToken, scope: 'openid email' });
      }
      if (form.grant_type === 'refresh_token') {
        const sub = refreshTokens.get(form.refresh_token);
        if (!sub) return json(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' });
        return json(200, issueTokens(sub));
      }
      return json(400, { error: 'unsupported_grant_type' });
    }

    if (url.host === 'oauth2.googleapis.com' && url.pathname === '/revoke') {
      api.revoke(refreshTokens.get(req.form?.token) || accessTokens.get(req.form?.token));
      return json(200, {});
    }

    if (url.host !== 'www.googleapis.com') return json(404, { error: 'host desconhecido' });
    const auth = (req.headers?.Authorization || '').replace('Bearer ', '');
    const sub = accessTokens.get(auth);
    if (!sub) return json(401, { error: { code: 401, message: 'Invalid Credentials' } });

    const parts = url.pathname.replace('/calendar/v3/', '').split('/').map(decodeURIComponent);
    if (parts[0] === 'calendars' && parts.length === 1 && req.method === 'POST') {
      seq += 1;
      const id = `agenda${seq}@group.calendar.google.com`;
      calendars.set(id, { sub, summary: req.json.summary, timeZone: req.json.timeZone, events: new Map() });
      return json(200, { id, summary: req.json.summary });
    }
    if (parts[0] === 'calendars' && parts[2] === 'events') {
      const cal = calendars.get(parts[1]);
      if (!cal || cal.sub !== sub) return json(404, { error: { code: 404, message: 'Not Found' } });
      const eventId = parts[3];
      if (req.method === 'POST' && !eventId) {
        const existing = cal.events.get(req.json.id);
        if (existing) return json(409, { error: { code: 409, errors: [{ reason: 'duplicate' }], message: 'The requested identifier already exists.' } });
        cal.events.set(req.json.id, { ...req.json, status: 'confirmed' });
        return json(200, cal.events.get(req.json.id));
      }
      if (req.method === 'PUT' && eventId) {
        if (!cal.events.has(eventId)) return json(404, { error: { code: 404, message: 'Not Found' } });
        cal.events.set(eventId, { ...req.json, id: eventId });
        return json(200, cal.events.get(eventId));
      }
      if (req.method === 'DELETE' && eventId) {
        const existing = cal.events.get(eventId);
        if (!existing) return json(404, { error: { code: 404, message: 'Not Found' } });
        if (existing.status === 'cancelled') return json(410, { error: { code: 410, errors: [{ reason: 'deleted' }], message: 'Resource has been deleted' } });
        existing.status = 'cancelled';
        return { status: 204, body: null };
      }
    }
    return json(404, { error: { code: 404, message: 'rota de mentira desconhecida' } });
  }

  return api;
}

function install({ env = true } = {}) {
  if (env) setEnv();
  const fake = createFake();
  transport.useTransport(async (req) => fake.handle(req));
  return fake;
}

function uninstall() {
  transport.resetTransport();
  clearEnv();
}

module.exports = { install, uninstall, setEnv, clearEnv, TEST_ENV };
