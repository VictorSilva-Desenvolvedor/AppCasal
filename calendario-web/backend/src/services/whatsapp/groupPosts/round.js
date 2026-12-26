// A rodada das mensagens automáticas ao grupo (resumo-no-grupo), a cada
// minuto no relógio (services/clock.js, despertador "resumo-no-grupo").
//
// Para cada espaço com grupo cadastrado e o resumo ligado no cartão:
// 1. o grupo está ativo? (sem sinal, desconectado ou "só app": nada sai e nada
//    fica guardado; a validade descarta depois);
// 2. para cada assunto da lista fechada (subjects.js), na janela dele: decide
//    pelos limites (limits.js) se espera, envia, descarta ou venceu;
// 3. monta o texto pelo banco (compose.js); vazio, registra "nada a dizer";
// 4. registra ANTES de enviar, com chave única (assunto, dia e pessoa): dois
//    servidores ou um reinício no meio não mandam em dobro;
// 5. envia por sendToGroup / sendPollToGroup (as travas de destino e o
//    disjuntor de lá valem aqui) e marca enviado ou falhou.
// Três falhas seguidas abrem o disjuntor ("só app" e aviso ao dono).
const GroupPost = require('../../../models/GroupPost');
const WhatsappLink = require('../../../models/WhatsappLink');
const Event = require('../../../models/Event');
const TaskItem = require('../../../models/TaskItem');
const User = require('../../../models/User');
const { whatsappConfig } = require('../config');
const { statusOf } = require('../status');
const { sendToGroup, sendPollToGroup, tripBreaker } = require('../sendToGroup');
const { dayKeyFromDate, timeKeyFromDate, addDaysToKey } = require('../../../utils/dayKey');
const { occursOn } = require('../../../utils/recurrence');
const subjects = require('./subjects');
const limits = require('./limits');
const compose = require('./compose');

const FAILURES_TO_TRIP = 3;
// Contas atrasadas que ainda aparecem no resumo da manhã.
const OVERDUE_DAYS = 7;
// O pacote da manhã: alguns segundos entre o resumo e cada enquete.
const PACKAGE_PAUSE_MS = 3000;

const keyOf = (team, code, day, person) => [team, code, day, person ? String(person) : null].filter(Boolean).join(':');

async function hideValues(link) {
  const { hidesValues } = require('../../notify/sources/bills');
  const users = (link.members || []).map((m) => m.user);
  return (await Promise.all(users.map((u) => hidesValues(u)))).some(Boolean);
}

// Compromissos do dia que são dos dois (sem dono único).
async function coupleEvents(team, dayKey) {
  const events = await Event.find({ team, routine: null, onlyFor: null });
  return events.filter((e) => occursOn(e, dayKey)).map((e) => ({ id: String(e._id), title: e.title, time: e.time || '' }));
}

// As tarefas diárias da pessoa ainda abertas hoje, na ordem da lista.
async function openTasks(team, person, dayKey) {
  const { ensureTaskItemsReset } = require('../../taskItemResetService');
  const { withRoutineState } = require('../../routineState');
  await ensureTaskItemsReset().catch((err) => console.error('[whatsapp] virada das tarefas falhou:', err.message));
  const { notPausedOn } = require('../../../utils/pause');
  const items = await TaskItem.find({ team, belongsTo: person, kind: 'diaria', ...notPausedOn(dayKey) }).sort({ order: 1, _id: 1 });
  return (await withRoutineState(items, dayKey)).filter((t) => !t.completed);
}

// O conteúdo de um assunto: { text } ou { poll }; null quando não há o que dizer.
async function build(code, { link, dayKey, person }) {
  const { openBills } = require('../../notify/sources/bills');
  const team = link.team;
  if (code === 'manha') {
    const [events, bills, hide] = await Promise.all([coupleEvents(team, dayKey), openBills(team, addDaysToKey(dayKey, -OVERDUE_DAYS), dayKey), hideValues(link)]);
    const text = compose.morningText({ dayKey, events, bills, hideValues: hide });
    return text && { text };
  }
  if (code === 'tarefas') {
    const user = await User.findById(person).select('name');
    if (!user) return null;
    const poll = compose.pollFor({ personName: user.name, tasks: await openTasks(team, person, dayKey) });
    return poll && { poll };
  }
  if (code === 'cobranca') {
    // Relê na hora: paga entre a manhã e agora, não sai.
    const text = compose.chargeText({ bills: await openBills(team, dayKey, dayKey), hideValues: await hideValues(link) });
    return text && { text };
  }
  if (code === 'semanal') {
    const lines = await require('../../notify/sources/weekly').weeklyLines({ team, dayKey, withEmotions: false });
    return lines && { text: lines.join('\n') };
  }
  return null;
}

async function record(fields) {
  try {
    return await GroupPost.create(fields);
  } catch (err) {
    if (err.code === 11000) return null; // outra rodada chegou antes
    throw err;
  }
}

async function tripIfFailing(link, now) {
  const last = await GroupPost.find({ team: link.team, state: { $in: ['sent', 'failed'] } })
    .sort({ sentAt: -1, _id: -1 })
    .limit(FAILURES_TO_TRIP)
    .select('state');
  if (last.length === FAILURES_TO_TRIP && last.every((p) => p.state === 'failed')) {
    await tripBreaker(link, { now, reason: 'falhas seguidas do resumo' });
  }
}

async function send(post, content, { link, now }) {
  try {
    const out = content.poll
      ? await sendPollToGroup({ team: link.team, name: content.poll.name, values: content.poll.options.map((o) => o.name) })
      : await sendToGroup({ team: link.team, text: content.text });
    await GroupPost.updateOne({ _id: post._id }, { state: 'sent', sentAt: now, messageId: out.id || null });
    return true;
  } catch (err) {
    console.error(`[whatsapp] mensagem automática "${post.subject}" não saiu (${err.code || err.name || 'erro'})`);
    await GroupPost.updateOne({ _id: post._id }, { state: 'failed', sentAt: now, reason: err.code || 'erro' });
    // O disjuntor de sendToGroup já foi aberto por ele mesmo.
    if (err.code !== 'CIRCUIT_OPEN' && err.code !== 'APP_ONLY') await tripIfFailing(link, now);
    return false;
  }
}

// Um assunto (e, na enquete, uma pessoa). Devolve true se enviou algo.
async function handleUnit({ link, subject, window, dayKey, time, now, person = null }) {
  const key = keyOf(link.team, subject.code, dayKey, person);
  if (await GroupPost.exists({ key })) return false;
  const base = { team: link.team, subject: subject.code, day: dayKey, person, key };

  const sentToday = await GroupPost.find({ team: link.team, day: dayKey, state: 'sent' }).select('sentAt');
  const verdict = limits.decide({ ...window, jitter: limits.jitterMinutes(link.team, dayKey), time, sentToday, now, package: subject.package });
  if (verdict === 'wait') return false;
  if (verdict === 'expire') {
    await record({ ...base, state: 'expired' });
    return false;
  }
  const content = await build(subject.code, { link, dayKey, person });
  if (!content) {
    await record({ ...base, state: 'empty' });
    return false;
  }
  const text = content.text || content.poll.name;
  if (verdict === 'skip') {
    await record({ ...base, state: 'skipped', reason: 'teto do dia', text });
    return false;
  }
  const post = await record({
    ...base,
    state: 'sending',
    text,
    ...(content.poll ? { options: content.poll.options, votes: [], marked: [] } : {}),
  });
  if (!post) return false;
  return send(post, content, { link, now });
}

const pause = (ms) => (ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve());

async function roundForTeam(link, { now, pauseMs }) {
  const dayKey = dayKeyFromDate(now);
  const time = timeKeyFromDate(now);
  for (const subject of subjects.LIST) {
    const window = subject.window(link.groupPosts, dayKey);
    if (!window) continue;
    if (subject.code === 'tarefas') {
      // As enquetes saem depois do resumo da manhã (mesmo vazio).
      if (!(await GroupPost.exists({ key: keyOf(link.team, 'manha', dayKey) }))) continue;
      const people = (link.members || []).map((m) => m.user);
      for (const person of people) {
        // O grupo pode ter caído (ou o disjuntor aberto) no meio do pacote.
        const fresh = await WhatsappLink.findById(link._id).lean();
        if (!fresh || statusOf(fresh) !== 'connected') return;
        const sent = await handleUnit({ link, subject, window, dayKey, time, now, person });
        if (sent) await pause(pauseMs);
      }
      continue;
    }
    const sent = await handleUnit({ link, subject, window, dayKey, time, now });
    if (sent && subject.package) await pause(pauseMs);
  }
}

async function runRound({ now = new Date(), pauseMs = PACKAGE_PAUSE_MS } = {}) {
  if (!whatsappConfig()) return;
  const links = await WhatsappLink.find({ groupJid: { $nin: ['', null] }, 'groupPosts.enabled': true }).lean();
  for (const link of links) {
    if (statusOf(link) !== 'connected') continue;
    try {
      await roundForTeam(link, { now, pauseMs });
    } catch (err) {
      console.error(`[whatsapp] rodada do resumo no grupo falhou (${err.code || err.name || 'erro'}):`, err.message);
    }
  }
}

module.exports = { runRound, build, FAILURES_TO_TRIP };
