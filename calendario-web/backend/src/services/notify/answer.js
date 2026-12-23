// Resposta a um botão do aviso (botoes-no-aviso): o que a rota
// POST /api/notifications/:id/action faz. O `:id` é o aviso da fila
// (NotificationJob), não o histórico do sino.
//
// Genérica: confere o aviso, chama o tipo (catalog: onAction) e marca o aviso
// como respondido. Repetir o mesmo botão devolve a mesma resposta, sem fazer
// nada de novo. O "Adiar 1h" é daqui, igual para todos os tipos.
const mongoose = require('mongoose');
const NotificationJob = require('../../models/NotificationJob');
const Settings = require('../../models/Settings');
const catalog = require('./catalog');
const { makeActor } = require('../actions/actor');
const { deviceTime } = require('./marks');

const MAX_REPLY = 1000;
// Só abre o item no aparelho; não passa pelo servidor.
const LOCAL_ONLY = ['open'];

function answerError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

const notFound = () => answerError(404, 'NOT_FOUND', 'Aviso não encontrado.');
const gone = () => answerError(410, 'NOTICE_GONE', 'Esse aviso não vale mais.');
const badAction = () => answerError(400, 'BAD_ACTION', 'Esse aviso não tem esse botão.');
const snoozeRefused = (message) => answerError(409, 'SNOOZE_REFUSED', message);

// Pela fila na hora do uso: queue -> catalog -> types seria circular se um
// tipo usasse este módulo.
const queue = () => require('./queue');

// O mesmo aviso volta dali a uma hora, com a mesma etiqueta (substitui o de
// agora na tela) e o mesmo item. A chave nasce da chave do aviso: tocar duas
// vezes agenda um só.
async function snooze(def, job, now) {
  if (!catalog.canSnooze(def, job, now)) {
    const message = (job.snoozeCount || 0) >= catalog.MAX_SNOOZES ? 'Já foi adiado três vezes.' : 'Não dá mais para adiar.';
    throw snoozeRefused(message);
  }
  const sendAt = new Date(now.getTime() + catalog.SNOOZE_MS);
  const settings = await Settings.findOne({ user: job.user }).lean();
  if (queue().isQuiet(sendAt, settings)) throw snoozeRefused('Daqui a 1 hora já é horário de silêncio.');

  const limit = new Date(def.snoozeUntil(job)).getTime();
  await queue().schedule({
    team: job.team,
    user: job.user,
    type: job.type,
    key: `${job.key}:adiar`,
    itemType: job.itemType,
    itemId: job.itemId,
    basis: job.basis,
    day: job.day,
    sendAt,
    expiresAt: new Date(Math.min(sendAt.getTime() + def.validityMs, limit)),
    tag: job.tag,
    link: job.link,
    snoozeCount: (job.snoozeCount || 0) + 1,
  });
  return 'Volto a avisar em 1 hora.';
}

async function runAction(def, job, item, action, text, actor, now) {
  if (action === 'snooze') return snooze(def, job, now);
  if (action === 'done' && def.isDone && item && (await def.isDone(item, job))) return 'Já estava feito.';
  // 'done:<id>' e 'plus1:<id>' (23/12/2026): o nome escolhe a ação, o id vai junto.
  const { name, arg } = catalog.parseAction(action);
  const handler = def.onAction && def.onAction[name];
  if (!handler) throw badAction();
  const result = await handler({ job, item, actor, text, now, arg });
  return (result && result.message) || 'Feito.';
}

// Marcado um item de um aviso de lista: se sobrou item, o aviso volta em
// silêncio só com o que falta (na próxima rodada do relógio, depois de o
// aparelho tirar o de agora). Mesma etiqueta: substitui na tela.
async function followUp(def, job, now) {
  if (!def.followUp || !def.load) return;
  const item = await def.load(job);
  if (!item || (def.isDone && (await def.isDone(item, job)))) return;
  if (job.expiresAt.getTime() <= now.getTime() + 60 * 1000) return;
  await queue().schedule({
    team: job.team,
    user: job.user,
    type: job.type,
    key: `${job.key}:resto`,
    itemType: job.itemType,
    itemId: job.itemId,
    basis: job.basis,
    day: job.day,
    sendAt: now,
    expiresAt: job.expiresAt,
    tag: job.tag,
    link: job.link,
    snoozeCount: job.snoozeCount || 0,
    followUp: true,
  });
}

// Devolve { status: 'answered', action, message }. Lança erro com
// { status, code, message } (404, 410, 400, 409).
// `at`: a hora do toque que o aparelho mandou (medir-avisos). Sem internet,
// o pedido chega minutos depois; vale a hora do toque para a validade, para
// a hora da resposta e para o "feito em até 30 minutos".
async function answerNotice({ userId, jobId, action, text, at, now: serverNow = new Date() }) {
  if (!mongoose.isValidObjectId(jobId)) throw notFound();
  const job = await NotificationJob.findOne({ _id: jobId, user: userId });
  if (!job) throw notFound();
  const now = job.sentAt ? deviceTime(at, job.sentAt, serverNow) : serverNow;

  if (job.status === 'answered') {
    if (job.answerAction === action) return { status: 'answered', action, message: job.answerMessage };
    throw gone();
  }
  if (job.status !== 'sent' || job.expiresAt.getTime() <= now.getTime()) throw gone();
  if (typeof action !== 'string' || LOCAL_ONLY.includes(action) || !job.actions.includes(action)) throw badAction();

  let reply = '';
  if (action === 'reply') {
    reply = String(text || '').trim().slice(0, MAX_REPLY);
    if (!reply) throw answerError(400, 'EMPTY_REPLY', 'Escreva a resposta.');
  }

  const def = catalog.getType(job.type);
  if (!def) throw gone();
  let item = null;
  if (def.load) {
    item = await def.load(job);
    if (!item) throw gone();
  }

  const actor = { ...makeActor({ userId, team: job.team, source: 'app' }), at: now };
  const message = await runAction(def, job, item, action, reply, actor, now);

  await NotificationJob.updateOne(
    { _id: job._id, status: 'sent' },
    { $set: { status: 'answered', answeredAt: now, answerAction: action, answerText: reply, answerMessage: message } }
  );
  if (catalog.parseAction(action).arg) {
    await followUp(def, job, now).catch((err) => console.error('[avisos] a volta do aviso de lista falhou:', err.message));
  }
  return { status: 'answered', action, message };
}

module.exports = { answerNotice };
