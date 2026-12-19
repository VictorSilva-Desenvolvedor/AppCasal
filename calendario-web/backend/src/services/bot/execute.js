// Executa uma ação já conferida (validate.js), pela tabela de execução.
// Devolve { status: 'done', action, line, note } ou { status: 'refused', line }.
// Um erro da ação (regra do app, banco) vira uma linha de recusa e não
// derruba as outras ações da mensagem.
const User = require('../../models/User');
const BotAction = require('../../models/BotAction');
const { makeActor } = require('../actions/actor');
const { ACTION_TYPES } = require('./actionTypes');
const { ACTION_TABLE } = require('./actionTable');
const replies = require('./replies');
const { dayKeyFromDate } = require('../../utils/dayKey');

async function namesOf(team) {
  const users = await User.find({ team }).select('name');
  const map = new Map(users.map((u) => [String(u._id), u.name]));
  return (id) => map.get(String(id)) || 'a outra pessoa';
}

function summary(botAction) {
  return {
    id: String(botAction._id),
    kind: botAction.kind,
    itemType: botAction.itemType,
    itemId: String(botAction.itemId),
    needsReview: Boolean(botAction.needsReview),
  };
}

// requesterId: quem pediu (dono da mensagem ou da pergunta).
// confirmedBy: quem respondeu "sim", quando não foi quem pediu.
async function executeAction(action, { team, requesterId, confirmedBy = null, messageId = null, needsReview = false, now = new Date() }) {
  const label = ACTION_TYPES[action.type]?.label || action.type;
  const entry = ACTION_TABLE[action.type];
  if (!entry) return { status: 'refused', line: replies.refusal.notYet(label) };

  const requester = String(requesterId);
  const ctx = { team, requesterId: requester, nameOf: await namesOf(team), today: dayKeyFromDate(now), now };

  if (entry.precheck) {
    const refusal = await entry.precheck(action, ctx);
    if (refusal) return { status: 'refused', line: refusal };
  }

  const actor = makeActor({
    userId: entry.actorUserId ? entry.actorUserId(action) : requester,
    team,
    source: 'bot',
    botMessage: messageId,
  });

  let out;
  try {
    out = await entry.run(actor, action, ctx);
  } catch (err) {
    if (!err.status) console.error(`[robô] falha ao executar ${action.type}:`, err.message);
    return { status: 'refused', line: replies.refusal.failed(label, err.message) };
  }

  // Uma ação do robô pode gravar mais de um registro (rotina "dos dois": uma
  // para cada); todos ficam ligados à mensagem e são desfeitos juntos.
  const stamp = (id) =>
    BotAction.findByIdAndUpdate(id, { requestedBy: requester, confirmedBy: confirmedBy || null, needsReview }, { returnDocument: 'after' });
  const botAction = await stamp(out.botAction._id);
  const more = [];
  for (const extra of out.moreBotActions || []) more.push(summary(await stamp(extra._id)));
  // Gravado com dúvida: avisa quem pediu para conferir (G.confira).
  if (needsReview) {
    await require('../notify/sources/bot')
      .reviewNeeded(botAction, { now })
      .catch((err) => console.error('[robô] falha ao agendar o "confira":', err.message));
  }
  return { status: 'done', action: summary(botAction), more, line: out.line, note: out.note || null };
}

module.exports = { executeAction, summary };
