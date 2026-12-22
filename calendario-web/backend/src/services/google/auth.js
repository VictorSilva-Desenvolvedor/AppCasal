// Conexão e autorização de cada pessoa com o Google (agenda-google): o
// endereço de consentimento, a troca do código, a renovação do acesso e a
// desconexão. Cada pessoa tem a sua conexão (GoogleLink); a autorização de
// uma nunca é usada para a agenda da outra.
const jwt = require('jsonwebtoken');
const GoogleLink = require('../../models/GoogleLink');
const GoogleEventLink = require('../../models/GoogleEventLink');
const transport = require('./transport');
const { encrypt, decrypt } = require('./crypto');
const { requireConfig, isGoogleEnabled, disabledError, SCOPES, CALENDAR_SCOPE } = require('./config');

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const STATE_PURPOSE = 'google-connect';
const STATE_TTL = '10m';
// Renova um pouco antes de vencer, para o pedido não chegar ao Google vencido.
const EARLY_MS = 60 * 1000;

function codedError(code, message, status = 400) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

// A marca (`state`) que vai e volta do Google: assinada com a chave da
// sessão, diz de quem é o pedido e vence em 10 minutos.
// `purpose` separa a agenda do Drive (contexto-no-drive), que usa o mesmo
// retorno: a marca diz para qual dos dois era o pedido.
function signState({ userId, team }, purpose = STATE_PURPOSE) {
  return jwt.sign({ uid: String(userId), team, purpose }, process.env.JWT_SECRET, { expiresIn: STATE_TTL });
}

// O endereço de consentimento do Google com as permissões pedidas. Pede só o
// que falta (`include_granted_scopes`): quem conecta o Drive não precisa dar
// de novo a agenda, e quem só usa a agenda nunca vê o pedido do Drive.
function buildConsentUrl({ scopes, state }) {
  const config = requireConfig();
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: scopes.join(' '),
    access_type: 'offline',
    // Toda vez: sem isso o Google só devolve o refresh na primeira autorização.
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

function consentUrl({ userId, team }) {
  requireConfig();
  if (!isGoogleEnabled(process.env, team)) throw disabledError();
  return buildConsentUrl({ scopes: SCOPES, state: signState({ userId, team }) });
}

// Para qual pedido é a marca (null se inválida ou vencida).
function statePurpose(state) {
  try {
    return jwt.verify(String(state || ''), process.env.JWT_SECRET).purpose || null;
  } catch {
    return null;
  }
}

function readState(state, purpose = STATE_PURPOSE) {
  try {
    const payload = jwt.verify(String(state || ''), process.env.JWT_SECRET);
    if (payload.purpose !== purpose || !payload.uid) throw new Error('propósito');
    return { userId: payload.uid, team: payload.team };
  } catch {
    throw codedError('GOOGLE_BAD_STATE', 'Pedido de conexão inválido ou vencido');
  }
}

// O id_token vem direto do Google pela conexão segura da troca: basta ler.
function readIdToken(idToken) {
  try {
    return JSON.parse(Buffer.from(String(idToken).split('.')[1], 'base64url').toString('utf8'));
  } catch {
    return {};
  }
}

async function tokenRequest(form) {
  const config = requireConfig();
  return transport.send({
    method: 'POST',
    url: TOKEN_URL,
    form: { client_id: config.clientId, client_secret: config.clientSecret, ...form },
  });
}

// Troca o código do retorno do Google pelos tokens e grava a conexão. Se a
// pessoa desmarcou a agenda na tela do Google, a permissão não vem: recusa
// (GOOGLE_SCOPE_MISSING) sem mexer na conexão que já havia. Outra
// conta Google na mesma pessoa: esquece a agenda e os envios antigos (a
// agenda velha fica na conta velha; tudo é reenviado para a nova).
async function exchangeCode({ code, userId, team }) {
  const config = requireConfig();
  const { status, body } = await tokenRequest({ code, grant_type: 'authorization_code', redirect_uri: config.redirectUri });
  if (status !== 200 || !body?.access_token) {
    throw codedError('GOOGLE_EXCHANGE_FAILED', `O Google recusou a conexão (${body?.error || status})`, 502);
  }
  if (!String(body.scope || '').split(' ').includes(CALENDAR_SCOPE)) {
    throw codedError('GOOGLE_SCOPE_MISSING', 'A permissão da agenda não foi dada', 400);
  }
  const claims = readIdToken(body.id_token);
  const previous = await GoogleLink.findOne({ user: userId });
  const otherAccount = Boolean(previous?.googleSub && claims.sub && previous.googleSub !== claims.sub);
  if (otherAccount) await GoogleEventLink.deleteMany({ user: userId });

  const update = {
    team,
    status: 'connected',
    email: claims.email || previous?.email || '',
    googleSub: claims.sub || previous?.googleSub || '',
    accessToken: encrypt(body.access_token),
    accessExpiresAt: new Date(Date.now() + (body.expires_in || 3600) * 1000),
    connectedAt: new Date(),
    lastError: '',
    reconnectNotifiedAt: null,
  };
  if (body.refresh_token) update.refreshToken = encrypt(body.refresh_token);
  if (otherAccount) update.calendarId = '';
  return GoogleLink.findOneAndUpdate({ user: userId }, { $set: update }, { upsert: true, returnDocument: 'after' });
}

// A autorização venceu ou foi retirada: só esta pessoa precisa reconectar.
// Quem reage (aviso) é o `reconnect.js`, pendurado aqui.
async function markNeedsReconnect(link, reason) {
  const updated = await GoogleLink.findOneAndUpdate(
    { _id: link._id },
    { $set: { status: 'needs-reconnect', lastError: reason, accessToken: '' } },
    { returnDocument: 'after' }
  );
  await require('./reconnect').reconnectNeeded(updated);
  return updated;
}

// O acesso de uma pessoa, renovado se precisar. Autorização recusada (vencida
// ou retirada) vira GOOGLE_RECONNECT.
async function accessTokenFor(userId) {
  const link = await GoogleLink.findOne({ user: userId });
  if (!link || link.status !== 'connected' || !link.refreshToken) {
    throw codedError('GOOGLE_RECONNECT', 'Google Agenda não conectado', 409);
  }
  if (link.accessToken && link.accessExpiresAt && link.accessExpiresAt.getTime() - EARLY_MS > Date.now()) {
    return decrypt(link.accessToken);
  }
  const { status, body } = await tokenRequest({ grant_type: 'refresh_token', refresh_token: decrypt(link.refreshToken) });
  if (status === 400 || status === 401) {
    // invalid_grant: venceu (7 dias no modo teste, 6 meses sem uso) ou foi retirada.
    await markNeedsReconnect(link, `Autorização recusada pelo Google (${body?.error || status})`);
    throw codedError('GOOGLE_RECONNECT', 'Precisa reconectar o Google Agenda', 409);
  }
  if (status !== 200 || !body?.access_token) {
    throw codedError('GOOGLE_UNAVAILABLE', `Google indisponível ao renovar (${status})`, 502);
  }
  await GoogleLink.updateOne(
    { _id: link._id },
    { $set: { accessToken: encrypt(body.access_token), accessExpiresAt: new Date(Date.now() + (body.expires_in || 3600) * 1000) } }
  );
  return body.access_token;
}

// Desconectar: revoga no Google (se der) e apaga os tokens. A agenda fica na
// conta da pessoa; reconectar com a mesma conta volta a usá-la.
async function disconnect(userId) {
  const link = await GoogleLink.findOne({ user: userId });
  if (!link) return null;
  const token = link.refreshToken ? decrypt(link.refreshToken) : '';
  if (token) {
    await transport.send({ method: 'POST', url: REVOKE_URL, form: { token } }).catch(() => null);
  }
  return GoogleLink.findOneAndUpdate(
    { _id: link._id },
    { $set: { status: 'disconnected', accessToken: '', refreshToken: '', accessExpiresAt: null, lastError: '' } },
    { returnDocument: 'after' }
  );
}

module.exports = {
  consentUrl,
  buildConsentUrl,
  signState,
  statePurpose,
  readState,
  readIdToken,
  tokenRequest,
  exchangeCode,
  accessTokenFor,
  markNeedsReconnect,
  disconnect,
  codedError,
};
