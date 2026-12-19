// A porta dos avisos da Evolution (whatsapp-na-vps): POST /api/bot/whatsapp.
//
// O número é pessoal: chega aviso de toda conversa. Por isso, nesta ordem:
// 1. o segredo do cabeçalho (sem ele, 401);
// 2. o filtro (filter.js), sem tocar no banco: o que não é do grupo
//    cadastrado é descartado aqui, antes de gravar ou registrar qualquer coisa;
// 3. o sinal: a hora do último aviso, gravada no máximo a cada 5 minutos;
// 4. o estado da ligação;
// 5. a mensagem do grupo vai para quem tratar (robo-no-grupo registra em
//    `onGroupMessage`).
// Nunca registra o corpo. Responde 200 a tudo o que aceitou, para a
// Evolution não reenviar.
const crypto = require('crypto');
const WhatsappLink = require('../../models/WhatsappLink');
const { whatsappConfig, WEBHOOK_SECRET_HEADER } = require('./config');
const { classify } = require('./filter');
const state = require('./state');

const SIGNAL_EVERY_MS = 5 * 60 * 1000;
const LINK_CACHE_MS = 60 * 1000;

let lastSignalWrite = new Map(); // team -> ms
let linkCache = new Map(); // team -> { groupJid, at }
let groupHandler = null;

function resetMemo(team = null) {
  if (team) {
    lastSignalWrite.delete(team);
    linkCache.delete(team);
    return;
  }
  lastSignalWrite = new Map();
  linkCache = new Map();
}

function onGroupMessage(fn) {
  groupHandler = fn;
}

function offGroupMessage() {
  groupHandler = null;
}

function sameSecret(given, expected) {
  if (typeof given !== 'string' || !given) return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// O grupo cadastrado, lido do banco no máximo uma vez por minuto.
async function groupJidFor(team, nowMs) {
  const cached = linkCache.get(team);
  if (cached && nowMs - cached.at < LINK_CACHE_MS) return cached.groupJid;
  const link = await WhatsappLink.findOne({ team }, 'groupJid').lean();
  const groupJid = link?.groupJid || '';
  linkCache.set(team, { groupJid, at: nowMs });
  return groupJid;
}

async function touchSignal(team, now) {
  const last = lastSignalWrite.get(team) || 0;
  if (now.getTime() - last < SIGNAL_EVERY_MS) return;
  lastSignalWrite.set(team, now.getTime());
  await state.recordSignal(team, now);
}

// Na mensagem do grupo, o autor pode vir pelo número ou pelo identificador
// anônimo (e, às vezes, pelos dois). Se uma forma bate com alguém do cadastro
// e a outra falta, ela fica anotada.
async function learnAuthor(team, data) {
  const key = data?.key || {};
  const forms = [key.participant, key.participantAlt].filter((j) => typeof j === 'string' && j.includes('@'));
  if (forms.length < 2) return;
  await WhatsappLink.updateOne(
    { team, members: { $elemMatch: { jids: { $in: forms }, $nor: [{ jids: { $all: forms } }] } } },
    { $addToSet: { 'members.$.jids': { $each: forms } } }
  );
}

async function receive(req, res) {
  const config = whatsappConfig();
  if (!config) return res.status(404).json({ message: 'Não encontrado' });
  if (!sameSecret(req.get(WEBHOOK_SECRET_HEADER), config.webhookSecret)) {
    return res.status(401).json({ message: 'Não autorizado' });
  }
  const { team } = config;
  const now = new Date();
  try {
    const groupJid = await groupJidFor(team, now.getTime());
    const out = classify(req.body, { instance: config.instance, groupJid });
    if (out.action === 'signal') {
      await touchSignal(team, now);
    } else if (out.action === 'group') {
      await touchSignal(team, now);
      await learnAuthor(team, out.data);
      if (groupHandler) await groupHandler({ team, event: out.event, data: out.data, at: now });
    } else if (out.action === 'connection') {
      await state.applyConnection(team, out, now);
      if (out.state === 'connected') lastSignalWrite.set(team, now.getTime());
    }
  } catch (err) {
    // Só o tipo do erro: a mensagem pode carregar dado da conversa.
    console.error(`[whatsapp] falha ao tratar um aviso (${err?.name || 'erro'})`);
  }
  return res.json({ ok: true });
}

module.exports = { receive, resetMemo, onGroupMessage, offGroupMessage, SIGNAL_EVERY_MS };
