// Falar com o Google Drive (contexto-no-drive): achar ou criar a pasta "AppCasal
// — robô" e a subpasta `conversas` no Drive do dono, e criar ou reescrever um
// arquivo `.md`. Com a permissão `drive.file`, o app só enxerga o que ele mesmo
// criou. HTTP direto pelo transporte do Google (services/google/transport.js),
// sem biblioteca; nos testes, o Google de mentira (tests/helpers/fakeGoogle.js).
const DriveLink = require('../../models/DriveLink');
const transport = require('../google/transport');
const auth = require('./auth');
const { driveConfig, CONVERSATIONS_FOLDER } = require('./config');

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const MARKDOWN = 'text/markdown; charset=UTF-8';
const RETRY_REASONS = ['rateLimitExceeded', 'userRateLimitExceeded'];

function driveError(status, body) {
  const reason = body?.error?.errors?.[0]?.reason || '';
  const message = body?.error?.message || body?.error || `HTTP ${status}`;
  const err = new Error(`Drive respondeu ${status}: ${message}`);
  err.status = status;
  err.reason = reason;
  err.retryable = status >= 500 || status === 429 || (status === 403 && RETRY_REASONS.includes(reason));
  // Sem a permissão do Drive (desmarcada ou retirada): só reconectando.
  err.reconnect = status === 403 && reason === 'insufficientPermissions';
  return err;
}

// Um pedido com o acesso do espaço. 401 no meio do caminho: renova e repete uma vez.
async function call(team, { method = 'GET', url, json, raw }) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const token = await auth.accessTokenFor(team, { force: attempt > 0 });
    const headers = { Authorization: `Bearer ${token}` };
    if (raw !== undefined) headers['Content-Type'] = MARKDOWN;
    let res;
    try {
      res = await transport.send({ method, url, headers, json, raw });
    } catch (err) {
      const netErr = new Error(`Sem resposta do Drive: ${err.message}`);
      netErr.retryable = true;
      netErr.status = 0;
      throw netErr;
    }
    if (res.status === 401 && attempt === 0) continue;
    if (res.status === 404) return null;
    if (res.status >= 400) throw driveError(res.status, res.body);
    return res.body || {};
  }
  throw driveError(401, { error: { message: 'acesso recusado' } });
}

function quote(text) {
  return `'${String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

async function findByName(team, { name, parentId, folder = false }) {
  const q = [`name = ${quote(name)}`, `${quote(parentId)} in parents`, 'trashed = false'];
  if (folder) q.push(`mimeType = '${FOLDER_MIME}'`);
  const params = new URLSearchParams({ q: q.join(' and '), fields: 'files(id,name)', spaces: 'drive', pageSize: '10' });
  const body = await call(team, { url: `${API}?${params.toString()}` });
  return body?.files?.[0]?.id || null;
}

async function isAlive(team, id) {
  if (!id) return false;
  const body = await call(team, { url: `${API}/${encodeURIComponent(id)}?fields=id,trashed` });
  return Boolean(body && !body.trashed);
}

async function createFolder(team, { name, parentId }) {
  const body = await call(team, { method: 'POST', url: `${API}?fields=id`, json: { name, mimeType: FOLDER_MIME, parents: [parentId] } });
  return body.id;
}

async function folder(team, { id, name, parentId }) {
  if (await isAlive(team, id)) return { id, changed: false };
  const found = (await findByName(team, { name, parentId, folder: true })) || (await createFolder(team, { name, parentId }));
  return { id: found, changed: true };
}

// A pasta e a subpasta `conversas`, achadas ou criadas, com os ids guardados.
// Pasta recriada: os ids de arquivo guardados não valem mais.
async function ensureFolders(team) {
  const config = driveConfig();
  const link = await DriveLink.findOne({ team });
  const main = await folder(team, { id: link?.folderId, name: config.folderName, parentId: 'root' });
  const conversations = await folder(team, {
    id: main.changed ? '' : link?.conversationsFolderId,
    name: CONVERSATIONS_FOLDER,
    parentId: main.id,
  });
  if (main.changed || conversations.changed) {
    const set = { folderId: main.id, conversationsFolderId: conversations.id };
    if (main.changed) set.files = new Map();
    await DriveLink.updateOne({ team }, { $set: set });
  }
  return { folderId: main.id, conversationsFolderId: conversations.id };
}

// O mongoose não aceita ponto na chave de um Map.
function fileKey(path) {
  return path.replace(/\./g, '_');
}

async function upload(team, id, content) {
  return call(team, { method: 'PATCH', url: `${UPLOAD}/${encodeURIComponent(id)}?uploadType=media&fields=id,trashed`, raw: content });
}

// Cria ou reescreve `path` (ex.: 'conversas/2026-12-18.md') dentro de
// `parentId`. Devolve o id do arquivo.
async function writeFile(team, { parentId, path, content }) {
  const name = path.split('/').pop();
  const key = fileKey(path);
  const link = await DriveLink.findOne({ team });
  let id = link?.files?.get(key) || null;
  if (id) {
    const res = await upload(team, id, content);
    if (res && !res.trashed) return id;
    id = null;
  }
  id = await findByName(team, { name, parentId });
  if (!id) {
    const created = await call(team, { method: 'POST', url: `${API}?fields=id`, json: { name, parents: [parentId], mimeType: 'text/markdown' } });
    id = created.id;
  }
  const res = await upload(team, id, content);
  if (!res) throw driveError(404, { error: { message: `arquivo ${name} sumiu ao escrever` } });
  await DriveLink.updateOne({ team }, { $set: { [`files.${key}`]: id } });
  return id;
}

module.exports = { ensureFolders, writeFile, driveError, FOLDER_MIME };
