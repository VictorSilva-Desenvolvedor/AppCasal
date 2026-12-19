// A ligação entre os avisos do grupo e o motor do robô (robo-no-grupo).
//
// A porta (inbox.js) entrega cada aviso do grupo cadastrado; aqui ele entra
// numa fila em memória, uma por espaço, e é tratado na ordem em que chegou (a
// segunda mensagem pode ser o "sim" da primeira). A porta responde à
// Evolution na hora. Se o servidor reiniciar no meio, a mensagem em
// andamento se perde: a falta do ✅ mostra isso a quem escreveu.
//
// Para cada aviso, nesta ordem:
// 1. o grupo está ativo? (sem sinal ou "só app": não lê nem escreve);
// 2. não é fala do próprio robô (três travas: identificador guardado, marca
//    invisível, prefixo 🤖);
// 3. quem escreveu: "enviada por mim" é do dono do número; o resto, pelo
//    cadastro de quem é quem; desconhecido é ignorado;
// 4. mensagem de antes do cadastro do grupo ou com mais de 6 horas: fora;
// 5. o motor (`receive`) e a resposta no grupo.
// Nunca registra o texto de uma mensagem.
const WhatsappLink = require('../../models/WhatsappLink');
const BotMessage = require('../../models/BotMessage');
const BotAction = require('../../models/BotAction');
const Habit = require('../../models/Habit');
const { readGroupMessage } = require('./filter');
const { statusOf } = require('./status');
const { sendToGroup, reactInGroup, MARK, PREFIX } = require('./sendToGroup');
const { shortLine } = require('./groupLine');

const MAX_AGE_MS = 6 * 60 * 60 * 1000;
const ROBOT_EMOJI = PREFIX.trim();

let queues = new Map(); // team -> Promise (a cauda da fila)

function reset() {
  queues = new Map();
}

function idle(team) {
  return queues.get(team) || Promise.resolve();
}

function log(reason) {
  // Só o motivo: nunca o texto nem o autor.
  console.warn(`[whatsapp] mensagem do grupo ignorada (${reason})`);
}

function isOwnText(text) {
  const t = String(text || '');
  return t.startsWith(MARK) || t.replace(/^[\s\u2060-\u2064]+/, '').startsWith(ROBOT_EMOJI);
}

function isOwn(msg, link) {
  const sent = new Set(link.sentIds || []);
  if (msg.id && sent.has(msg.id)) return true;
  if (msg.targetId && sent.has(msg.targetId)) return true;
  return isOwnText(msg.text);
}

function authorOf(msg, link) {
  const members = link.members || [];
  if (msg.fromMe) {
    if (link.owner) return String(link.owner);
    const owner = members.find((m) => m.role === 'owner');
    return owner ? String(owner.user) : null;
  }
  const forms = new Set(msg.authorJids || []);
  const found = members.find((m) => (m.jids || []).some((j) => forms.has(j)));
  return found ? String(found.user) : null;
}

function tooOld(msg, link, at) {
  if (!msg.sentAt) return false;
  if (link.groupSince && msg.sentAt < link.groupSince) return true;
  return at.getTime() - msg.sentAt.getTime() > MAX_AGE_MS;
}

// Falha ao reagir ou escrever não derruba o resto (a ação já foi feita).
async function safely(what, fn) {
  try {
    return await fn();
  } catch (err) {
    console.error(`[whatsapp] falha ao ${what} no grupo (${err.code || err.name || 'erro'})`);
    return null;
  }
}

// O que cada ação fez, para a linha curta: nome, dia e hora.
async function describe(actionIds) {
  const actions = await BotAction.find({ _id: { $in: actionIds } }).sort({ createdAt: 1, _id: 1 });
  const habitIds = actions.filter((a) => a.itemType === 'HabitCheckin' && a.after?.habit).map((a) => a.after.habit);
  const habits = new Map((await Habit.find({ _id: { $in: habitIds } }).select('name')).map((h) => [String(h._id), h.name]));
  return actions.map((a) => {
    const after = a.after || {};
    const title = after.title || after.name || after.description || habits.get(String(after.habit)) || null;
    // O dia do compromisso é guardado à meia-noite UTC.
    const date = a.itemType === 'Event' && after.date ? new Date(after.date).toISOString().slice(0, 10) : null;
    return { title, date, time: a.itemType === 'Event' || a.itemType === 'Routine' ? after.time || null : null };
  });
}

// A resposta no grupo: ✅ e linha curta quando fez; a pergunta citando a
// mensagem quando falta um dado; ❌ no erro; silêncio no resto.
async function respond({ team, msg, result, botMessage }) {
  const sent = [];
  if (result.outcome === 'error') {
    await safely('reagir', () => reactInGroup({ team, key: msg.key, emoji: '❌' }));
    return;
  }
  const ids = (result.actions || []).map((a) => a.id);
  if (ids.length) {
    await safely('reagir', () => reactInGroup({ team, key: msg.key, emoji: '✅' }));
    const line = shortLine(await describe(ids));
    const out = line ? await safely('escrever', () => sendToGroup({ team, text: line })) : null;
    if (out?.id) sent.push(out.id);
  }
  if (result.question) {
    const out = await safely('perguntar', () => sendToGroup({ team, text: result.question.text, quote: { key: msg.key, text: msg.text } }));
    if (out?.id) sent.push(out.id);
  } else if (result.outcome === 'refused' && result.reply) {
    const out = await safely('responder', () => sendToGroup({ team, text: result.reply, quote: { key: msg.key, text: msg.text } }));
    if (out?.id) sent.push(out.id);
  }
  if (sent.length && botMessage) {
    await BotMessage.updateOne({ _id: botMessage }, { $addToSet: { groupReplyIds: { $each: sent } } });
  }
}

// A pergunta do robô citada na resposta: a mensagem a que ela pertence.
async function repliedMessage(team, replyToId) {
  if (!replyToId) return null;
  return BotMessage.findOne({ team, source: 'whatsapp', groupReplyIds: replyToId });
}

const UNDO_WORDS = /^(desfaz|desfazer|desfaca|desfaze)( isso| ai| por favor| pfv)?$/;

function isUndo(text) {
  return UNDO_WORDS.test(require('../bot/pending').normalizeText(text));
}

// "Desfaz" citando a linha do robô desfaz aquela mensagem; solto, a última
// mensagem de quem escreveu que ainda tem algo feito. Pelo código, sem IA.
async function handleUndo({ team, msg, authorId, at }) {
  const quoted = await repliedMessage(team, msg.replyToId);
  let target = quoted;
  if (!target && !msg.replyToId) {
    const recent = await BotMessage.find({ team, source: 'whatsapp', author: authorId, undoneAt: null, outcome: { $in: ['done', 'asked'] } })
      .sort({ _id: -1 })
      .limit(10)
      .select('_id');
    for (const m of recent) {
      if (await BotAction.exists({ team, message: m._id, undoneAt: null })) {
        target = m;
        break;
      }
    }
  }
  // Grava a mensagem "desfaz" (a mesma entregue de novo não desfaz outra).
  let record;
  try {
    record = await BotMessage.create({ team, source: 'whatsapp', clientId: msg.id, author: authorId, text: msg.text, outcome: 'done' });
  } catch (err) {
    if (err.code === 11000) return;
    throw err;
  }
  if (!target) {
    await BotMessage.updateOne({ _id: record._id }, { outcome: 'not_understood', reason: 'nada para desfazer' });
    return;
  }
  const described = await describe((await BotAction.find({ team, message: target._id, undoneAt: null }).select('_id')).map((a) => a._id));
  const { undo } = require('../bot/undo');
  const out = await undo({ team, userId: authorId, messageId: target._id, now: at });
  let line;
  if (out.status === 'undone') line = `Desfeito: ${shortLine(described)}`;
  else if (out.status === 'needsConfirmation') line = 'Faz mais de 3 dias: desfaça pelo app.';
  else line = out.refusals[0] || 'Não deu para desfazer.';
  await BotMessage.updateOne({ _id: record._id }, { reply: line, outcome: out.status === 'undone' ? 'done' : 'refused' });
  if (out.status === 'undone') await safely('reagir', () => reactInGroup({ team, key: msg.key, emoji: '✅' }));
  const sent = await safely('escrever', () =>
    sendToGroup({ team, text: line, quote: out.status === 'undone' ? null : { key: msg.key, text: msg.text } })
  );
  if (sent?.id) await BotMessage.updateOne({ _id: record._id }, { $addToSet: { groupReplyIds: sent.id } });
}

async function handleText({ team, link, msg, authorId, at }) {
  const existing = await BotMessage.findOne({ team, source: 'whatsapp', clientId: msg.id }).select('outcome');
  if (existing && existing.outcome !== 'error') return; // repetida
  if (isUndo(msg.text)) return handleUndo({ team, msg, authorId, at });
  const { receive } = require('../bot/receive');

  const quoted = await repliedMessage(team, msg.replyToId);
  const replyTo = quoted && quoted.pending ? String(quoted._id) : null;

  const result = await receive({
    source: 'whatsapp',
    team,
    authorId,
    text: msg.text,
    clientId: msg.id,
    replyTo,
    sentAt: msg.sentAt,
    now: at,
  });
  await respond({ team, msg, result, botMessage: result.messageId });
}

async function process(team, event, data, at) {
  if (event === 'send.message') return; // o que o próprio número mandou pela Evolution
  const msg = readGroupMessage(event, data);
  if (msg.kind === 'drop' || msg.kind === 'vote') return;

  const link = await WhatsappLink.findOne({ team }).lean();
  if (!link || !link.groupJid || statusOf(link) !== 'connected') return;
  if (isOwn(msg, link)) return;
  const authorId = authorOf(msg, link);
  if (!authorId) return log('autor desconhecido');
  if (tooOld(msg, link, at)) return log('antiga');

  if (msg.kind === 'text') await handleText({ team, link, msg, authorId, at });
}

// Põe o aviso na fila do espaço e volta na hora.
function enqueueEvent({ team, event, data, at = new Date() }) {
  const run = idle(team)
    .then(() => process(team, event, data, at))
    .catch((err) => console.error(`[whatsapp] falha ao tratar mensagem do grupo (${err.code || err.name || 'erro'})`));
  queues.set(team, run);
  run.then(() => {
    if (queues.get(team) === run) queues.delete(team);
  });
  return run;
}

function start() {
  require('./inbox').onGroupMessage((m) => {
    enqueueEvent(m);
  });
}

module.exports = { start, reset, idle, enqueueEvent, isOwnText, MAX_AGE_MS };
