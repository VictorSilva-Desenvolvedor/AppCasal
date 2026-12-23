// A conversa do casal com o robô: a fala iniciada pelo robô (`announce`), a
// leitura em páginas, os itens "confira" e a pergunta em aberto de uma pessoa.
// Nada aqui chama a IA.
const mongoose = require('mongoose');
const BotMessage = require('../../models/BotMessage');
const BotAction = require('../../models/BotAction');
const BotPending = require('../../models/BotPending');
const Habit = require('../../models/Habit');

// O robô fala na conversa sem ter recebido mensagem (palpite gravado de uma
// pergunta vencida; catalogo-completo usa para o resumo da semana).
// A hora da fala é a do relógio do banco (como a das mensagens), para a
// conversa ficar em ordem.
async function announce({ team, text }) {
  return BotMessage.create({ team, role: 'bot', source: 'system', text, outcome: 'done' });
}

const PAGE = 30;
const MAX_PAGE = 100;

function actionView(a) {
  return {
    id: String(a._id),
    messageId: a.message ? String(a.message) : null,
    // Nome do item na hora da ação (a foto `after`); o check-in de hábito não
    // tem nome próprio e ganha o do hábito em toReview.
    title: (a.after && (a.after.title || a.after.name)) || null,
    kind: a.kind,
    itemType: a.itemType,
    itemId: String(a.itemId),
    needsReview: Boolean(a.needsReview),
    undoneAt: a.undoneAt || null,
  };
}

function messageView(m, actions, openPendingIds) {
  return {
    id: String(m._id),
    role: m.role,
    source: m.source,
    clientId: m.clientId || null,
    author: m.author ? { id: String(m.author._id || m.author), name: m.author.name || null } : null,
    text: m.text,
    outcome: m.outcome,
    reason: m.reason,
    reply: m.reply,
    question: m.question,
    pendingId: m.pending ? String(m.pending) : null,
    questionOpen: Boolean(m.pending && openPendingIds.has(String(m.pending))),
    createdAt: m.createdAt,
    undoneAt: m.undoneAt,
    // Falas do grupo do WhatsApp (robo-no-grupo).
    deletedInGroupAt: m.deletedInGroupAt || null,
    editedAt: m.editedAt || null,
    fromAudio: Boolean(m.fromAudio),
    actions: actions.map(actionView),
    // As listas marcáveis das consultas (já relidas em listConversation).
    checklists: (m.result && m.result.checklists) || [],
  };
}

// A conversa em páginas, da mais nova para trás. `before`: id da mensagem mais
// antiga já mostrada. Devolve as mensagens em ordem de envio e `hasMore`.
// Fecha de passagem as perguntas vencidas do casal antes de ler.
async function listConversation({ team, before = null, limit = PAGE, now = new Date() }) {
  const { sweepExpiredPending } = require('./pending');
  await sweepExpiredPending({ team, now });

  const size = Math.min(Math.max(Number(limit) || PAGE, 1), MAX_PAGE);
  const filter = { team };
  if (before && mongoose.isValidObjectId(before)) {
    const anchor = await BotMessage.findOne({ _id: before, team }).select('createdAt');
    if (anchor) {
      filter.$or = [{ createdAt: { $lt: anchor.createdAt } }, { createdAt: anchor.createdAt, _id: { $lt: anchor._id } }];
    }
  }
  const page = await BotMessage.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(size + 1)
    .populate('author', 'name');
  const hasMore = page.length > size;
  const messages = page.slice(0, size).reverse();

  const ids = messages.map((m) => m._id);
  const actions = await BotAction.find({ team, message: { $in: ids } }).sort({ createdAt: 1 });
  const byMessage = new Map();
  for (const a of actions) {
    const key = String(a.message);
    if (!byMessage.has(key)) byMessage.set(key, []);
    byMessage.get(key).push(a);
  }
  const open = await BotPending.find({ team, expiresAt: { $gt: now } }).select('_id');
  const openIds = new Set(open.map((p) => String(p._id)));

  const views = messages.map((m) => messageView(m, byMessage.get(String(m._id)) || [], openIds));
  // As caixinhas mostram o estado de agora (marcado na tela, no aviso ou no grupo).
  const { refreshChecklist } = require('../checklist');
  for (const view of views) {
    if (view.checklists.length) view.checklists = await Promise.all(view.checklists.map((c) => refreshChecklist(team, c)));
  }
  return { messages: views, hasMore };
}

// Os itens "confira" de um casal: quantos são e os mais recentes.
async function toReview({ team, limit = 5 }) {
  const filter = { team, needsReview: true, undoneAt: null };
  const [count, items] = await Promise.all([
    BotAction.countDocuments(filter),
    BotAction.find(filter).sort({ createdAt: -1 }).limit(limit),
  ]);
  const views = items.map(actionView);
  const habitIds = items.filter((a) => a.itemType === 'HabitCheckin' && a.after && a.after.habit).map((a) => a.after.habit);
  if (habitIds.length) {
    const names = new Map((await Habit.find({ _id: { $in: habitIds } }).select('name')).map((h) => [String(h._id), h.name]));
    items.forEach((a, i) => {
      if (!views[i].title && a.after && a.after.habit) views[i].title = names.get(String(a.after.habit)) || null;
    });
  }
  return { count, items: views };
}

// Confirmar um item "confira". Ação de outro casal responde como inexistente.
async function reviewAction({ team, actionId, userId, now = new Date() }) {
  if (!mongoose.isValidObjectId(actionId)) return null;
  const action = await BotAction.findOne({ _id: actionId, team });
  if (!action) return null;
  if (action.needsReview) {
    action.needsReview = false;
    action.reviewedAt = now;
    action.reviewedBy = userId;
    await action.save();
  }
  return actionView(action);
}

// A pergunta em aberto (e ainda válida) de uma pessoa.
async function openPendingFor({ team, userId, now = new Date() }) {
  const p = await BotPending.findOne({ team, user: userId, expiresAt: { $gt: now } });
  return p ? { id: String(p._id), message: String(p.message), question: p.question, expiresAt: p.expiresAt } : null;
}

module.exports = { announce, listConversation, toReview, reviewAction, openPendingFor };
