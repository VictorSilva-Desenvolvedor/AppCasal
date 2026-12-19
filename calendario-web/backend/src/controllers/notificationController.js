const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const NotificationJob = require('../models/NotificationJob');
const { answerNotice } = require('../services/notify/answer');
const { reportEvent } = require('../services/notify/marks');

const FEED_PAGE = 30;
const SENT = ['sent', 'answered'];

async function list(req, res) {
  const limit = Number(req.query.limit) || 50;
  const notifications = await Notification.find({ recipient: req.userId })
    .sort({ createdAt: -1 })
    .limit(limit);
  res.json(notifications);
}

// Não lidos: o histórico antigo sem "lido" mais os avisos da fila ainda não vistos.
// Ids do histórico antigo que já aparecem pela linha da fila (aviso ao parceiro
// que saiu pelo tipo provisório E.direto, até catalogo-completo): contados e
// listados uma vez só, pela fila.
function linkedToSent(userId) {
  return NotificationJob.distinct('notification', { user: userId, status: { $in: SENT }, notification: { $ne: null } });
}

async function unreadCount(req, res) {
  const linked = await linkedToSent(req.userId);
  const [history, queue] = await Promise.all([
    Notification.countDocuments({ recipient: req.userId, read: false, _id: { $nin: linked } }),
    NotificationJob.countDocuments({ user: req.userId, status: { $in: SENT }, seenAt: null }),
  ]);
  res.json({ count: history + queue });
}

// Cursor "<ISO>|<id>": o feed é ordenado por (hora, id) decrescente, nos dois
// registros, então a página seguinte pega o que vem estritamente depois.
function parseCursor(raw) {
  if (!raw) return null;
  const [iso, id] = String(raw).split('|');
  const at = new Date(iso);
  if (Number.isNaN(at.getTime()) || !mongoose.isValidObjectId(id)) return undefined;
  return { at, id: new mongoose.Types.ObjectId(id) };
}

function beforeCursor(field, cursor) {
  if (!cursor) return {};
  return { $or: [{ [field]: { $lt: cursor.at } }, { [field]: cursor.at, _id: { $lt: cursor.id } }] };
}

// GET /api/notifications/feed?before=<cursor>: a lista do sino. Os avisos
// enviados à pessoa pela fila e o histórico antigo, do mais novo para o mais
// antigo, 30 por vez. Aviso do parceiro que está nos dois aparece uma vez (a
// linha da fila).
async function feed(req, res) {
  const cursor = parseCursor(req.query.before);
  if (cursor === undefined) return res.status(400).json({ message: 'Cursor inválido' });

  const linked = await linkedToSent(req.userId);
  const [jobs, history] = await Promise.all([
    NotificationJob.find({ user: req.userId, status: { $in: SENT }, ...beforeCursor('sentAt', cursor) })
      .sort({ sentAt: -1, _id: -1 })
      .limit(FEED_PAGE + 1)
      .lean(),
    Notification.find({ recipient: req.userId, _id: { $nin: linked }, ...beforeCursor('createdAt', cursor) })
      .sort({ createdAt: -1, _id: -1 })
      .limit(FEED_PAGE + 1)
      .lean(),
  ]);

  const rows = [
    ...jobs.map((j) => ({
      id: String(j._id),
      source: 'queue',
      type: j.type,
      title: j.title,
      body: j.body,
      link: j.link || '',
      at: j.sentAt,
      read: Boolean(j.seenAt),
    })),
    ...history.map((n) => ({
      id: String(n._id),
      source: 'history',
      type: n.category,
      title: n.title,
      body: n.body,
      link: n.link || '',
      at: n.createdAt,
      read: n.read,
    })),
  ].sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0));

  const items = rows.slice(0, FEED_PAGE);
  const hasMore = rows.length > FEED_PAGE;
  const last = items[items.length - 1];
  res.json({
    items,
    hasMore,
    nextCursor: hasMore ? `${new Date(last.at).toISOString()}|${last.id}` : null,
  });
}

// Abrir o sino marca os avisos da fila como vistos.
async function markFeedSeen(req, res) {
  await NotificationJob.updateMany(
    { user: req.userId, status: { $in: SENT }, seenAt: null },
    { $set: { seenAt: new Date() } }
  );
  res.status(204).send();
}

async function markRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.userId },
    { read: true, readAt: new Date() },
    { new: true }
  );
  if (!notification) return res.status(404).json({ message: 'Notificação não encontrada' });

  res.json(notification);
}

async function markAllRead(req, res) {
  await Notification.updateMany(
    { recipient: req.userId, read: false },
    { read: true, readAt: new Date() }
  );
  await NotificationJob.updateMany(
    { user: req.userId, status: { $in: SENT }, seenAt: null },
    { $set: { seenAt: new Date() } }
  );
  res.status(204).send();
}

// POST /api/notifications/:id/action { action, text? }: um botão tocado no
// aviso (botoes-no-aviso). Responde { status, action, message }; nos erros,
// { code, message } para o aparelho mostrar a frase.
async function action(req, res) {
  try {
    const result = await answerNotice({
      userId: req.userId,
      jobId: req.params.id,
      action: req.body?.action,
      text: req.body?.text,
      at: req.body?.at,
    });
    res.json(result);
  } catch (err) {
    if (!err.code || !err.status) throw err;
    res.status(err.status).json({ code: err.code, message: err.message });
  }
}

// POST /api/notifications/:id/event { event, at?, from? } (medir-avisos): o
// aparelho relata que o aviso foi mostrado ('shown'), tocado ('opened') ou
// dispensado ('dismissed'). Repetir responde igual, sem mudar a marca.
async function event(req, res) {
  try {
    res.json(await reportEvent({ userId: req.userId, jobId: req.params.id, event: req.body?.event, at: req.body?.at, from: req.body?.from }));
  } catch (err) {
    if (!err.code || !err.status) throw err;
    res.status(err.status).json({ code: err.code, message: err.message });
  }
}

module.exports = { event, action, list, unreadCount, markRead, markAllRead, feed, markFeedSeen };
