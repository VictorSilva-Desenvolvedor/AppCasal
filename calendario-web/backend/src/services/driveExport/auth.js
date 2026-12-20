// Conectar o Google Drive do dono (contexto-no-drive). Usa o mesmo app do
// Google e o mesmo retorno da agenda (services/google/auth.js), mas pede só a
// permissão `drive.file` (o app só enxerga o que ele mesmo criou) e guarda a
// conexão à parte, em DriveLink, uma por espaço de casal.
//
// Desconectar NÃO revoga no Google: a revogação derrubaria junto a agenda da
// mesma pessoa (o Google revoga o app inteiro). Apaga os tokens daqui e o
// envio para; tirar o acesso de vez é na página de permissões da conta Google.
const DriveLink = require('../../models/DriveLink');
const googleAuth = require('../google/auth');
const { encrypt, decrypt } = require('../google/crypto');
const { driveConfig, disabledError, DRIVE_SCOPE } = require('./config');

const STATE_PURPOSE = 'drive-connect';
const EARLY_MS = 60 * 1000;
const { codedError } = googleAuth;

function requireDrive(team) {
  const config = driveConfig();
  if (!config || (team && config.team !== team)) throw disabledError();
  return config;
}

// Quem pode mexer: ninguém conectou ainda, ou é quem conectou.
function ownedByOther(link, userId) {
  return Boolean(link && link.status !== 'disconnected' && String(link.user) !== String(userId));
}

async function consentUrl({ userId, team }) {
  requireDrive(team);
  const link = await DriveLink.findOne({ team });
  if (ownedByOther(link, userId)) throw codedError('DRIVE_OWNED', 'Só quem conectou o Drive pode trocar a conexão', 403);
  return googleAuth.buildConsentUrl({
    scopes: ['openid', 'email', DRIVE_SCOPE],
    state: googleAuth.signState({ userId, team }, STATE_PURPOSE),
  });
}

function readState(state) {
  return googleAuth.readState(state, STATE_PURPOSE);
}

// Troca o código pelos tokens. Se a pessoa desmarcou o Drive na tela do
// Google, a permissão não vem: recusa (DRIVE_SCOPE_MISSING). Outra conta
// Google: a pasta antiga fica lá e tudo é escrito de novo na nova.
async function exchangeCode({ code, userId, team }) {
  const config = requireDrive(team);
  const existing = await DriveLink.findOne({ team });
  if (ownedByOther(existing, userId)) throw codedError('DRIVE_OWNED', 'Só quem conectou o Drive pode trocar a conexão', 403);
  const { status, body } = await googleAuth.tokenRequest({ code, grant_type: 'authorization_code', redirect_uri: config.redirectUri });
  if (status !== 200 || !body?.access_token) {
    throw codedError('GOOGLE_EXCHANGE_FAILED', `O Google recusou a conexão (${body?.error || status})`, 502);
  }
  if (!String(body.scope || '').split(' ').includes(DRIVE_SCOPE)) {
    throw codedError('DRIVE_SCOPE_MISSING', 'A permissão do Drive não foi dada', 400);
  }
  const claims = googleAuth.readIdToken(body.id_token);
  const otherAccount = Boolean(existing?.googleSub && claims.sub && existing.googleSub !== claims.sub);
  const update = {
    user: userId,
    status: 'connected',
    email: claims.email || existing?.email || '',
    googleSub: claims.sub || existing?.googleSub || '',
    accessToken: encrypt(body.access_token),
    accessExpiresAt: new Date(Date.now() + (body.expires_in || 3600) * 1000),
    connectedAt: new Date(),
    lastError: '',
    lastErrorAt: null,
    failures: 0,
  };
  if (body.refresh_token) update.refreshToken = encrypt(body.refresh_token);
  if (otherAccount) {
    Object.assign(update, { folderId: '', conversationsFolderId: '', files: new Map(), sentUntil: null, readmeWrittenAt: null, contextWrittenAt: null });
  }
  return DriveLink.findOneAndUpdate({ team }, { $set: update }, { upsert: true, returnDocument: 'after' });
}

async function markNeedsReconnect(link, reason) {
  return DriveLink.findOneAndUpdate(
    { _id: link._id },
    { $set: { status: 'needs-reconnect', lastError: reason, lastErrorAt: new Date(), accessToken: '' } },
    { returnDocument: 'after' }
  );
}

// O acesso do Drive do espaço, renovado se precisar. Autorização recusada
// (vencida ou retirada) vira GOOGLE_RECONNECT e o cartão mostra "reconectar".
async function accessTokenFor(team, { force = false } = {}) {
  const link = await DriveLink.findOne({ team });
  if (!link || link.status !== 'connected' || !link.refreshToken) {
    throw codedError('GOOGLE_RECONNECT', 'Google Drive não conectado', 409);
  }
  if (!force && link.accessToken && link.accessExpiresAt && link.accessExpiresAt.getTime() - EARLY_MS > Date.now()) {
    return decrypt(link.accessToken);
  }
  const { status, body } = await googleAuth.tokenRequest({ grant_type: 'refresh_token', refresh_token: decrypt(link.refreshToken) });
  if (status === 400 || status === 401) {
    await markNeedsReconnect(link, `Autorização recusada pelo Google (${body?.error || status})`);
    throw codedError('GOOGLE_RECONNECT', 'Precisa reconectar o Google Drive', 409);
  }
  if (status !== 200 || !body?.access_token) {
    throw codedError('GOOGLE_UNAVAILABLE', `Google indisponível ao renovar (${status})`, 502);
  }
  await DriveLink.updateOne(
    { _id: link._id },
    { $set: { accessToken: encrypt(body.access_token), accessExpiresAt: new Date(Date.now() + (body.expires_in || 3600) * 1000) } }
  );
  return body.access_token;
}

// Desconectar: só quem conectou. O envio para na hora.
async function disconnect({ team, userId }) {
  const link = await DriveLink.findOne({ team });
  if (!link) return null;
  if (ownedByOther(link, userId)) throw codedError('DRIVE_OWNED', 'Só quem conectou o Drive pode desconectar', 403);
  return DriveLink.findOneAndUpdate(
    { _id: link._id },
    { $set: { status: 'disconnected', accessToken: '', refreshToken: '', accessExpiresAt: null, lastError: '' } },
    { returnDocument: 'after' }
  );
}

module.exports = { consentUrl, readState, exchangeCode, accessTokenFor, markNeedsReconnect, disconnect, ownedByOther, STATE_PURPOSE };
