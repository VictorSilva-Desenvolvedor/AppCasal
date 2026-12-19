// A pergunta em aberto de cada pessoa (BotPending): "sim" e "não" lidos pelo
// código, abrir, fechar pelo palpite e a varredura das vencidas. Nada aqui
// chama a IA.
const BotPending = require('../../models/BotPending');
const { executeAction } = require('./execute');
const { announce } = require('./conversation');
const replies = require('./replies');

// Quanto tempo a pergunta vale (decisão do usuário: 1 hora). Precisa ser
// maior que os 30 minutos do aviso "a pergunta vai vencer" (catalogo-completo).
const PENDING_TTL_MS = 60 * 60 * 1000;

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const YES = new Set([
  'sim', 's', 'ss', 'sim sim', 'isso', 'isso mesmo', 'isso ai', 'pode', 'pode sim', 'pode ser', 'ok', 'okay', 'claro',
  'confirmo', 'confirma', 'beleza', 'blz', 'certo', 'exato', 'fechado', 'uhum', 'aham', 'yes', 'sim pode', 'sim por favor',
  'sim obrigado', 'sim obrigada', 'manda', 'bora',
]);
const NO = new Set([
  'nao', 'n', 'nn', 'nao nao', 'negativo', 'nem', 'cancela', 'deixa', 'deixa pra la', 'esquece', 'nope', 'nao precisa',
  'nao obrigado', 'nao obrigada',
]);

function normalizeText(text) {
  return normalize(text);
}

// 'yes', 'no' ou null (não é uma resposta curta de sim ou não).
function parseYesNo(text) {
  const t = normalize(text);
  if (YES.has(t)) return 'yes';
  if (NO.has(t)) return 'no';
  return null;
}

// O rascunho na forma da IA (vai no contexto da próxima mensagem).
function iaDraft(action) {
  if (!action) return null;
  const { confidence, ids, ...fields } = action;
  return fields;
}

function titleOf(pending) {
  return (pending.guess && pending.guess.title) || (pending.draft && pending.draft.title) || null;
}

async function openPending({ team, userId, messageId, action, missing = [], question, guess, now = new Date() }) {
  const pending = await BotPending.findOneAndUpdate(
    { user: userId },
    {
      team,
      user: userId,
      message: messageId,
      draft: iaDraft(action),
      missing,
      question,
      guess: guess || null,
      expiresAt: new Date(now.getTime() + PENDING_TTL_MS),
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  // Avisos da pergunta (G.pergunta e G.pergunta-vencendo). Falha no aviso não
  // derruba a pergunta.
  await require('../notify/sources/bot')
    .questionAsked(pending, { now })
    .catch((err) => console.error('[robô] falha ao agendar o aviso da pergunta:', err.message));
  return pending;
}

// A pergunta é fechada sem resposta: grava o palpite com "confira" (ou nada,
// sem palpite seguro). Devolve a frase do que foi feito (sem o prefixo) ou
// null. `consume` apaga a pergunta de forma atômica: quem chega depois não
// grava de novo.
async function closeWithGuess(pending, { now = new Date() } = {}) {
  const taken = await BotPending.findOneAndDelete({ _id: pending._id });
  if (!taken) return { closed: false };
  // Apagar compromisso nunca é gravado por palpite: só com o "sim" de quem pediu.
  if (!taken.guess || taken.guess.type === 'deleteEvent') return { closed: true, done: null, question: taken.question };
  const out = await executeAction(taken.guess, {
    team: taken.team,
    requesterId: taken.user,
    messageId: taken.message,
    needsReview: true,
    now,
  });
  return { closed: true, done: out, question: taken.question };
}

// Fecha as perguntas vencidas (de um casal ou de todos): grava o palpite com
// "confira" e o robô fala na conversa. Rodar duas vezes não duplica.
async function sweepExpiredPending({ team = null, now = new Date() } = {}) {
  const filter = { expiresAt: { $lte: now } };
  if (team) filter.team = team;
  const expired = await BotPending.find(filter);
  let closed = 0;
  for (const pending of expired) {
    const out = await closeWithGuess(pending, { now });
    if (!out.closed) continue;
    closed += 1;
    let text;
    if (!out.done) text = replies.pending.expiredWithoutGuess(out.question);
    else if (out.done.status === 'done') text = replies.pending.expiredWithGuess(out.done.line);
    else text = `${replies.pending.expiredWithoutGuess(out.question)} ${out.done.line}`;
    await announce({ team: pending.team, text, now });
    // O que nasceu no grupo do WhatsApp sai também no grupo (robo-no-grupo).
    await require('../whatsapp/groupInbox')
      .announceIfFromGroup({ team: pending.team, messageId: pending.message, text })
      .catch((err) => console.error('[robô] falha ao repetir a fala no grupo:', err.message));
  }
  return { closed };
}

module.exports = {
  PENDING_TTL_MS,
  parseYesNo,
  normalizeText,
  iaDraft,
  titleOf,
  openPending,
  closeWithGuess,
  sweepExpiredPending,
};
