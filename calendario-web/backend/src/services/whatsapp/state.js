// As mudanças de estado da ligação do WhatsApp (whatsapp-na-vps), num lugar
// só: o que a Evolution avisa (rota dos avisos), o que a rodada de sinal
// descobre (health.js) e o que o dono liga à mão ("só app").
const WhatsappLink = require('../../models/WhatsappLink');
const WhatsappLog = require('../../models/WhatsappLog');

// Motivos com que a Evolution não tenta reconectar: o número caiu de vez
// (401 desconectado no celular, 403 proibido, 402 e 406).
const PERMANENT_REASONS = new Set([401, 402, 403, 406]);

function linkFor(team) {
  return WhatsappLink.findOneAndUpdate({ team }, { $setOnInsert: { team } }, { upsert: true, returnDocument: 'after' });
}

async function log(team, kind, startedAt, { endedAt = null, reason = '' } = {}) {
  await WhatsappLog.create({ team, kind, startedAt, endedAt, reason });
}

// Liga ou desliga o "só app". `mode`: 'auto' (o número caiu de vez; o sinal
// voltando desliga) ou 'forced' (à mão; só à mão desliga).
async function setAppOnly(team, { mode, on, now = new Date(), reason = '' }) {
  const field = mode === 'forced' ? 'appOnlyForced' : 'appOnlyAuto';
  const link = await linkFor(team);
  if (Boolean(link[field]) === Boolean(on)) return link;
  const wasOn = link.appOnlyAuto || link.appOnlyForced;
  link[field] = Boolean(on);
  const isOn = link.appOnlyAuto || link.appOnlyForced;
  if (!wasOn && isOn) link.appOnlySince = now;
  if (wasOn && !isOn) link.appOnlySince = null;
  await link.save();
  if (wasOn !== isOn) await log(team, isOn ? 'app-only-on' : 'app-only-off', now, { reason: reason || mode });
  return link;
}

// O que a Evolution avisou sobre a ligação.
async function applyConnection(team, { state, statusReason = null, phone = '' }, now = new Date()) {
  const link = await linkFor(team);
  if (link.state !== state) {
    link.state = state;
    link.stateSince = now;
  }
  if (statusReason !== null) link.lastStatusReason = statusReason;
  if (phone) link.phone = phone;
  if (state === 'connected') link.lastSignalAt = now;
  // Queda só conta se a ligação já funcionou alguma vez.
  if (state === 'disconnected' && !link.outageStartedAt && link.lastSignalAt) link.outageStartedAt = now;
  await link.save();
  if (state === 'disconnected' && PERMANENT_REASONS.has(statusReason)) {
    return setAppOnly(team, { mode: 'auto', on: true, now, reason: statusReason === 401 ? 'desconectado' : 'restrito' });
  }
  return link;
}

async function recordSignal(team, now = new Date()) {
  await WhatsappLink.updateOne({ team }, { $set: { lastSignalAt: now }, $setOnInsert: { team } }, { upsert: true });
}

module.exports = { applyConnection, recordSignal, setAppOnly, log, linkFor, PERMANENT_REASONS };
