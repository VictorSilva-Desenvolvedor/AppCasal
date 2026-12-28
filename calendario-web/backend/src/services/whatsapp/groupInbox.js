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
const BotPending = require('../../models/BotPending');
const crypto = require('crypto');
const { readGroupMessage } = require('./filter');
const { statusOf } = require('./status');
const { sendToGroup, reactInGroup, MARK, PREFIX } = require('./sendToGroup');
const { shortLine } = require('./groupLine');

const MAX_AGE_MS = 6 * 60 * 60 * 1000;
// Teto de perguntas do robô no grupo por hora (o grupo é conversa dos dois).
const QUESTIONS_PER_HOUR = 4;
const HOUR = 60 * 60 * 1000;

async function questionsAllowed(team, at) {
  const asked = await BotMessage.countDocuments({ team, source: 'whatsapp', outcome: 'asked', createdAt: { $gte: new Date(at.getTime() - HOUR) } });
  return asked < QUESTIONS_PER_HOUR;
}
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
// mensagem quando falta um dado; a resposta da consulta citando a pergunta;
// ❌ no erro; silêncio no resto.
// `heard`: o texto transcrito de um áudio. Toda ação nascida de áudio diz o
// que foi entendido, para a pessoa conferir nomes e números.
async function respond({ team, msg, result, botMessage, heard = null }) {
  const sent = [];
  if (result.outcome === 'error') {
    await safely('reagir', () => reactInGroup({ team, key: msg.key, emoji: '❌' }));
    return;
  }
  const ids = (result.actions || []).map((a) => a.id);
  if (ids.length) {
    await safely('reagir', () => reactInGroup({ team, key: msg.key, emoji: '✅' }));
    // Gravado só com "confira" (dúvida em conversa solta): só a reação; o
    // aviso vai em silêncio para quem escreveu.
    const reviewOnly = result.actions.every((a) => a.needsReview);
    let line = reviewOnly && !heard ? null : shortLine(await describe(ids));
    if (heard) line = `Ouvi: "${heard.length > 120 ? `${heard.slice(0, 117)}...` : heard}". ${line}`;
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
  // Consulta (consultas-do-robo): a resposta numa mensagem só, citando a
  // pergunta. O que aparece já vem filtrado para o grupo pelo motor. Lista
  // de tarefas ou hábitos com item aberto vira enquete marcável (23/12/2026);
  // se a enquete não sair, vai o texto.
  if (result.answers && result.answers.length) {
    const lists = new Map((result.checklists || []).map((c) => [c.answerIndex, c]));
    const texts = [];
    for (const [index, answer] of result.answers.entries()) {
      const checklist = lists.get(index);
      if (checklist) {
        const { sendQueryPoll } = require('./groupPosts/queryPoll');
        const out = await safely('mandar enquete', () => sendQueryPoll({ team, botMessageId: botMessage, checklist, index }));
        if (out) {
          if (out.id) sent.push(out.id);
          continue;
        }
      }
      texts.push(answer);
    }
    const out = texts.length ? await safely('responder consulta', () => sendToGroup({ team, text: texts.join('\n\n'), quote: { key: msg.key, text: msg.text } })) : null;
    if (out?.id) sent.push(out.id);
  }
  if (sent.length && botMessage) {
    await BotMessage.updateOne({ _id: botMessage }, { $addToSet: { groupReplyIds: { $each: sent } } });
  }
}

// Valores de dinheiro escondidos no grupo: basta um dos dois ter ligado a
// opção (mesma regra do resumo da manhã).
async function hidesGroupValues(link) {
  const { hidesValues } = require('../notify/sources/bills');
  const users = (link.members || []).map((m) => m.user);
  return (await Promise.all(users.map((u) => hidesValues(u)))).some(Boolean);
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

// Áudio: baixado e transcrito; o texto segue o caminho de uma mensagem comum.
// Vazio, longo demais ou com falha: nada é criado e nada reage.
async function handleAudio({ team, link, msg, authorId, at }) {
  if (await BotMessage.exists({ team, source: 'whatsapp', clientId: msg.id, outcome: { $ne: 'error' } })) return;
  const { transcribeGroupAudio, withinLimits } = require('./audio');
  if (!withinLimits(msg.audio)) return log('áudio fora do limite');
  const text = await transcribeGroupAudio({ team, msg, now: at });
  if (!text) return;
  const { MAX_TEXT } = require('../bot/receive');
  if (text.length > MAX_TEXT) return log('áudio longo demais');
  await handleText({ team, link, msg: { ...msg, kind: 'text', text }, authorId, at, fromAudio: true });
}

async function handleText({ team, link, msg, authorId, at, fromAudio = false }) {
  const existing = await BotMessage.findOne({ team, source: 'whatsapp', clientId: msg.id }).select('outcome');
  if (existing && existing.outcome !== 'error') return; // repetida
  if (isUndo(msg.text)) return handleUndo({ team, msg, authorId, at });
  const { receive } = require('../bot/receive');

  // A mensagem marcada (robo-autonomo): a linha do robô leva à mensagem a que
  // ela respondeu; a mensagem de uma pessoa, a ela mesma. A pergunta em aberto
  // continua sendo respondida pelo caminho de sempre.
  const quotedBot = await repliedMessage(team, msg.replyToId);
  const quotedPerson = !quotedBot && msg.replyToId ? await BotMessage.findOne({ team, source: 'whatsapp', clientId: msg.replyToId }).select('_id') : null;
  const quoted = quotedBot || quotedPerson;
  const replyTo = quoted ? String(quoted._id) : null;

  const result = await receive({
    source: 'whatsapp',
    team,
    authorId,
    text: msg.text,
    clientId: msg.id,
    replyTo,
    sentAt: msg.sentAt,
    group: {
      questionsAllowed: await questionsAllowed(team, at),
      quotedPart: quotedBot ? 'bot' : quotedPerson ? 'person' : null,
      robotName: link.robotName || '',
      hideValues: await hidesGroupValues(link),
    },
    now: at,
  });
  if (fromAudio) await BotMessage.updateOne({ _id: result.messageId }, { fromAudio: true });
  await respond({ team, msg, result, botMessage: result.messageId, heard: fromAudio ? msg.text : null });
}

// Marca "confira" no que a mensagem fez e avisa quem pediu (G.confira).
async function markForReview(team, messageId, at) {
  const open = await BotAction.find({ team, message: messageId, undoneAt: null, needsReview: false });
  const notify = require('../notify/sources/bot');
  for (const a of open) {
    a.needsReview = true;
    await a.save();
    await notify.reviewNeeded(a, { now: at }).catch((err) => console.error('[whatsapp] falha ao agendar o "confira":', err.message));
  }
}

// Mensagem editada: se nada foi mexido depois, desfaz e refaz com o texto
// novo; se alguém já mexeu, ou se o texto novo não veio, "confira".
async function handleEdit({ team, link, msg, at }) {
  const orig = await BotMessage.findOne({ team, source: 'whatsapp', clientId: msg.targetId });
  if (!orig || !orig.author || orig.deletedInGroupAt) return;
  const authorId = String(orig.author);

  if (!msg.text) {
    if (orig.editedAt) return;
    orig.editedAt = at;
    await orig.save();
    await markForReview(team, orig._id, at);
    return;
  }
  if (msg.text === orig.text) return;
  // Os dois avisos da mesma edição: o segundo acha o refeito e para aqui.
  const clientId = `${msg.targetId}#${crypto.createHash('sha1').update(msg.text).digest('hex').slice(0, 10)}`;
  if (await BotMessage.exists({ team, source: 'whatsapp', clientId })) return;

  const open = await BotAction.find({ team, message: orig._id, undoneAt: null });
  if (open.length) {
    const { makeActor } = require('../actions/actor');
    const { previewUndo } = require('../actions/undoAction');
    const actor = makeActor({ userId: authorId, team, source: 'app' });
    for (const a of open) {
      if ((await previewUndo(a._id, { actor })).status === 'refused') {
        orig.editedAt = at;
        await orig.save();
        await markForReview(team, orig._id, at);
        return;
      }
    }
    const { undo } = require('../bot/undo');
    await undo({ team, userId: authorId, messageId: orig._id, confirm: true, now: at });
  }
  // A pergunta nascida da mensagem antiga deixa de valer.
  await BotPending.deleteMany({ team, message: orig._id });
  orig.editedAt = at;
  await orig.save();

  const key = { remoteJid: link.groupJid, id: msg.targetId, fromMe: Boolean(msg.fromMe), participant: msg.authorJids[0] };
  const { receive } = require('../bot/receive');
  const result = await receive({ source: 'whatsapp', team, authorId, text: msg.text, clientId, group: { questionsAllowed: await questionsAllowed(team, at) }, now: at });
  await BotMessage.updateOne({ _id: result.messageId }, { editedAt: at });
  await respond({ team, msg: { key, text: msg.text }, result, botMessage: result.messageId });
}

// Apagada no grupo: nada é desfeito (decisão do roadmap); a mensagem fica
// marcada e a pergunta nascida dela é cancelada sem gravar o palpite.
async function handleDelete({ team, msg, at }) {
  const orig = await BotMessage.findOne({ team, source: 'whatsapp', clientId: msg.targetId });
  if (!orig || orig.deletedInGroupAt) return;
  orig.deletedInGroupAt = at;
  await orig.save();
  await BotPending.deleteMany({ team, message: orig._id });
}

async function process(team, event, data, at) {
  if (event === 'send.message') return; // o que o próprio número mandou pela Evolution
  const msg = readGroupMessage(event, data);
  if (msg.kind === 'drop') return;

  const link = await WhatsappLink.findOne({ team }).lean();
  if (!link || !link.groupJid || statusOf(link) !== 'connected') return;
  if (isOwn(msg, link)) return;
  // Edição e apagar: o autor é o da mensagem original, já gravada.
  if (msg.kind === 'edit') return handleEdit({ team, link, msg, at });
  if (msg.kind === 'delete') return handleDelete({ team, msg, at });
  const authorId = authorOf(msg, link);
  if (!authorId) return log('autor desconhecido');
  if (tooOld(msg, link, at)) return log('antiga');

  // Voto na enquete de tarefas (resumo-no-grupo): marca e desmarca, em silêncio.
  if (msg.kind === 'vote') return require('./groupPosts/votes').handleVote({ team, msg, authorId, at });
  if (msg.kind === 'text') await handleText({ team, link, msg, authorId, at });
  else if (msg.kind === 'audio') await handleAudio({ team, link, msg, authorId, at });
}

// A fala iniciada pelo robô (pergunta vencida) sobre uma mensagem que veio do
// grupo também sai no grupo, numa linha. A que nasceu no app fica no app.
async function announceIfFromGroup({ team, messageId, text }) {
  if (!messageId || !text) return null;
  const origin = await BotMessage.findOne({ _id: messageId, team }).select('source deletedInGroupAt');
  if (!origin || origin.source !== 'whatsapp' || origin.deletedInGroupAt) return null;
  const link = await WhatsappLink.findOne({ team }).lean();
  if (!link || !link.groupJid || statusOf(link) !== 'connected') return null;
  const out = await safely('escrever', () => sendToGroup({ team, text }));
  if (out?.id) await BotMessage.updateOne({ _id: origin._id }, { $addToSet: { groupReplyIds: out.id } });
  return out;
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

module.exports = { start, reset, idle, enqueueEvent, announceIfFromGroup, isOwnText, MAX_AGE_MS, QUESTIONS_PER_HOUR };
