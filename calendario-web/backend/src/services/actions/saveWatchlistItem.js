const WatchlistItem = require('../../models/WatchlistItem');
const posterSearch = require('../posterSearch');
const { logActivity } = require('../activityLogger');
const { notifyPartner } = require('../notificationService');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { isBot } = require('./actor');

const POPULATE = { path: 'creator', select: 'name' };
const TYPES = ['filme', 'serie', 'jogo'];
// Limite da busca de capa feita pela ação. Estourou, o item fica só com o título.
const POSTER_TIMEOUT_MS = 5000;

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Um item do casal com o mesmo título, sem diferenciar maiúsculas.
function findSameTitle(team, title) {
  return WatchlistItem.findOne({ team, title: { $regex: `^${escapeRegex(String(title).trim())}$`, $options: 'i' } });
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Capa, gêneros, duração e o resto, pelo primeiro resultado da busca. Nunca
// falha: sem chave, sem resposta ou demorando, devolve null.
async function lookupPoster(type, title, timeoutMs) {
  const work = (async () => {
    const results = await posterSearch.searchPoster(type, title);
    const first = results && results[0];
    if (!first) return null;
    const details = (await posterSearch.getDetails(type, first.id)) || {};
    return { posterUrl: first.posterUrl || '', ...details };
  })().catch((err) => {
    console.error('Falha ao buscar capa para o item novo:', err.message);
    return null;
  });
  return withTimeout(work, timeoutMs);
}

async function enrich(item, timeoutMs) {
  const found = await lookupPoster(item.type, item.title, timeoutMs);
  if (!found) return null;
  const changes = {};
  for (const field of ['posterUrl', 'genres', 'director', 'duration', 'rating', 'synopsis']) {
    if (found[field] !== undefined && found[field] !== null && found[field] !== '') changes[field] = found[field];
  }
  if (changes.synopsis) changes.synopsis = String(changes.synopsis).slice(0, 500);
  if (!Object.keys(changes).length) return null;
  return WatchlistItem.findByIdAndUpdate(item._id, changes, { returnDocument: 'after' });
}

// Salvar filme, série ou jogo na watchlist. Mesmas regras da rota POST
// /api/watchlist-items: título e tipo obrigatórios, tipo da lista, campos
// opcionais do formulário, histórico e aviso ao par (só pelo app).
//
// Opções da forma do robô:
// - `skipSameTitle`: título que já existe (sem diferenciar maiúsculas) não cria
//   outro; devolve { created: false, item: o que já existe }.
// - `lookup`: busca a capa e o resto depois de salvar, sem a resposta esperar.
//   `enrichment` é a promessa dessa busca (os testes esperam por ela).
async function saveWatchlistItem(actor, input = {}, { skipSameTitle = false, lookup = false, timeoutMs = POSTER_TIMEOUT_MS } = {}) {
  const { title, type, note, posterUrl, genres, director, duration, rating, synopsis } = input;

  if (!title || !type) throw actionError(400, 'Título e tipo são obrigatórios');
  if (!TYPES.includes(type)) throw actionError(400, 'Tipo inválido');

  if (skipSameTitle) {
    const existing = await findSameTitle(actor.team, title);
    if (existing) return { item: existing, created: false, botAction: null, enrichment: Promise.resolve(null) };
  }

  const item = await WatchlistItem.create({
    title,
    type,
    note: note || '',
    posterUrl: posterUrl || '',
    genres: genres || [],
    director: director || '',
    duration: duration || '',
    rating: rating ?? null,
    synopsis: synopsis || '',
    creator: actor.userId,
    team: actor.team,
  });

  await logActivity({
    actor: actor.userId,
    action: 'created',
    module: 'watchlist',
    item,
    itemTitle: item.title,
    team: actor.team,
  });

  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Novo item na watchlist',
      body: `📺 "${item.title}" foi adicionado à watchlist.`,
      link: '/app/watchlist',
      category: 'watchlist',
    }).catch((err) => console.error('Falha ao notificar item da watchlist:', err.message));
  }

  const botAction = await recordBotAction(actor, { kind: 'saveWatchlistItem', itemType: 'WatchlistItem', item });
  await announceItemChanged(actor, { itemType: 'WatchlistItem', itemId: item._id, change: 'created' });

  const enrichment = lookup ? enrich(item, timeoutMs).catch(() => null) : Promise.resolve(null);
  const populated = await item.populate(POPULATE);
  return { item: populated, created: true, botAction, enrichment };
}

module.exports = { saveWatchlistItem, findSameTitle, POSTER_TIMEOUT_MS, TYPES };
