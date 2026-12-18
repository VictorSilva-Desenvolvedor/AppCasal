// `receive`: a entrada única do robô (chat do app agora; grupo do WhatsApp
// depois). Recebe de onde veio a mensagem, o espaço do casal, quem escreveu, o
// texto, o identificador dado pela origem e, opcionalmente, a pergunta do robô
// a que a mensagem responde (`replyTo`). Devolve
// { messageId, outcome, reply, question, actions }.
//
// Chamadas à IA por mensagem: no máximo UMA chamada a `interpret` (que faz uma
// tentativa no modelo principal e, só quando a resposta vem inválida ou com
// confiança baixa, uma na reserva). "Sim" e "não" curtos, mensagem repetida,
// varredura e leitura da conversa não chamam a IA. Nada aqui repete a chamada
// sozinho: tentar de novo depois de um erro é decisão de quem mandou.
const mongoose = require('mongoose');
const BotMessage = require('../../models/BotMessage');
const BotAction = require('../../models/BotAction');
const BotPending = require('../../models/BotPending');
const interpretModule = require('./interpret');
const { ACTION_TYPES } = require('./actionTypes');
const { buildContext } = require('./buildContext');
const { validateAction } = require('./validate');
const { executeAction } = require('./execute');
const { recordUsage } = require('./usage');
const pendingModule = require('./pending');
const replies = require('./replies');
const { actionError } = require('../actions/errors');
const { dayKeyFromDate } = require('../../utils/dayKey');

const MAX_TEXT = 1000;
// Limite de cada tentativa na IA. O plano dizia 12 s; a medição das frases
// (18/12/2026) deu p90 de 13,4 s no 3.5 Flash-Lite, então 20 s.
const AI_TIMEOUT_MS = 20000;
// Mensagem "em andamento" há mais que isso: o processamento morreu no meio.
// Maior que duas tentativas na IA somadas.
const STALE_PROCESSING_MS = 2 * 60 * 1000;

// Faixas de confiança, num lugar só: o que a IA marca como "high" faz,
// "medium" pergunta, "low" ignora.
const CONFIDENCE_BANDS = { high: 'do', medium: 'ask', low: 'ignore' };

function newState() {
  return { lines: [], notes: new Set(), actions: [], question: null, done: 0, refused: 0, handled: false, reason: null };
}

function addResult(state, out) {
  if (out.status === 'done') {
    state.done += 1;
    state.actions.push(out.action);
    state.lines.push(out.line);
    if (out.note) state.notes.add(out.note);
  } else {
    state.refused += 1;
    state.lines.push(out.line);
  }
}

function finish(state) {
  let outcome = 'not_understood';
  if (state.question) outcome = 'asked';
  else if (state.done || state.handled) outcome = 'done';
  else if (state.refused) outcome = 'refused';
  const lines = [...state.lines, ...state.notes];
  return {
    outcome,
    reason: outcome === 'not_understood' ? state.reason : null,
    reply: outcome === 'not_understood' || !lines.length ? null : lines.join(' '),
    question: state.question,
    actions: state.actions,
  };
}

function notUnderstood(reason) {
  const state = newState();
  state.reason = reason;
  return finish(state);
}

// Perguntas obrigatórias, mesmo com confiança alta: compromisso sem dia (sem
// palpite) e aniversário sem dizer se repete (palpite: todo ano).
function forcedQuestion(action, confidence) {
  if (action.type !== 'createEvent') return null;
  if (!action.date) return { missing: ['dia'], guess: null };
  if (action.category === 'aniversario' && (!action.recurrence || confidence === 'medium')) {
    return { missing: ['recurrence'], guess: { ...action, recurrence: action.recurrence || 'yearly' } };
  }
  return null;
}

async function findLinkedPending(team, replyTo, now) {
  if (!mongoose.isValidObjectId(replyTo)) return null;
  return BotPending.findOne({ team, expiresAt: { $gt: now }, $or: [{ _id: replyTo }, { message: replyTo }] });
}

function questionOf(pending) {
  return { id: String(pending._id), text: pending.question };
}

// "Sim" ou "não" curtos a uma pergunta válida: resolvidos pelo código.
async function answerByCode({ answer, target, team, authorId, msg, now }) {
  const state = newState();
  if (answer === 'yes' && !target.guess) {
    state.lines.push(replies.pending.needsMore(target.question));
    state.question = questionOf(target);
    return finish(state);
  }
  const taken = await BotPending.findOneAndDelete({ _id: target._id });
  if (!taken) return notUnderstood('a pergunta já tinha sido resolvida');

  const requesterId = String(taken.user);
  const confirmedBy = requesterId !== String(authorId) ? authorId : null;
  let action = null;
  if (answer === 'yes') action = taken.guess;
  else if (taken.guess && taken.missing.includes('recurrence')) action = { ...taken.guess, recurrence: 'none' };

  if (!action) {
    state.handled = true;
    state.lines.push(replies.pending.cancelled(pendingModule.titleOf(taken)));
    return finish(state);
  }
  addResult(state, await executeAction(action, { team, requesterId, confirmedBy, messageId: msg._id, now }));
  return finish(state);
}

// Resposta mais longa a uma pergunta, entendida pela IA (answerPending): os
// campos da resposta completam o palpite (ou o rascunho) guardado.
async function answerByAi({ raw, target, refs, today, team, authorId, msg, now, state, askList }) {
  const checked = validateAction(raw, { refs, today });
  if (!checked.ok || !target) return;
  const base = target.guess || { ...(target.draft || {}), ids: {} };
  const answer = Object.fromEntries(
    Object.entries(raw).filter(([k, v]) => !['type', 'itemId', 'confidence', 'ids'].includes(k) && v !== undefined)
  );
  const merged = validateAction({ ...base, ...answer, type: base.type || 'createEvent', ids: { ...(base.ids || {}) } }, { refs, today });
  if (!merged.ok) return;
  const taken = await BotPending.findOneAndDelete({ _id: target._id });
  if (!taken) return;
  const requesterId = String(taken.user);
  const forced = forcedQuestion(merged.action, 'high');
  if (forced && forced.missing.includes('dia')) {
    askList.push({ action: merged.action, missing: forced.missing, guess: null, requesterId });
    return;
  }
  const confirmedBy = requesterId !== String(authorId) ? authorId : null;
  addResult(state, await executeAction(merged.action, { team, requesterId, confirmedBy, messageId: msg._id, now }));
}

async function callAi({ text, context, team, now }) {
  const provider = interpretModule.defaultProvider();
  let ai;
  try {
    ai = await interpretModule.interpret({ message: text, context, timeoutMs: AI_TIMEOUT_MS });
  } catch (err) {
    if (!['AI_NOT_CONFIGURED', 'AI_UNKNOWN_PROVIDER'].includes(err.code)) {
      await recordUsage({
        team,
        provider,
        attempts: err.attempts || [{ model: err.model, usage: err.usage, error: err.code || err.message }],
        failed: true,
        now,
      }).catch((e) => console.error('[robô] falha ao registrar uso da IA:', e.message));
    }
    throw err;
  }
  await recordUsage({ team, provider: ai.provider || provider, attempts: ai.attempts, now }).catch((e) =>
    console.error('[robô] falha ao registrar uso da IA:', e.message)
  );
  return ai;
}

async function handle({ msg, team, authorId, text, replyTo, now }) {
  const today = dayKeyFromDate(now);
  let target = null;
  if (replyTo) {
    target = await findLinkedPending(team, replyTo, now);
    if (!target) return notUnderstood('a pergunta respondida venceu ou não existe');
  } else {
    target = await BotPending.findOne({ team, user: authorId, expiresAt: { $gt: now } });
  }

  const answer = pendingModule.parseYesNo(text);
  if (answer) {
    if (!target) return notUnderstood('sim ou não sem pergunta em aberto');
    return answerByCode({ answer, target, team, authorId, msg, now });
  }

  const { context, refs } = await buildContext({ team, senderId: authorId, now, pending: target });
  const ai = await callAi({ text, context, team, now });

  const state = newState();
  if (ai.decision === 'ignore') {
    // A IA só escreve "reply" ao ignorar quando o compromisso já existe.
    if (!ai.reply) return notUnderstood('a IA não viu nada para anotar');
    state.refused += 1;
    state.lines.push(replies.refusal.alreadyHandled);
    return finish(state);
  }
  if (ai.decision === 'refuse') {
    state.refused += 1;
    state.lines.push(replies.refusal.unknown);
    return finish(state);
  }

  const doList = [];
  const askList = [];
  const anyMedium = ai.actions.some((a) => a.confidence === 'medium');
  for (const raw of ai.actions) {
    const band = CONFIDENCE_BANDS[raw.confidence];
    if (band === 'ignore') continue;
    const type = ACTION_TYPES[raw.type];
    if (type && type.delivery === 2) {
      state.refused += 1;
      state.lines.push(replies.refusal.notYet(type.label));
      continue;
    }
    if (raw.type === 'answerPending') {
      await answerByAi({ raw, target, refs, today, team, authorId, msg, now, state, askList });
      continue;
    }
    const checked = validateAction(raw, { refs, today });
    if (!checked.ok) {
      console.warn(`[robô] ação descartada na conferência: ${checked.reason}`);
      continue;
    }
    const forced = forcedQuestion(checked.action, raw.confidence);
    const doubtful = forced || band === 'ask' || (ai.decision === 'ask' && !anyMedium);
    if (doubtful) {
      askList.push({ action: checked.action, missing: forced ? forced.missing : [], guess: forced ? forced.guess : checked.action });
    } else {
      doList.push(checked.action);
    }
  }
  if (ai.decision === 'ask' && !ai.actions.length) {
    askList.push({ action: { type: 'createEvent' }, missing: ai.missing.includes('dia') ? ['dia'] : ai.missing, guess: null });
  }

  for (const action of doList) {
    addResult(state, await executeAction(action, { team, requesterId: authorId, messageId: msg._id, now }));
  }

  for (const [i, item] of askList.entries()) {
    const requesterId = item.requesterId || String(authorId);
    if (i > 0) {
      // Duas dúvidas na mesma mensagem: a segunda é gravada pelo palpite, com "confira".
      if (item.guess) {
        addResult(state, await executeAction(item.guess, { team, requesterId, messageId: msg._id, needsReview: true, now }));
      }
      continue;
    }
    // Uma pergunta por pessoa: a antiga (se ainda aberta) fecha pelo palpite.
    const old = await BotPending.findOne({ user: requesterId });
    if (old) {
      const closed = await pendingModule.closeWithGuess(old, { now });
      if (closed.closed && closed.done && closed.done.status === 'done') {
        state.actions.push(closed.done.action);
        state.lines.push(replies.pending.replacedWithGuess(closed.done.line));
      } else if (closed.closed) {
        state.lines.push(replies.pending.replacedWithoutGuess(closed.question));
      }
    }
    const question = replies.question({ missing: item.missing, draft: pendingModule.iaDraft(item.action), aiQuestion: ai.question });
    const pending = await pendingModule.openPending({
      team,
      userId: requesterId,
      messageId: msg._id,
      action: item.action,
      missing: item.missing,
      question,
      guess: item.guess,
      now,
    });
    state.question = questionOf(pending);
  }

  if (!state.question && !state.done && !state.refused) state.reason = 'nada passou na conferência';
  return finish(state);
}

function storedResult(msg) {
  if (msg.result) return msg.result;
  return {
    messageId: String(msg._id),
    outcome: msg.outcome,
    reply: msg.reply,
    question: msg.pending && msg.question ? { id: String(msg.pending), text: msg.question } : null,
    actions: [],
  };
}

async function receive({ source = 'app', team, authorId, text, clientId, replyTo = null, now = new Date() }) {
  const clean = String(text ?? '').trim();
  if (!clean) throw actionError(400, 'Mensagem vazia');
  if (clean.length > MAX_TEXT) throw actionError(400, 'Mensagem longa demais (até 1.000 caracteres)');
  const id = clientId ? String(clientId) : new mongoose.Types.ObjectId().toString();

  let msg = await BotMessage.findOne({ team, source, clientId: id });
  if (msg) {
    // Reenviar é permitido só se a mensagem deu erro (ou ficou presa "em
    // andamento", com o servidor caindo no meio) e não fez nenhuma ação.
    const stale = msg.outcome === 'processing' && Date.now() - msg.updatedAt.getTime() > STALE_PROCESSING_MS;
    const retry = (msg.outcome === 'error' || stale) && !(await BotAction.exists({ team, message: msg._id }));
    if (!retry) return storedResult(msg);
    const claimed = await BotMessage.findOneAndUpdate(
      { _id: msg._id, outcome: msg.outcome, updatedAt: msg.updatedAt },
      { outcome: 'processing', reason: null },
      { returnDocument: 'after' }
    );
    if (!claimed) return storedResult(await BotMessage.findById(msg._id));
    msg = claimed;
  } else {
    try {
      msg = await BotMessage.create({
        team,
        source,
        clientId: id,
        author: authorId,
        text: clean,
        replyTo: replyTo && mongoose.isValidObjectId(replyTo) ? replyTo : null,
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      return storedResult(await BotMessage.findOne({ team, source, clientId: id }));
    }
  }

  // De passagem: as perguntas vencidas do casal fecham antes de tudo.
  await pendingModule.sweepExpiredPending({ team, now });

  let out;
  try {
    out = await handle({ msg, team, authorId: String(authorId), text: clean, replyTo, now });
  } catch (err) {
    console.error('[robô] mensagem falhou:', err.code || '', err.message);
    out = { outcome: 'error', reason: err.code || err.message, reply: null, question: null, actions: [] };
  }

  const result = {
    messageId: String(msg._id),
    outcome: out.outcome,
    reply: out.reply,
    question: out.question,
    actions: out.actions,
  };
  msg.outcome = out.outcome;
  msg.reason = out.reason || null;
  msg.reply = out.reply;
  msg.question = out.question ? out.question.text : null;
  msg.pending = out.question ? out.question.id : null;
  msg.result = result;
  await msg.save();
  return result;
}

module.exports = { receive, MAX_TEXT, AI_TIMEOUT_MS, CONFIDENCE_BANDS };
