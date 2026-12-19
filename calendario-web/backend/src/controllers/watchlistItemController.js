const WatchlistItem = require('../models/WatchlistItem');
const WatchlistRating = require('../models/WatchlistRating');
const { searchPoster, getDetails } = require('../services/posterSearch');
const { partnerDid } = require('../services/notify/partnerActivity');
const { logActivity } = require('../services/activityLogger');
const { saveWatchlistItem } = require('../services/actions/saveWatchlistItem');
const { appActor } = require('../services/actions/actor');

const POPULATE = { path: 'creator', select: 'name' };
const TYPES = ['filme', 'serie', 'jogo'];

async function list(req, res) {
  const { type, status } = req.query;
  const filter = { team: req.userTeam };
  if (type) filter.type = type;
  if (status) filter.status = status;

  const items = await WatchlistItem.find(filter).populate(POPULATE).sort({ createdAt: -1 });
  res.json(items);
}

// Pedido sem capa (a tela enxuta manda só título e tipo): o servidor completa
// capa e dados pela mesma busca da ação do robô, esperando no máximo o limite
// dela. Sem resposta, o item fica só com o título.
async function create(req, res) {
  const body = req.body || {};
  const lookup = !body.posterUrl;
  const { item, enrichment } = await saveWatchlistItem(appActor(req), body, { lookup });
  const enriched = lookup ? await enrichment : null;
  if (enriched) {
    res.status(201).json(await enriched.populate(POPULATE));
    return;
  }
  res.status(201).json(item);
}

async function update(req, res) {
  const { title, type, status, note, posterUrl, genres, director, duration, rating, synopsis } = req.body;
  const changes = {};
  if (title !== undefined) changes.title = title;
  if (type !== undefined) changes.type = type;
  if (status !== undefined) changes.status = status;
  if (note !== undefined) changes.note = note;
  if (posterUrl !== undefined) changes.posterUrl = posterUrl;
  if (genres !== undefined) changes.genres = genres;
  if (director !== undefined) changes.director = director;
  if (duration !== undefined) changes.duration = duration;
  if (rating !== undefined) changes.rating = rating;
  if (synopsis !== undefined) changes.synopsis = synopsis;

  const previous = await WatchlistItem.findById(req.params.id, 'status team');
  if (!previous || String(previous.team) !== req.userTeam) return res.status(404).json({ message: 'Item não encontrado' });

  const item = await WatchlistItem.findByIdAndUpdate(req.params.id, changes, {
    new: true,
    runValidators: true,
  }).populate(POPULATE);

  const justWatched = status === 'visto_ouvido' && previous.status !== 'visto_ouvido';

  await logActivity({
    actor: req.userId,
    action: 'updated',
    module: 'watchlist',
    item,
    itemTitle: item.title,
    details: justWatched ? 'Marcado como visto/jogado' : 'Item da watchlist atualizado',
    team: req.userTeam,
  });

  res.json(item);

  if (justWatched) {
    await partnerDid({ actorId: req.userId, kind: 'watchlist-watched', name: item.title, itemType: 'WatchlistItem', itemId: item._id, link: '/app/watchlist' });
    // "Vocês viram X / qual a sua nota?" no dia seguinte, se ninguém avaliar.
    await require('../services/notify/sources/leisure').watchedNow(item).catch((err) => console.error('Falha ao agendar o aviso de nota:', err.message));
  }
}

async function posterSearchHandler(req, res) {
  const { type, query } = req.query;

  if (!TYPES.includes(type)) {
    return res.status(400).json({ message: 'Tipo inválido' });
  }

  const results = await searchPoster(type, (query || '').trim());
  res.json(results);
}

async function posterDetailsHandler(req, res) {
  const { type, id } = req.query;

  if (!TYPES.includes(type)) {
    return res.status(400).json({ message: 'Tipo inválido' });
  }

  const details = await getDetails(type, id);
  res.json(details || {});
}

async function remove(req, res) {
  const item = await WatchlistItem.findOneAndDelete({ _id: req.params.id, team: req.userTeam });
  if (!item) return res.status(404).json({ message: 'Item não encontrado' });

  // Avaliações órfãs de um item excluído não fazem sentido — remove junto.
  await WatchlistRating.deleteMany({ item: item._id });

  await logActivity({
    actor: req.userId,
    action: 'deleted',
    module: 'watchlist',
    itemTitle: item.title,
    team: req.userTeam,
  });

  res.status(204).send();
}

module.exports = { list, create, update, remove, posterSearchHandler, posterDetailsHandler };
