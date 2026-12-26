const WatchlistItem = require('../../models/WatchlistItem');
const { logActivity } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');

// Marcar filme, série ou jogo como visto (acoes-completas). Mesmo efeito da
// tela ao arrastar para "Visto" (watchlistItemController.update): histórico,
// "filme visto" no agrupado do par e o aviso da nota no dia seguinte.
async function markWatched(actor, { itemId } = {}) {
  const item = require('mongoose').isValidObjectId(itemId) ? await WatchlistItem.findById(itemId) : null;
  if (!item || String(item.team) !== actor.team) throw actionError(404, 'Item não encontrado');
  if (item.status === 'visto_ouvido') throw actionError(400, `${item.title} já está como visto`);

  const before = { status: item.status };
  item.status = 'visto_ouvido';
  await item.save();

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'watchlist',
    item,
    itemTitle: item.title,
    details: 'Marcado como visto/jogado',
    team: actor.team,
  });
  await partnerDid({ actorId: actor.userId, kind: 'watchlist-watched', name: item.title, itemType: 'WatchlistItem', itemId: item._id, link: '/app/watchlist' });
  await require('../notify/sources/leisure')
    .watchedNow(item)
    .catch((err) => console.error('Falha ao agendar o aviso de nota:', err.message));

  const botAction = await recordBotAction(actor, { kind: 'markWatched', itemType: 'WatchlistItem', item, before });
  await announceItemChanged(actor, { itemType: 'WatchlistItem', itemId: item._id, change: 'updated' });
  return { item, botAction };
}

module.exports = { markWatched };
