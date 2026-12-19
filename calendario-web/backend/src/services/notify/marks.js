// Marcas de medição de cada aviso (medir-avisos). Cada marca é gravada uma
// vez só: repetir (relato atrasado ou em dobro) não muda a hora da primeira.
const mongoose = require('mongoose');
const NotificationJob = require('../../models/NotificationJob');

// Código da marca -> campo no NotificationJob.
const FIELDS = {
  shown: 'shownAt',
  opened: 'openedAt',
  dismissed: 'dismissedAt',
  doneAfter: 'doneAfterAt',
  appOpened: 'appOpenedAt',
};
// As marcas que o aparelho relata pela rota.
const DEVICE_EVENTS = ['shown', 'opened', 'dismissed'];
const SOURCES = ['android', 'web'];

// Grava a marca se ainda estiver vazia. `filter` limita (ex.: { user }).
// Devolve true se gravou.
async function mark(jobId, code, at = new Date(), from = null, filter = {}) {
  const field = FIELDS[code];
  if (!field) throw new Error(`marca desconhecida: ${code}`);
  const set = { [field]: at };
  if (from && SOURCES.includes(from)) set.reportedFrom = from;
  const res = await NotificationJob.updateOne({ ...filter, _id: jobId, [field]: null }, { $set: set });
  return res.modifiedCount === 1;
}

// A hora que o aparelho mandou vale se estiver entre o envio e agora (com
// folga de 5 minutos para relógio adiantado); senão, a hora do servidor.
const CLOCK_SLACK_MS = 5 * 60 * 1000;
function deviceTime(raw, sentAt, now) {
  if (!raw) return now;
  const at = new Date(raw);
  if (Number.isNaN(at.getTime())) return now;
  if (at.getTime() < new Date(sentAt).getTime() || at.getTime() > now.getTime() + CLOCK_SLACK_MS) return now;
  return at.getTime() > now.getTime() ? now : at;
}

function reportError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// O relato do aparelho (POST /api/notifications/:id/event). Aceita aviso já
// vencido ou respondido: o relato pode chegar atrasado. Só o destinatário.
// -> { event, recorded }
async function reportEvent({ userId, jobId, event, at, from, now = new Date() }) {
  if (!DEVICE_EVENTS.includes(event)) throw reportError(400, 'BAD_EVENT', 'Relato desconhecido.');
  if (!mongoose.isValidObjectId(jobId)) throw reportError(404, 'NOT_FOUND', 'Aviso não encontrado.');
  const job = await NotificationJob.findOne({ _id: jobId, user: userId, sentAt: { $ne: null } }).select('sentAt').lean();
  if (!job) throw reportError(404, 'NOT_FOUND', 'Aviso não encontrado.');
  const recorded = await mark(job._id, event, deviceTime(at, job.sentAt, now), from, { user: userId });
  return { event, recorded };
}

module.exports = { FIELDS, DEVICE_EVENTS, SOURCES, mark, deviceTime, reportEvent };
