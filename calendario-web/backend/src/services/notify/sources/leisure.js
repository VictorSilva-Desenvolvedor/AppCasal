// Família F: lazer (catalogo-completo). Chega em silêncio, prioridade mais
// baixa.
//
// - F.sugestao: sexta e sábado, 19h (em dia parado, qualquer dia, pelo
//   planner). Só sem compromisso com hora depois das 18h. O mesmo item não
//   volta em 30 dias
// - F.falta-nota: 1 hora depois da nota do par num item visto, se a sua não
//   existe
// - F.notas-dos-dois: a segunda nota chega; vai para quem avaliou primeiro
// - F.visto-sem-nota: 20h do dia seguinte a marcar "visto", sem nenhuma nota.
//   Não há data de "visto": é agendado na troca de status
// - F.em-andamento: item "em andamento" sem mudança há 14 dias (rodízio lento)
const WatchlistItem = require('../../../models/WatchlistItem');
const WatchlistRating = require('../../../models/WatchlistRating');
const NotificationJob = require('../../../models/NotificationJob');
const User = require('../../../models/User');
const { PRIORITY, defineType } = require('../catalog');
const { addDaysToKey, dayOfWeekFromKey, daysBetweenKeys, dayKeyFromDate, zonedDateTime } = require('../../../utils/dayKey');
const { occursOn } = require('../../../utils/recurrence');
const { TIMES } = require('../timetable');
const { MONTHS } = require('../wording');

const HOUR = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR;
const LINK = (item) => `/app/watchlist?item=${item._id}`;
const FRIDAY = 5;
const SATURDAY = 6;
const NO_REPEAT_DAYS = 30;
const STALE_DAYS = 14;
const NIGHT_FROM = '18:00';

const nameOf = async (id) => (await User.findById(id, 'name'))?.name || 'Seu par';

// Compromisso com hora depois das 18h hoje: a noite já tem dono.
async function busyEvening(user, dayKey) {
  const { eventsFor } = require('../types/events');
  return (await eventsFor(user)).some((e) => e.time && e.time >= NIGHT_FROM && occursOn(e, dayKey));
}

// O item da lista que não foi sugerido nos últimos 30 dias, o mais antigo.
async function suggestionFor(user, now) {
  const since = new Date(now.getTime() - NO_REPEAT_DAYS * DAY_MS);
  const recent = await NotificationJob.distinct('itemId', { user: user._id, type: 'F.sugestao', status: 'sent', sentAt: { $gte: since } });
  const recentIds = new Set(recent.map(String));
  const items = await WatchlistItem.find({ team: user.team, status: 'quero_ver', type: { $in: ['filme', 'serie'] } }).sort({ createdAt: 1 });
  return items.find((i) => !recentIds.has(String(i._id))) || null;
}

async function suggestionEntries({ user, dayKey, now = new Date() }) {
  if (await busyEvening(user, dayKey)) return [];
  const item = await suggestionFor(user, now);
  if (!item) return [];
  return [{
    key: ['F.sugestao', user._id, dayKey].join(':'),
    itemType: 'WatchlistItem',
    itemId: item._id,
    basis: { day: dayKey },
    sendAt: zonedDateTime(dayKey, TIMES.suggestion),
    tag: 'F.sugestao',
    link: LINK(item),
  }];
}

defineType({
  code: 'F.sugestao',
  family: 'F',
  soundGroup: 'sistema',
  priority: PRIORITY.leisure,
  validityMs: 2 * HOUR,
  flexible: true,
  load: async (job) => {
    const item = await WatchlistItem.findById(job.itemId);
    if (!item) return null;
    const user = await User.findById(job.user);
    return { item, busy: user ? await busyEvening(user, job.day) : true };
  },
  isDone: ({ item, busy }) => item.status !== 'quero_ver' || busy,
  build: (job, { item }) => {
    const since = `na lista desde ${MONTHS[item.createdAt.getMonth()].toLowerCase()}`;
    return {
      title: `Hoje dá tempo: ${item.title}`,
      body: item.duration ? `${item.duration}, ${since}.` : `${since.charAt(0).toUpperCase()}${since.slice(1)}.`,
      link: LINK(item),
      facts: { item: item.title },
    };
  },
  planDay: async (args) => ([FRIDAY, SATURDAY].includes(dayOfWeekFromKey(args.dayKey)) ? suggestionEntries(args) : []),
  // Dia parado: qualquer dia, às 19h.
  light: 'facts',
  lightPlan: suggestionEntries,
});

async function ratingsOf(itemId) {
  return WatchlistRating.find({ item: itemId }).sort({ createdAt: 1 });
}
const mineIn = (ratings, user) => ratings.find((r) => String(r.user) === String(user));

defineType({
  code: 'F.falta-nota',
  family: 'F',
  soundGroup: 'sistema',
  priority: PRIORITY.leisure,
  validityMs: 6 * HOUR,
  load: async (job) => {
    const item = await WatchlistItem.findById(job.itemId);
    if (!item) return null;
    return { item, ratings: await ratingsOf(item._id) };
  },
  isDone: ({ ratings }, job) => Boolean(mineIn(ratings, job.user)),
  build: async (job, { item, ratings }) => ({
    title: `Falta a sua nota para ${item.title}`,
    body: `${await nameOf(ratings[0]?.user)} já deu a nota.`,
    link: LINK(item),
    facts: { item: item.title },
  }),
  planDay: async ({ user, dayKey }) => {
    const ratings = await WatchlistRating.find({ team: user.team, user: { $ne: user._id } });
    const entries = [];
    for (const r of ratings) {
      if (dayKeyFromDate(r.createdAt) !== dayKey) continue;
      if (await WatchlistRating.exists({ item: r.item, user: user._id })) continue;
      entries.push({
        key: ['F.falta-nota', user._id, r.item].join(':'),
        itemType: 'WatchlistItem',
        itemId: r.item,
        sendAt: new Date(r.createdAt.getTime() + HOUR),
        tag: `F.nota:${r.item}`,
        link: `/app/watchlist?item=${r.item}`,
      });
    }
    return entries;
  },
});

defineType({
  code: 'F.notas-dos-dois',
  family: 'F',
  soundGroup: 'sistema',
  priority: PRIORITY.leisure,
  validityMs: 6 * HOUR,
  load: async (job) => {
    const item = await WatchlistItem.findById(job.itemId);
    if (!item) return null;
    return { item, ratings: await ratingsOf(item._id) };
  },
  isDone: ({ ratings }) => ratings.length < 2,
  build: async (job, { item, ratings }) => {
    const mine = mineIn(ratings, job.user);
    const other = ratings.find((r) => r !== mine);
    return {
      title: `${item.title}: você ${mine.hearts}, ${await nameOf(other.user)} ${other.hearts} corações`,
      body: 'As duas notas estão lá.',
      link: LINK(item),
      facts: { item: item.title, mine: mine.hearts, other: other.hearts },
    };
  },
  planDay: async ({ user, dayKey }) => {
    const mine = await WatchlistRating.find({ team: user.team, user: user._id });
    const entries = [];
    for (const r of mine) {
      const ratings = await ratingsOf(r.item);
      if (ratings.length < 2 || String(ratings[0].user) !== String(user._id)) continue;
      const second = ratings[1];
      if (dayKeyFromDate(second.createdAt) !== dayKey) continue;
      entries.push({
        key: ['F.notas-dos-dois', user._id, r.item].join(':'),
        itemType: 'WatchlistItem',
        itemId: r.item,
        sendAt: new Date(second.createdAt.getTime() + 2 * 60 * 1000),
        tag: `F.nota:${r.item}`,
        link: `/app/watchlist?item=${r.item}`,
      });
    }
    return entries;
  },
});

defineType({
  code: 'F.visto-sem-nota',
  family: 'F',
  soundGroup: 'sistema',
  priority: PRIORITY.leisure,
  validityMs: 2 * HOUR,
  load: async (job) => {
    const item = await WatchlistItem.findById(job.itemId);
    if (!item) return null;
    return { item, rated: Boolean(await WatchlistRating.exists({ item: item._id })) };
  },
  isDone: ({ item, rated }) => rated || item.status !== 'visto_ouvido',
  build: (job, { item }) => ({ title: `Vocês viram ${item.title}`, body: 'Qual a sua nota?', link: LINK(item), facts: { item: item.title } }),
});

// Chamada pela rota (e pela ação) que marca "visto": agenda para os dois, às
// 20h do dia seguinte.
async function watchedNow(item, { now = new Date() } = {}) {
  const { schedule } = require('../queue');
  const day = addDaysToKey(dayKeyFromDate(now), 1);
  const users = await User.find({ team: item.team, includeInHabits: true });
  for (const user of users) {
    await schedule({
      type: 'F.visto-sem-nota',
      team: item.team,
      user: user._id,
      day,
      itemType: 'WatchlistItem',
      itemId: item._id,
      key: ['F.visto-sem-nota', user._id, item._id].join(':'),
      sendAt: zonedDateTime(day, TIMES.ratingNudge),
      tag: `F.nota:${item._id}`,
      link: LINK(item),
    });
  }
}

defineType({
  code: 'F.em-andamento',
  family: 'F',
  soundGroup: 'sistema',
  priority: PRIORITY.leisure,
  validityMs: 4 * HOUR,
  light: 'slow',
  factRepeatDays: 7,
  load: (job) => WatchlistItem.findById(job.itemId),
  isDone: (item, job) => item.status !== 'em_andamento' || item.updatedAt.toISOString() !== job.basis.updatedAt,
  build: (job, item) => {
    const days = daysBetweenKeys(dayKeyFromDate(item.updatedAt), job.day);
    const weeks = Math.floor(days / 7);
    return {
      title: `${item.title} está em andamento há ${weeks >= 2 ? `${weeks} semanas` : `${days} dias`}`,
      body: 'Continuar hoje?',
      link: LINK(item),
      facts: { item: item.title, updatedAt: job.basis.updatedAt },
    };
  },
  lightPlan: async ({ user, dayKey }) => {
    const items = await WatchlistItem.find({ team: user.team, status: 'em_andamento' });
    return items
      .filter((i) => daysBetweenKeys(dayKeyFromDate(i.updatedAt), dayKey) >= STALE_DAYS)
      .map((i) => ({
        key: ['F.em-andamento', user._id, i._id, dayKey].join(':'),
        itemType: 'WatchlistItem',
        itemId: i._id,
        basis: { updatedAt: i.updatedAt.toISOString() },
        tag: `F.em-andamento:${i._id}`,
        link: LINK(i),
      }));
  },
});

module.exports = { watchedNow, suggestionEntries };
