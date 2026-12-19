// O único caminho até a Evolution (whatsapp-na-vps). Toda chamada passa por
// `request`, e os testes trocam o transporte por uma Evolution de mentira
// (tests/helpers/fakeEvolution.js). Sem biblioteca: fetch, como a IA
// (services/aiService.js). Rotas e campos conferidos no código da 2.3.8
// (docs/tasks/whatsapp-na-vps/pesquisa.md).
//
// Pedido ao transporte: { method, url, path, query?, headers, json? }
// Resposta: { status, body }
const { whatsappConfig, WEBHOOK_SECRET_HEADER } = require('./config');

const TIMEOUT_MS = 15000;

// Só o necessário: mensagem nova, alterada e apagada, estado da ligação, QR.
const WEBHOOK_EVENTS = ['MESSAGES_UPSERT', 'MESSAGES_UPDATE', 'MESSAGES_EDITED', 'MESSAGES_DELETE', 'CONNECTION_UPDATE', 'QRCODE_UPDATED'];

// O celular do dono continua tocando: o aparelho não se declara "online", não
// marca nada como lido e não baixa o histórico. Grupos não são ignorados.
const INSTANCE_SETTINGS = {
  rejectCall: false,
  groupsIgnore: false,
  alwaysOnline: false,
  readMessages: false,
  readStatus: false,
  syncFullHistory: false,
};

const STATES = { open: 'connected', connecting: 'connecting', close: 'disconnected', refused: 'disconnected' };

async function fetchTransport({ method, url, headers, json }) {
  const init = { method, headers: { ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) };
  if (json !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(json);
  }
  const response = await fetch(url, init);
  const text = await response.text().catch(() => '');
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  return { status: response.status, body };
}

let current = fetchTransport;

function useTransport(fn) {
  current = fn;
}

function resetTransport() {
  current = fetchTransport;
}

function fail(code, message, status = 503) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

function requireConfig() {
  const config = whatsappConfig();
  if (!config) throw fail('WHATSAPP_DISABLED', 'WhatsApp do robô ainda não configurado');
  return config;
}

// Uma chamada. Devolve { status, body } para 2xx e para os estados listados em
// `accept`; qualquer outro vira erro com código, sem a resposta crua.
async function request(method, path, { query, json, accept = [] } = {}) {
  const config = requireConfig();
  const qs = query ? `?${new URLSearchParams(query).toString()}` : '';
  let res;
  try {
    res = await current({ method, url: `${config.url}${path}${qs}`, path, query, headers: { apikey: config.apiKey }, json });
  } catch {
    throw fail('EVOLUTION_UNREACHABLE', 'A Evolution não respondeu');
  }
  if ((res.status >= 200 && res.status < 300) || accept.includes(res.status)) return res;
  throw fail('EVOLUTION_ERROR', `A Evolution recusou (${res.status})`, res.status);
}

const inst = () => encodeURIComponent(requireConfig().instance);

// Cria a ligação se não existir e (re)aplica as opções e o endereço dos
// avisos, com o segredo no cabeçalho. Seguro de repetir.
async function ensureInstance() {
  const config = requireConfig();
  const { body } = await request('GET', '/instance/fetchInstances', { query: { instanceName: config.instance }, accept: [404] });
  const exists = Array.isArray(body) && body.length > 0;
  if (!exists) {
    await request('POST', '/instance/create', {
      json: { instanceName: config.instance, integration: 'WHATSAPP-BAILEYS', qrcode: false, ...INSTANCE_SETTINGS },
      accept: [403],
    });
  }
  await request('POST', `/settings/set/${inst()}`, { json: { ...INSTANCE_SETTINGS } });
  await request('POST', `/webhook/set/${inst()}`, {
    json: {
      webhook: {
        enabled: true,
        url: config.webhookUrl,
        headers: { [WEBHOOK_SECRET_HEADER]: config.webhookSecret },
        byEvents: false,
        base64: false,
        events: WEBHOOK_EVENTS,
      },
    },
  });
}

// 'connected' | 'connecting' | 'disconnected' (ligação inexistente também).
async function connectionState() {
  const { status, body } = await request('GET', `/instance/connectionState/${inst()}`, { accept: [404] });
  if (status === 404) return 'disconnected';
  return STATES[body?.instance?.state] || 'disconnected';
}

// Pede o QR code (e, com o número, o código de 8 letras). Já conectado,
// devolve só o estado.
async function connect({ number } = {}) {
  const digits = number ? String(number).replace(/\D/g, '') : '';
  const { body } = await request('GET', `/instance/connect/${inst()}`, { query: digits ? { number: digits } : undefined });
  const state = body?.instance?.state;
  if (state) return { state: STATES[state] || 'disconnected', qr: null, pairingCode: null };
  return { state: 'connecting', qr: body?.base64 || null, pairingCode: body?.pairingCode || null };
}

// Reinicia a ligação. Fechada, a Evolution recusa o reinício: conecta de novo.
async function restart() {
  const { status } = await request('POST', `/instance/restart/${inst()}`, { accept: [400] });
  if (status !== 400) return 'restarted';
  await request('GET', `/instance/connect/${inst()}`);
  return 'reconnecting';
}

async function logout() {
  await request('DELETE', `/instance/logout/${inst()}`, { accept: [400] });
}

// Os grupos do número, sem os participantes (consulta leve).
async function fetchGroups() {
  const { body } = await request('GET', `/group/fetchAllGroups/${inst()}`, { query: { getParticipants: 'false' } });
  return (Array.isArray(body) ? body : [])
    .filter((g) => typeof g?.id === 'string' && g.id.endsWith('@g.us'))
    .map((g) => ({ jid: g.id, name: String(g.subject || ''), size: Number(g.size) || 0 }));
}

function phoneOf(jids) {
  const pn = jids.find((j) => j.endsWith('@s.whatsapp.net'));
  return pn ? pn.split('@')[0].split(':')[0].replace(/\D/g, '') : '';
}

// Os participantes de um grupo, com todas as formas do identificador.
async function participants(groupJid) {
  const { body } = await request('GET', `/group/participants/${inst()}`, { query: { groupJid } });
  const list = Array.isArray(body?.participants) ? body.participants : [];
  return list.map((p) => {
    const jids = [...new Set([p.id, p.jid, p.lid, p.phoneNumber].filter((j) => typeof j === 'string' && j.includes('@')))];
    return { jids, name: String(p.name || p.notify || ''), phone: phoneOf(jids) };
  });
}

// Use sendToGroup: este envia para qualquer destino.
// `quoted`: { key: { id, remoteJid, fromMe, participant }, message } para
// responder citando (sem banco na Evolution, a mensagem vai junto).
async function sendText(number, text, { quoted } = {}) {
  const json = quoted ? { number, text, quoted } : { number, text };
  const { body } = await request('POST', `/message/sendText/${inst()}`, { json });
  return { id: body?.key?.id || null };
}

// Enquete (resumo-no-grupo). `selectableCount` 0: a pessoa marca quantas
// quiser. A Evolution aceita de 2 a 10 opções, sem repetir.
async function sendPoll(number, { name, values, selectableCount = 0 }) {
  const { body } = await request('POST', `/message/sendPoll/${inst()}`, { json: { number, name, selectableCount, values } });
  return { id: body?.key?.id || null };
}

async function sendReaction(key, reaction) {
  await request('POST', `/message/sendReaction/${inst()}`, {
    json: {
      key: { remoteJid: key.remoteJid, id: key.id, fromMe: Boolean(key.fromMe), ...(key.participant ? { participant: key.participant } : {}) },
      reaction,
    },
  });
}

// Baixa a mídia de uma mensagem (áudio do grupo, robo-no-grupo). A mensagem
// inteira vai no corpo: a Evolution não guarda mensagens, então não acharia
// pelo identificador. Devolve { base64, mimetype }.
async function getMediaBase64(message) {
  const { body } = await request('POST', `/chat/getBase64FromMediaMessage/${inst()}`, { json: { message, convertToMp4: false } });
  return { base64: typeof body?.base64 === 'string' ? body.base64 : '', mimetype: String(body?.mimetype || '') };
}

module.exports = {
  getMediaBase64,
  ensureInstance,
  connectionState,
  connect,
  restart,
  logout,
  fetchGroups,
  participants,
  sendText,
  sendReaction,
  sendPoll,
  useTransport,
  resetTransport,
  WEBHOOK_EVENTS,
  INSTANCE_SETTINGS,
};
