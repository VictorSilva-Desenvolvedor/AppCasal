// Consulta da watchlist (consultas-do-robo): o que falta ver (`quero_ver`),
// separado por tipo, os mais novos primeiro. É dos dois: igual no grupo.
const WatchlistItem = require('../../../models/WatchlistItem');

const TYPES = ['filme', 'serie', 'jogo'];

async function queryWatchlist({ team }) {
  const items = await WatchlistItem.find({ team, status: 'quero_ver' }).sort({ createdAt: -1, _id: -1 }).select('title type');
  const groups = TYPES.map((type) => ({ type, titles: items.filter((i) => i.type === type).map((i) => i.title) })).filter(
    (g) => g.titles.length
  );
  return { groups, total: items.length };
}

module.exports = { queryWatchlist };
