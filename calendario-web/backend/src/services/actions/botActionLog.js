const BotAction = require('../../models/BotAction');
const { isBot } = require('./actor');

function snapshot(doc) {
  if (!doc) return null;
  return typeof doc.toObject === 'function' ? doc.toObject({ depopulate: true }) : doc;
}

// Grava o BotAction só quando quem age é o robô. Para o app devolve null.
async function recordBotAction(actor, { kind, itemType, item, before = null, needsReview = false }) {
  if (!isBot(actor)) return null;
  return BotAction.create({
    team: actor.team,
    message: actor.botMessage || null,
    requestedBy: actor.userId,
    kind,
    itemType,
    itemId: item._id,
    before,
    after: snapshot(item),
    needsReview,
  });
}

module.exports = { recordBotAction, snapshot };
