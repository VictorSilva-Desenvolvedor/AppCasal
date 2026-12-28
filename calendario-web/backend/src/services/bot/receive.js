// `receive`: a entrada única do robô (chat do app agora; grupo do WhatsApp
// depois). Recebe de onde veio a mensagem, o espaço do casal, quem escreveu, o
// texto, o identificador dado pela origem e, opcionalmente, a pergunta do robô
// a que a mensagem responde (`replyTo`). Devolve
// { messageId, outcome, reply, question, actions }.
//
// Robô autônomo (robo-autonomo): a IA vê a conversa recente, a mensagem
// marcada, as mensagens seguidas da mesma pessoa e a memória do casal, e pensa
// em passos (agent.js): consulta os dados com as ferramentas de leitura
// (tools/) e só então decide. Chamadas à IA por mensagem: até MAX_CALLS (6),
// contando a reserva; a maioria das mensagens usa uma. "Sim" e "não" curtos,
// mensagem repetida, varredura e leitura da conversa não chamam a IA. Nada
// aqui repete a chamada sozinho depois de um erro: é decisão de quem mandou.
// Toda escrita passa pelas ações (execute.js) ou pelo desfazer (undo.js).
const mongoose = require('mongoose');
const BotMessage = require('../../models/BotMessage');
const BotAction = require('../../models/BotAction');
const BotPending = require('../../models/BotPending');
const interpretModule = require('./interpret');
const { ACTION_TYPES } = require('./actionTypes');
const { buildContext } = require('./buildContext');
const { validateAction } = require('./validate');
const { executeAction } = require('./execute');
const { similarTitle } = require('./actionTable');
const { recordUsage } = require('./usage');
const queries = require('./queries');
const pendingModule = require('./pending');
const replies = require('./replies');
const { actionError } = require('../actions/errors');
const { dayKeyFromDate } = require('../../utils/dayKey');
const BotMemory = require('../../models/BotMemory');
const { runAgent } = require('./agent');
const { buildConversation } = require('./conversationContext');
const { dbToolRunner } = require('./tools');
const { unbackedNumbers } = require('./numbers');

const MAX_TEXT = 1000;
// Limite de cada tentativa na IA. O plano dizia 12 s; a medição das frases
// (18/12/2026) deu p90 de 13,4 s no 3.5 Flash-Lite, então 20 s.
const AI_TIMEOUT_MS = 20000;
// Mensagem "em andamento" há mais que isso: o processamento morreu no meio.
// Maior que as seis chamadas do laço somadas (6 × 20 s), e menor que 3 minutos.
const STALE_PROCESSING_MS = 150 * 1000;

// Faixas de confiança, num lugar só: o que a IA marca como "high" faz,
// "medium" pergunta, "low" ignora.
const CONFIDENCE_BANDS = { high: 'do', medium: 'ask', low: 'ignore' };

function newState() {
  return {
    lines: [],
    notes: new Set(),
    actions: [],
    answers: [],
    checklists: [],
    question: null,
    done: 0,
    refused: 0,
    handled: false,
    reason: null,
    help: null,
  };
}

function addResult(state, out) {
  if (out.status === 'done') {
    state.done += 1;
    state.actions.push(out.action, ...(out.more || []));
    state.lines.push(out.line);
    if (out.note) state.notes.add(out.note);
  } else {
    state.refused += 1;
    state.lines.push(out.line);
  }
}

// Respostas de consulta (consultas-do-robo) vão depois do que foi feito, uma
// por parágrafo. Só consulta respondida: desfecho 'answered'.
function finish(state) {
  let outcome = 'not_understood';
  if (state.question) outcome = 'asked';
  else if (state.done || state.handled) outcome = 'done';
  else if (state.answers.length) outcome = 'answered';
  else if (state.refused) outcome = 'refused';
  const lines = [...state.lines, ...state.notes];
  const parts = [...(lines.length ? [lines.join(' ')] : []), ...state.answers];
  return {
    outcome,
    reason: outcome === 'not_understood' ? state.reason : null,
    reply: outcome === 'not_understood' ? state.help : parts.length ? parts.join('\n\n') : null,
    question: state.question,
    actions: state.actions,
    answers: state.answers,
    checklists: state.checklists,
  };
}

// `help`: a frase de ajuda (consultas-do-robo), só no app e só quando a
// mensagem parece pergunta ou pedido. Conversa solta fica só com o X.
function notUnderstood(reason, help = null) {
  const state = newState();
  state.reason = reason;
  state.help = help;
  return finish(state);
}

function helpFor(text, group) {
  return !group && replies.looksLikeRequest(text) ? replies.help(queries.readySubjects()) : null;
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

// Ações que nunca são gravadas por palpite (pergunta vencida ou substituída):
// apagar só com o "sim" ou a escolha de quem pediu.
const NEVER_BY_GUESS = ['deleteEvent', 'deleteTask', 'deleteHabit'];

// Perguntas das ações da Entrega 2, conferidas pelo código mesmo com
// confiança alta. Devolve { missing, guess, question } ou null.
function askFirst(action, confidence, { refs, target }) {
  const ids = action.ids || {};
  if (action.type === 'payVehiclePayment' && !ids.itemId && !ids.vehicleId) {
    const vehicles = Object.values(refs.items).filter((i) => i.model === 'Vehicle' && i.hasPending !== false);
    if (vehicles.length > 1) {
      return { missing: ['which'], guess: null, question: replies.ask.whichVehicle(vehicles.map((v) => v.name)) };
    }
    return null;
  }
  // Rotina sem hora: pergunta a hora, sem palpite (habito-tarefa).
  if (action.type === 'createRoutine') {
    return action.time ? null : { missing: ['time'], guess: null, question: replies.ask.routineTime(action.title) };
  }
  // Apagar tarefa ou hábito com dúvida: pergunta antes; com certeza, apaga na
  // hora e a resposta traz "Desfazer" (acoes-completas).
  if (action.type === 'deleteTask' && confidence !== 'high') {
    return { missing: [], guess: action, question: replies.ask.deleteTaskConfirm(ids.title) };
  }
  if (action.type === 'deleteHabit' && confidence !== 'high') {
    return { missing: [], guess: action, question: replies.ask.deleteHabitConfirm(ids.habitName) };
  }
  if (action.type !== 'deleteEvent' && action.type !== 'updateEvent') return null;

  // Dois compromissos parecidos: pergunta qual. Não pergunta de novo quando a
  // mensagem já responde a um "qual?" do mesmo tipo.
  const answeringWhich = target && target.missing.includes('which') && target.draft && target.draft.type === action.type;
  if (!answeringWhich) {
    const chosen = { day: ids.day, time: ids.time || '' };
    const others = Object.values(refs.items).filter(
      (i) => i.model === 'Event' && i.id !== ids.itemId && similarTitle(i.title, ids.title)
    );
    if (others.length) {
      return {
        missing: ['which'],
        guess: null,
        question: replies.ask.which({ title: ids.title, options: [chosen, ...others.map((o) => ({ day: o.day, time: o.time }))] }),
      };
    }
  }

  if (action.type === 'deleteEvent') {
    if (ids.recurring && !action.scope) {
      return { missing: ['scope'], guess: action, question: replies.ask.deleteScope({ title: ids.title, day: ids.day }) };
    }
    if (confidence !== 'high') {
      return { missing: [], guess: action, question: replies.ask.deleteConfirm({ title: ids.title, date: ids.day, time: ids.time }) };
    }
  }
  return null;
}

// "Só a próxima" ou "todas", em resposta à pergunta de apagar um compromisso
// que se repete. Lido pelo código, sem IA.
function parseScope(text) {
  const t = pendingModule.normalizeText(text);
  if (/\b(so )?(a |essa |esta )?(proxima|essa|esta|so essa|so esta|so uma)( vez| semana)?$/.test(t) || /^so (a )?proxima/.test(t)) return 'next';
  if (/\b(todas|todos|tudo|a serie|todas as vezes|pode apagar tudo)\b/.test(t)) return 'all';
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
async function answerByCode({ answer, target, team, authorId, msg, now, scope = null }) {
  const state = newState();
  // "Sim" a "só a próxima ou todas?" não escolhe: pergunta de novo.
  const needsChoice = target.missing.includes('scope') && !scope;
  if (answer === 'yes' && (!target.guess || needsChoice)) {
    state.lines.push(replies.pending.needsMore(target.question));
    state.question = questionOf(target);
    return finish(state);
  }
  const taken = await BotPending.findOneAndDelete({ _id: target._id });
  if (!taken) return notUnderstood('a pergunta já tinha sido resolvida');

  const requesterId = String(taken.user);
  const confirmedBy = requesterId !== String(authorId) ? authorId : null;
  let action = null;
  if (answer === 'yes') action = scope ? { ...taken.guess, scope } : taken.guess;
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
  // Pergunta aberta pelo "Não fui" (habito-tarefa): o rascunho já diz qual
  // compromisso remarcar (ou qual rotina pular), pelo identificador do banco.
  const missedId = !target.guess && target.draft && (target.draft.eventId || target.draft.routineId);
  if (missedId) {
    base.ids = { itemId: missedId, title: target.draft.title, day: target.draft.day };
  }
  const answer = Object.fromEntries(
    Object.entries(raw).filter(([k, v]) => !['type', 'itemId', 'confidence', 'ids'].includes(k) && v !== undefined)
  );
  if (missedId && base.type === 'skipRoutineWeek') {
    // "Vai em outro dia ou pula?": com dia ou hora, a pessoa vai em outro dia
    // e marca quando for; a pergunta só fecha. Sem dia, pula a semana dela.
    if (answer.date || answer.time) {
      await BotPending.deleteOne({ _id: target._id });
      return;
    }
    answer.date = target.draft.day;
  }
  const merged = validateAction({ ...base, ...answer, type: base.type || 'createEvent', ids: { ...(base.ids || {}) } }, { refs, today });
  if (!merged.ok) return;
  const taken = await BotPending.findOneAndDelete({ _id: target._id });
  if (!taken) return;
  const requesterId = String(taken.user);
  const forced = forcedQuestion(merged.action, 'high');
  if (forced && forced.missing.includes('dia')) {
    askList.push({ action: merged.action, missing: forced.missing, guess: null, requesterId, forced: true });
    return;
  }
  const confirmedBy = requesterId !== String(authorId) ? authorId : null;
  addResult(state, await executeAction(merged.action, { team, requesterId, confirmedBy, messageId: msg._id, now }));
}

// Plano B: o palpite destes tipos pergunta antes (dinheiro ou apagar).
const ASK_WHEN_GUESSING = [
  'createFinanceEntry',
  'createRecurringBill',
  'updateFinanceEntry',
  'payFinanceEntry',
  'payVehiclePayment',
  'deleteEvent',
  'deleteTask',
  'deleteHabit',
  'archiveHabit',
];
// Recusa com sugestão: só uma frase de verdade (não "ok" nem "x").
const MIN_SUGGESTION = 12;
// No grupo, a reação logo depois de uma resposta do robô é com ele.
const REACTION_WINDOW_MS = 10 * 60 * 1000;
const MEMORY_MAX = 80;
const GROUP_CHATTER = ['a IA não viu nada para anotar', 'conversa no grupo que não é com o robô'];

// A resposta escrita pela IA, conferida: sem número fora dos dados.
function checkedReply(reply, sources) {
  const text = String(reply || '').trim();
  if (!text) return null;
  const loose = unbackedNumbers(text, sources);
  if (loose.length) {
    console.warn(`[robô] resposta da IA com número sem fonte (${loose.length})`);
    return replies.agent.unverified;
  }
  return text;
}

function normalizeWords(text) {
  return pendingModule.normalizeText(text);
}

// Grupo: o robô fala na conversa só quando é com ele (marcaram a resposta
// dele, chamaram pelo nome, ou reagiram logo depois da resposta dele a quem
// escreveu).
function aimedAtBot({ text, group, last, authorId, now }) {
  if (group.quotedPart === 'bot') return true;
  const words = ` ${normalizeWords(text)} `;
  const names = ['robo', 'robozinho', 'bot', 'sapo', normalizeWords(group.robotName || '')].filter(Boolean);
  if (names.some((n) => words.includes(` ${n} `))) return true;
  if (last && last.authorId === String(authorId) && last.outcome !== 'processing' && now - last.createdAt <= REACTION_WINDOW_MS) return true;
  return false;
}

function sameKindAsPending(target, action, askList) {
  if (askList.length) return false;
  const base = target.guess || target.draft || {};
  if (target.missing.includes('which')) return target.draft && target.draft.type === action.type;
  // Do mesmo tipo e sobre a mesma coisa ("lança a padaria" → "27").
  const name = (a) => a.title || a.description || '';
  return Boolean(base.type) && base.type === action.type && Boolean(name(base)) && similarTitle(name(base), name(action));
}

// A memória do casal: o que a IA aprendeu nesta mensagem (sem repetir).
async function remember({ team, notes, msg, authorId }) {
  if (!notes || !notes.length) return;
  const existing = await BotMemory.find({ team }).select('text').lean();
  const known = new Set(existing.map((n) => normalizeWords(n.text)));
  for (const note of notes.slice(0, 3)) {
    const key = normalizeWords(note);
    if (!key || known.has(key)) continue;
    known.add(key);
    await BotMemory.create({ team, text: note, sourceMessage: msg._id, learnedFrom: authorId });
  }
  const count = await BotMemory.countDocuments({ team });
  if (count > MEMORY_MAX) {
    const old = await BotMemory.find({ team }).sort({ createdAt: 1 }).limit(count - MEMORY_MAX).select('_id');
    await BotMemory.deleteMany({ _id: { $in: old.map((o) => o._id) } });
  }
}

// "Era ganho, não gasto": updateFinanceEntry não troca o tipo. Quando a IA
// manda assim mesmo um lançamento que o robô fez na conversa, vira desfazer
// aquela mensagem e lançar de novo com o tipo certo.
async function rewriteTypeChange(ai, { context, refs }) {
  const out = [];
  for (const a of ai.actions) {
    if (a.type !== 'updateFinanceEntry' || !a.entryType || !refs.items[a.itemId]) {
      out.push(a);
      continue;
    }
    const FinanceEntry = require('../../models/FinanceEntry');
    const entry = await FinanceEntry.findById(refs.items[a.itemId].id).lean();
    const from = (context.conversation || []).find((m) => (m.actions || []).some((x) => x.item === a.itemId && !x.undone));
    if (!entry || entry.type === a.entryType || !from) {
      const { entryType, ...rest } = a;
      out.push(rest);
      continue;
    }
    if (!ai.actions.some((x) => x.type === 'undoMessage' && x.itemId === from.id)) out.push({ type: 'undoMessage', confidence: a.confidence, itemId: from.id });
    out.push({
      type: 'createFinanceEntry',
      confidence: a.confidence,
      description: a.description || entry.description,
      amount: a.amount || entry.amount,
      entryType: a.entryType,
      paidBy: a.paidBy || refs.byUser[String(entry.paidBy)] || undefined,
      date: a.date || entry.date.toISOString().slice(0, 10),
    });
  }
  ai.actions = out;
}

// undoMessage (robo-autonomo): o robô desfaz o que uma mensagem da conversa
// fez, pelo mesmo desfazer do botão. Com mais de 3 dias, não desfaz sozinho.
async function undoByAi({ raw, refs, team, authorId, msg, now, state, ai }) {
  const target = refs.messages && refs.messages[raw.itemId];
  if (!target) return;
  const { undo } = require('./undo');
  const others = ai.actions.some((a) => a.type !== 'undoMessage');
  const out = await undo({ team, userId: authorId, messageId: target, quiet: true, correctedBy: others ? msg._id : null, now });
  if (out.status === 'undone') {
    state.handled = true;
    state.lines.push(replies.agent.undid(out.changes));
  } else if (out.status === 'needsConfirmation') {
    state.refused += 1;
    state.lines.push(replies.agent.undoRefused('faz mais de 3 dias; desfaça pelo botão'));
  } else {
    state.refused += 1;
    state.lines.push(replies.agent.undoRefused(out.refusals[0]));
  }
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

// `now`: a hora de agora (validade das perguntas). `ref`: a hora em que a
// mensagem foi escrita (robo-no-grupo): "amanhã" e "hoje" contam dela.
// `group` (robo-no-grupo): { questionsAllowed }. No grupo, dúvida em conversa
// solta (confiança média, sem dado faltando) não vira pergunta: o palpite é
// gravado com "confira". Passado o teto de perguntas, nem a pergunta
// obrigatória sai: palpite com "confira" ou nada.
async function handle({ msg, team, authorId, text, replyTo, now, ref = now, group = null }) {
  const today = dayKeyFromDate(ref);
  let target = null;
  if (replyTo) {
    // Robô autônomo: marcar uma mensagem que não é pergunta em aberto (da
    // pessoa ou do robô) vale como contexto (conversationContext.js).
    target = await findLinkedPending(team, replyTo, now);
  } else {
    target = await BotPending.findOne({ team, user: authorId, expiresAt: { $gt: now } });
  }

  const scope = target && target.missing.includes('scope') ? parseScope(text) : null;
  if (scope) return answerByCode({ answer: 'yes', target, team, authorId, msg, now: ref, scope });

  const answer = pendingModule.parseYesNo(text);
  if (answer) {
    if (!target) return notUnderstood('sim ou não sem pergunta em aberto');
    return answerByCode({ answer, target, team, authorId, msg, now: ref });
  }

  const { context, refs } = await buildContext({ team, senderId: authorId, now: ref, pending: target });
  const convo = await buildConversation({
    team,
    msg,
    authorId,
    replyTo: target ? null : replyTo,
    quotedPart: group ? group.quotedPart || null : null,
    refs,
    context,
    now: ref,
  });
  Object.assign(context, {
    audience: group ? 'group' : 'app',
    conversation: convo.conversation,
    quoted: convo.quoted,
    burst: convo.burst,
    memory: convo.memory,
  });
  const runLookup = dbToolRunner({ team, context, refs, audience: context.audience, hideValues: Boolean(group && group.hideValues) });
  const loop = await runAgent({
    message: text,
    context,
    runLookup,
    interpretFn: ({ message, context: ctx }) => callAi({ text: message, context: ctx, team, now }),
  });
  const { ai } = loop;
  msg.aiCalls = loop.calls;
  // O que a IA consultou e viu: a fonte dos números da resposta escrita.
  const sources = [text, JSON.stringify({ ...context, agent: null }), ...loop.lookups.map((l) => l.text)];
  await remember({ team, notes: ai.remember, msg, authorId });

  const state = newState();
  if (ai.decision === 'chat') {
    const written = checkedReply(ai.reply, sources);
    if (!written) return notUnderstood('a IA não escreveu a resposta', helpFor(text, group));
    // No grupo, só fala quando é com o robô.
    if (group && !aimedAtBot({ text, group, last: convo.last, authorId, now: ref })) {
      return notUnderstood('conversa no grupo que não é com o robô');
    }
    state.answers.push(written);
    return finish(state);
  }
  if (loop.exhausted) return notUnderstood('a IA consultou até o limite', group ? null : replies.agent.gaveUp);
  // Consultou e não respondeu: no app, nunca fica sem resposta.
  if (ai.decision === 'ignore' && loop.lookups.length && !group && !ai.reply) {
    return notUnderstood('a IA consultou e não respondeu', replies.agent.gaveUp);
  }
  if (ai.decision === 'ignore') {
    // A IA só escreve "reply" ao ignorar quando o compromisso já existe.
    if (!ai.reply) return notUnderstood('a IA não viu nada para anotar', helpFor(text, group));
    state.refused += 1;
    state.lines.push(replies.refusal.alreadyHandled);
    return finish(state);
  }
  if (ai.decision === 'refuse') {
    state.refused += 1;
    state.lines.push(replies.refusal.unknown);
    // A sugestão da IA ("o que dá para fazer no lugar"), quando é uma frase de verdade.
    const suggestion = ai.reply && ai.reply.trim().length >= MIN_SUGGESTION ? checkedReply(ai.reply, sources) : null;
    if (suggestion) state.lines.push(suggestion);
    else if (!group) state.lines.push(replies.help(queries.readySubjects()));
    return finish(state);
  }

  await rewriteTypeChange(ai, { context, refs });
  // Desfazer primeiro (correção: desfaz o errado e refaz o certo).
  const ordered = [...ai.actions.filter((a) => a.type === 'undoMessage'), ...ai.actions.filter((a) => a.type !== 'undoMessage')];
  for (const raw of ordered.filter((a) => a.type === 'undoMessage')) {
    await undoByAi({ raw, refs, team, authorId, msg, now: ref, state, ai });
  }

  const doList = [];
  const askList = [];
  const queryList = [];
  const anyMedium = ai.actions.some((a) => a.confidence === 'medium');
  const guesses = [];
  for (const raw of ordered) {
    if (raw.type === 'undoMessage') continue;
    const band = CONFIDENCE_BANDS[raw.confidence];
    if (band === 'ignore') continue;
    const type = ACTION_TYPES[raw.type];
    if (type && type.delivery === 2) {
      state.refused += 1;
      state.lines.push(replies.refusal.notYet(type.label));
      continue;
    }
    // Consulta: não muda nada, então nem a dúvida vira pergunta; responde.
    if (raw.type === 'query') {
      const checked = validateAction(raw, { refs, today });
      if (checked.ok) queryList.push(checked.action);
      else console.warn(`[robô] consulta descartada na conferência: ${checked.reason}`);
      continue;
    }
    if (raw.type === 'answerPending') {
      await answerByAi({ raw, target, refs, today, team, authorId, msg, now: ref, state, askList });
      continue;
    }
    const checked = validateAction(raw, { refs, today });
    if (!checked.ok) {
      console.warn(`[robô] ação descartada na conferência: ${checked.reason}`);
      continue;
    }
    const forced = forcedQuestion(checked.action, raw.confidence) || askFirst(checked.action, raw.confidence, { refs, target });
    // Plano B (robo-autonomo): palpite que não apaga nem mexe em dinheiro é
    // gravado com "confira" e Desfazer; o que apaga ou mexe em dinheiro pergunta.
    const guess = raw.review === true && band === 'do' && !forced;
    if (guess && !ASK_WHEN_GUESSING.includes(checked.action.type)) {
      guesses.push(checked.action);
      continue;
    }
    const doubtful = forced || guess || band === 'ask' || (ai.decision === 'ask' && !anyMedium);
    if (doubtful) {
      askList.push({
        action: checked.action,
        missing: forced ? forced.missing : [],
        guess: forced ? forced.guess : checked.action,
        question: forced && forced.question ? forced.question : null,
        forced: Boolean(forced),
      });
    } else {
      doList.push(checked.action);
    }
  }
  if (ai.decision === 'ask' && !ai.actions.length) {
    askList.push({ action: { type: 'createEvent' }, missing: ai.missing.includes('dia') ? ['dia'] : ai.missing, guess: null, forced: true });
  }

  // Regras só do grupo: o que não pode virar pergunta vai pelo palpite, com
  // "confira" (apagar nunca), ou fica de fora.
  if (group) {
    const keep = [];
    for (const item of askList) {
      if (item.forced && group.questionsAllowed) {
        keep.push(item);
        continue;
      }
      if (item.guess && !NEVER_BY_GUESS.includes(item.guess.type)) {
        const requesterId = item.requesterId || String(authorId);
        addResult(state, await executeAction(item.guess, { team, requesterId, messageId: msg._id, needsReview: true, now: ref }));
      }
    }
    askList.splice(0, askList.length, ...keep);
  }

  for (const action of doList) {
    const out = await executeAction(action, { team, requesterId: authorId, messageId: msg._id, now: ref });
    addResult(state, out);
    // A mensagem respondeu a um "qual?" com a ação de novo: a pergunta fecha.
    // Robô autônomo: a ação do mesmo tipo da pergunta, já completa, também fecha.
    if (out.status === 'done' && target && sameKindAsPending(target, action, askList)) {
      await BotPending.deleteOne({ _id: target._id });
    }
  }

  if (guesses.length) {
    let anyDone = false;
    for (const action of guesses) {
      const out = await executeAction(action, { team, requesterId: authorId, messageId: msg._id, needsReview: true, now: ref });
      addResult(state, out);
      if (out.status === 'done') anyDone = true;
    }
    if (anyDone && !ai.reply) state.notes.add(group ? replies.agent.guessedGroup : replies.agent.guessed);
  }

  for (const [i, item] of askList.entries()) {
    const requesterId = item.requesterId || String(authorId);
    if (i > 0) {
      // Duas dúvidas na mesma mensagem: a segunda é gravada pelo palpite, com
      // "confira" (apagar nunca vai por palpite).
      if (item.guess && !NEVER_BY_GUESS.includes(item.guess.type)) {
        addResult(state, await executeAction(item.guess, { team, requesterId, messageId: msg._id, needsReview: true, now: ref }));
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
    const question =
      item.question || replies.question({ missing: item.missing, draft: pendingModule.iaDraft(item.action), aiQuestion: ai.question });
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

  // A explicação da IA (palpite, desculpa, o que corrigiu), antes das consultas.
  if (ai.reply && (state.done || state.question || state.handled || guesses.length)) {
    const written = checkedReply(ai.reply, sources);
    if (written && !state.question) state.answers.push(written);
  }

  // Consultas por último: "marca X e me diz o que mais tem" já vê o X.
  const audience = group ? { where: 'group', askerId: String(authorId) } : { where: 'app' };
  for (const action of queryList) {
    const { text, checklist } = await queries.answerQuery({ action, team, askerId: authorId, today, audience, now: ref });
    state.answers.push(text);
    if (checklist) state.checklists.push({ ...checklist, answerIndex: state.answers.length - 1 });
  }

  if (!state.question && !state.done && !state.refused && !state.answers.length) state.reason = 'nada passou na conferência';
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

// `sentAt` (opcional, robo-no-grupo): a hora em que a mensagem foi escrita,
// quando chega depois (o WhatsApp entrega com atraso). Nunca no futuro.
async function receive({ source = 'app', team, authorId, text, clientId, replyTo = null, sentAt = null, group = null, now = new Date() }) {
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
    const ref = sentAt instanceof Date && !Number.isNaN(sentAt.getTime()) && sentAt < now ? sentAt : now;
    out = await handle({ msg, team, authorId: String(authorId), text: clean, replyTo, now, ref, group });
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
    // As respostas de consulta, à parte: o grupo manda numa mensagem só.
    answers: out.answers || [],
    // As listas marcáveis das consultas (tarefas e hábitos), com os ids.
    checklists: out.checklists || [],
  };
  msg.outcome = out.outcome;
  msg.reason = out.reason || null;
  // Aprender com os erros (robo-autonomo): o que falhou vai para a revisão.
  // No grupo, conversa que não era com o robô não é falha.
  const chatter = group && out.outcome === 'not_understood' && GROUP_CHATTER.includes(out.reason);
  if (['not_understood', 'error'].includes(out.outcome) && !chatter && !msg.learn) msg.learn = { kind: 'failed', at: now };
  msg.reply = out.reply;
  msg.question = out.question ? out.question.text : null;
  msg.pending = out.question ? out.question.id : null;
  msg.result = result;
  await msg.save();
  return result;
}

module.exports = { receive, MAX_TEXT, AI_TIMEOUT_MS, CONFIDENCE_BANDS, NEVER_BY_GUESS, ASK_WHEN_GUESSING, parseScope, aimedAtBot };
