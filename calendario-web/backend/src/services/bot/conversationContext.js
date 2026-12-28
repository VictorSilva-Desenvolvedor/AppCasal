// O contexto de conversa do robô autônomo (robo-autonomo), lido do banco:
// - as últimas mensagens do casal com o robô (das pessoas e do robô), com o que
//   o robô respondeu e fez em cada uma;
// - a mensagem marcada (`replyTo`), de quem for, com as ações dela;
// - as mensagens seguidas da mesma pessoa, em pouco tempo (um pedido em
//   pedaços);
// - a memória do casal (BotMemory).
// As mensagens ganham ids curtos M1…, e as ações, A1… (a tradução fica em
// `refs.messages` e `refs.actions`). O item de uma ação que não está no
// contexto (um ganho lançado, um compromisso longe) entra nele, para a IA
// poder corrigi-lo. Nada aqui chama a IA nem grava.
const mongoose = require('mongoose');
const BotMessage = require('../../models/BotMessage');
const BotAction = require('../../models/BotAction');
const BotPending = require('../../models/BotPending');
const BotMemory = require('../../models/BotMemory');
const Habit = require('../../models/Habit');
const FinanceEntry = require('../../models/FinanceEntry');
const Event = require('../../models/Event');
const { dayKeyFromDate, timeKeyFromDate } = require('../../utils/dayKey');
const { eventDayKey } = require('../../utils/recurrence');
const { registerFound } = require('./tools');

// Quantas mensagens da conversa entram (decisão do plano: ~12).
const RECENT = 12;
// Mensagens seguidas da mesma pessoa: cada uma até 3 minutos depois da outra.
const BURST_GAP_MS = 3 * 60 * 1000;
// Anotações da memória que entram no contexto (as mais novas).
const MEMORY_IN_CONTEXT = 40;
const MAX_TEXT = 300;

function clip(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length > MAX_TEXT ? `${t.slice(0, MAX_TEXT - 1)}…` : t;
}

function atLabel(date, now) {
  const day = dayKeyFromDate(date);
  const time = timeKeyFromDate(date);
  if (day === dayKeyFromDate(now)) return `hoje ${time}`;
  return `${day.slice(8, 10)}/${day.slice(5, 7)} ${time}`;
}

function shortIdOf(refs, model, dbId) {
  const id = String(dbId);
  for (const [short, ref] of Object.entries(refs.items || {})) if (ref.model === model && ref.id === id) return short;
  return null;
}

// O id curto do item de uma ação; o lançamento ou o compromisso que não está
// no contexto entra nele.
async function itemOf(action, { refs, context }) {
  const model = action.itemType;
  const known = shortIdOf(refs, model === 'HabitCheckin' ? 'Habit' : model, model === 'HabitCheckin' && action.after ? action.after.habit : action.itemId);
  if (known || action.undoneAt) return known;
  if (model === 'FinanceEntry') {
    const f = await FinanceEntry.findOne({ _id: action.itemId, team: action.team }).select('description date paidBy type').lean();
    if (!f) return null;
    return registerFound(
      'finance',
      { dbId: String(f._id), description: f.description, day: f.date.toISOString().slice(0, 10), person: refs.byUser[String(f.paidBy)] || null },
      { context, refs }
    );
  }
  if (model === 'Event') {
    const e = await Event.findOne({ _id: action.itemId, team: action.team }).select('title date time recurrenceRule').lean();
    if (!e) return null;
    return registerFound(
      'events',
      { dbId: String(e._id), title: e.title, day: eventDayKey(e.date), time: e.time || '', recurring: (e.recurrenceRule?.frequency || 'none') !== 'none' },
      { context, refs }
    );
  }
  return null;
}

function titleOf(action, habitNames) {
  const after = action.after || {};
  return after.title || after.name || after.description || habitNames.get(String(after.habit)) || null;
}

// `msg`: a mensagem atual (fica de fora da conversa). `replyTo`: o id da
// mensagem marcada (BotMessage) ou de uma pergunta (BotPending).
// `quotedPart`: 'bot' (marcou a resposta do robô), 'person' (o texto da
// pessoa) ou null (não se sabe; no app).
async function buildConversation({ team, msg, authorId, replyTo = null, quotedPart = null, refs, context, now = new Date() }) {
  const before = msg ? { $lt: msg.createdAt } : { $lte: now };
  const recent = (
    await BotMessage.find({ team, createdAt: before, ...(msg ? { _id: { $ne: msg._id } } : {}) })
      .sort({ createdAt: -1, _id: -1 })
      .limit(RECENT)
      .populate('author', 'name')
      .lean()
  ).reverse();

  let quotedDoc = null;
  if (replyTo && mongoose.isValidObjectId(replyTo)) {
    quotedDoc = await BotMessage.findOne({ team, $or: [{ _id: replyTo }, { pending: replyTo }] }).lean();
  }

  const docs = [...recent];
  if (quotedDoc && !docs.some((d) => String(d._id) === String(quotedDoc._id))) docs.unshift(quotedDoc);
  const ids = docs.map((d) => d._id);
  const actions = await BotAction.find({ team, message: { $in: ids } }).sort({ createdAt: 1, _id: 1 }).lean();
  const habitIds = actions.filter((a) => a.itemType === 'HabitCheckin' && a.after && a.after.habit).map((a) => a.after.habit);
  const habitNames = new Map((await Habit.find({ _id: { $in: habitIds } }).select('name').lean()).map((h) => [String(h._id), h.name]));
  const open = new Set((await BotPending.find({ team, expiresAt: { $gt: now } }).select('_id').lean()).map((p) => String(p._id)));

  refs.messages = {};
  refs.actions = {};
  let actionCount = 0;
  const view = async (doc, id) => {
    refs.messages[id] = String(doc._id);
    const mine = actions.filter((a) => String(a.message) === String(doc._id));
    const list = [];
    for (const a of mine) {
      actionCount += 1;
      const aid = `A${actionCount}`;
      refs.actions[aid] = String(a._id);
      list.push({
        id: aid,
        kind: a.kind,
        title: titleOf(a, habitNames),
        item: await itemOf(a, { refs, context }),
        undone: Boolean(a.undoneAt),
        review: Boolean(a.needsReview),
      });
    }
    return {
      id,
      who: doc.role === 'bot' ? 'robo' : refs.byUser[String(doc.author && (doc.author._id || doc.author))] || 'alguém',
      at: atLabel(doc.createdAt, now),
      source: doc.source,
      text: clip(doc.text),
      reply: doc.role === 'bot' ? null : doc.reply ? clip(doc.reply) : null,
      question: doc.question || null,
      questionOpen: Boolean(doc.pending && open.has(String(doc.pending))),
      outcome: doc.outcome,
      undone: Boolean(doc.undoneAt),
      actions: list,
      createdAt: doc.createdAt,
      authorId: doc.author ? String(doc.author._id || doc.author) : null,
    };
  };

  const conversation = [];
  for (const [i, doc] of recent.entries()) conversation.push(await view(doc, `M${i + 1}`));

  let quoted = null;
  if (quotedDoc) {
    const inList = conversation.find((m) => refs.messages[m.id] === String(quotedDoc._id));
    quoted = inList ? { ...inList } : await view(quotedDoc, `M${recent.length + 1}`);
    quoted.part = quotedPart;
  }

  // As mensagens seguidas de quem mandou: do fim da conversa para trás, sem
  // ninguém no meio e com pouco tempo entre uma e outra.
  const burst = [];
  let next = msg ? msg.createdAt : now;
  for (let i = conversation.length - 1; i >= 0; i -= 1) {
    const m = conversation[i];
    if (m.who === 'robo') continue;
    if (m.authorId !== String(authorId) || next - m.createdAt > BURST_GAP_MS) break;
    burst.unshift(m.id);
    next = m.createdAt;
  }

  const memory = (await BotMemory.find({ team }).sort({ createdAt: -1 }).limit(MEMORY_IN_CONTEXT).lean())
    .reverse()
    .map((n, i) => ({ id: `N${i + 1}`, text: n.text }));

  const strip = ({ createdAt, authorId: _a, ...rest }) => rest;
  return {
    conversation: conversation.map(strip),
    quoted: quoted ? strip(quoted) : null,
    burst,
    memory,
    // Para as regras do grupo (falar só quando é com o robô).
    last: conversation.length ? conversation[conversation.length - 1] : null,
  };
}

module.exports = { buildConversation, RECENT, BURST_GAP_MS };
