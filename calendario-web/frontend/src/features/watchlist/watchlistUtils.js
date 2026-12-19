export const STATUS_COLUMNS = [
  { status: 'quero_ver', label: 'Quero ver/jogar' },
  { status: 'em_andamento', label: 'Vendo/Jogando' },
  { status: 'visto_ouvido', label: 'Visto/Jogado' },
];

export const TYPE_META = {
  filme: { label: 'Filme', emoji: '🎬', icon: 'film', colorVar: '--watch-terracota' },
  serie: { label: 'Série', emoji: '📺', icon: 'tv', colorVar: '--watch-petroleo' },
  jogo: { label: 'Jogo', emoji: '🎮', icon: 'gamepad', colorVar: '--watch-rosa' },
};

export const DIRECTOR_LABEL = { filme: 'Direção', serie: 'Criação', jogo: 'Desenvolvedora' };
export const RATING_SCALE = { filme: 10, serie: 10, jogo: 5 };
export const RATING_SOURCE = { filme: 'TMDB', serie: 'TMDB', jogo: 'RAWG' };

function ratingUserId(rating) {
  return rating.user?._id ?? rating.user;
}

export function groupRatingsByItem(ratings) {
  const map = new Map();
  ratings.forEach((rating) => {
    const itemId = rating.item?._id ?? rating.item;
    if (!map.has(itemId)) map.set(itemId, []);
    map.get(itemId).push(rating);
  });
  return map;
}

export function ratingByUser(itemRatings, userId) {
  return itemRatings.find((r) => ratingUserId(r) === userId) || null;
}

// "Totalmente avaliado" = os dois usuários do app já deram sua nota nesse item
// — é essa transição (false -> true) que dispara o coração/confete no card.
export function isFullyRated(itemRatings, users) {
  if (!users.length) return false;
  return users.every((u) => itemRatings.some((r) => ratingUserId(r) === u._id));
}

export function initialOf(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

// Lista enxuta: as três seções, na ordem da tela. Os estados do banco não
// mudam; só a forma de mostrar.
export const SECTIONS = [
  { key: 'paraVer', status: 'quero_ver', label: 'Para ver' },
  { key: 'vendo', status: 'em_andamento', label: 'Vendo' },
  { key: 'vistos', status: 'visto_ouvido', label: 'Vistos' },
];

function sectionKeyOf(status) {
  return SECTIONS.find((s) => s.status === status)?.key || 'paraVer';
}

function newestFirst(a, b) {
  return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
}

// Item visto e sem a nota de quem está usando a tela.
export function needsMyRating(item, itemRatings, userId) {
  if (!userId || item?.status !== 'visto_ouvido') return false;
  return !ratingByUser(itemRatings || [], userId);
}

export function filterByType(items, type) {
  return type ? items.filter((i) => i.type === type) : items;
}

// { paraVer, vendo, vistos }. Mais recentes primeiro; em "Vistos", os que
// faltam a minha nota vêm antes.
export function groupIntoSections(items, ratingsByItem, userId) {
  const sections = { paraVer: [], vendo: [], vistos: [] };
  items.forEach((i) => sections[sectionKeyOf(i.status)].push(i));
  sections.paraVer.sort(newestFirst);
  sections.vendo.sort(newestFirst);
  const pending = (i) => (needsMyRating(i, ratingsByItem.get(i._id), userId) ? 0 : 1);
  sections.vistos.sort((a, b) => pending(a) - pending(b) || newestFirst(a, b));
  return sections;
}

// Ação de um toque: 'start' (começar) ou 'watched' (marcar como visto).
// Devolve o estado novo ou null quando a ação não vale para o estado atual.
export function nextStatus(status, action) {
  if (action === 'start') return status === 'quero_ver' ? 'em_andamento' : null;
  if (action === 'watched') return status === 'quero_ver' || status === 'em_andamento' ? 'visto_ouvido' : null;
  return null;
}

// Item do endereço do aviso (`?item=<id>`): seção, item e se falta a minha
// nota. Identificador desconhecido devolve null.
export function locateItem(items, id, ratingsByItem, userId) {
  if (!id) return null;
  const found = items.find((i) => String(i._id) === String(id));
  if (!found) return null;
  return {
    section: sectionKeyOf(found.status),
    item: found,
    needsRating: needsMyRating(found, ratingsByItem.get(found._id), userId),
  };
}
