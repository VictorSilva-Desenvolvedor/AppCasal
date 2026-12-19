// Marcas de medição de cada aviso (medir-avisos). Cada marca é gravada uma
// vez só: repetir (relato atrasado ou em dobro) não muda a hora da primeira.
const mongoose = require('mongoose');
const NotificationJob = require('../../models/NotificationJob');
const User = require('../../models/User');
const DeviceToken = require('../../models/DeviceToken');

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

// "Feito em até 30 minutos": a pessoa concluiu o item às `at` (a hora do
// toque, quando veio de um botão). Marca os avisos dela sobre o item enviados
// na meia hora antes. `items`: [{ itemType, itemId }]; `periods`: [{ day,
// period }] para os avisos que abrem e fecham o período das tarefas.
const DONE_WINDOW_MS = 30 * 60 * 1000;
const PERIOD_TYPES = ['C.abre-periodo', 'C.fecha-periodo'];
async function markDoneAfter({ user, at = new Date(), items = [], periods = [] }) {
  const or = [
    ...items.filter((i) => i && i.itemType && i.itemId).map((i) => ({ itemType: i.itemType, itemId: i.itemId })),
    ...periods.map(({ day, period }) => ({ key: { $in: PERIOD_TYPES.map((t) => [t, user, day, period].join(':')) } })),
  ];
  if (!or.length) return 0;
  const res = await NotificationJob.updateMany(
    { user, sentAt: { $gte: new Date(at.getTime() - DONE_WINDOW_MS), $lte: at }, doneAfterAt: null, $or: or },
    { $set: { doneAfterAt: at } }
  );
  return res.modifiedCount;
}

// Pelas ações: a medição nunca derruba o que já foi feito.
async function safeMarkDoneAfter(params) {
  try {
    return await markDoneAfter(params);
  } catch (err) {
    console.error('Falha ao marcar "feito depois":', err.message);
    return 0;
  }
}

// ---------------------------------------------------------------------------
// "Abriu o app logo depois"

const SEEN_EVERY_MS = 60 * 1000;
const APP_OPENED_WINDOW_MS = 10 * 60 * 1000;
// Visto há menos que isso na hora do envio: o aviso chegou com o app aberto.
const APP_OPEN_MS = 2 * 60 * 1000;
// Versão do app Android que relata "mostrado" e "dispensado".
const SHOWN_VERSION = 3;

// O app estava na tela da pessoa agora. Grava o "visto por último" no máximo
// uma vez por minuto e marca os avisos dos últimos 10 minutos (os que não
// chegaram com o app aberto). Devolve true se gravou.
async function appSeen(userId, now = new Date()) {
  const res = await User.updateOne(
    { _id: userId, $or: [{ lastSeenAt: null }, { lastSeenAt: { $lte: new Date(now.getTime() - SEEN_EVERY_MS) } }] },
    { $set: { lastSeenAt: now } }
  );
  if (res.modifiedCount !== 1) return false;
  await NotificationJob.updateMany(
    { user: userId, sentAt: { $gte: new Date(now.getTime() - APP_OPENED_WINDOW_MS), $lte: now }, appOpenedAt: null, withAppOpen: false },
    { $set: { appOpenedAt: now } }
  );
  return true;
}

// O que o envio grava para a medição: o aviso é medido, chegou com o app
// aberto?, e algum aparelho da pessoa relata "mostrado"?
async function sendMarks(userId, now = new Date()) {
  const [user, modern] = await Promise.all([
    User.findById(userId).select('lastSeenAt').lean(),
    DeviceToken.exists({ user: userId, appVersion: { $gte: SHOWN_VERSION } }),
  ]);
  const seen = user && user.lastSeenAt ? new Date(user.lastSeenAt).getTime() : null;
  return {
    tracked: true,
    withAppOpen: seen !== null && now.getTime() - seen <= APP_OPEN_MS && seen <= now.getTime(),
    canReportShown: Boolean(modern),
  };
}

module.exports = { SHOWN_VERSION, APP_OPENED_WINDOW_MS, appSeen, sendMarks, FIELDS, DEVICE_EVENTS, SOURCES, DONE_WINDOW_MS, mark, deviceTime, reportEvent, markDoneAfter, safeMarkDoneAfter };
