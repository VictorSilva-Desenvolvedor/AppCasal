// Família G: o robô (catalogo-completo). Chega no grupo "conversa", em
// silêncio.
//
// - G.pergunta: o robô perguntou. Sai 2 minutos depois, para quem pediu: se a
//   pessoa responde no app antes disso, a pergunta fecha e o aviso some. Não
//   há sinal de "app aberto"; os 2 minutos fazem esse papel
// - G.pergunta-vencendo: 30 minutos antes de a pergunta vencer, só se há
//   palpite para gravar
// - G.confira: o robô gravou com dúvida (palpite de pergunta vencida ou ação
//   marcada "confira"); some quando alguém confere ou desfaz
// - G.confira-dia: 20h, se há itens para conferir e o número mudou desde o
//   último aviso
// - G.como-esta: início de cada faixa (8h30, 13h, 19h30) sem humor registrado
//   na faixa. Fonte leve (fatos do dia): quem chama é o planejador
// - G.resposta: só a definição; quem cria é cerebro-do-robo ou robo-no-grupo
const BotPending = require('../../../models/BotPending');
const BotAction = require('../../../models/BotAction');
const BotMessage = require('../../../models/BotMessage');
const EmotionEntry = require('../../../models/EmotionEntry');
const NotificationJob = require('../../../models/NotificationJob');
const User = require('../../../models/User');
const { PRIORITY, BUTTONS, defineType } = require('../catalog');
const { dayKeyFromDate, zonedDateTime } = require('../../../utils/dayKey');
const { TIMES } = require('../timetable');
const { logMood } = require('../doneActions');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const ASK_DELAY_MS = 2 * MIN;
const BEFORE_EXPIRY_MS = 30 * MIN;
const LINK = '/app';

const stamp = (date) => new Date(date).toISOString();

async function loadPending(job) {
  return BotPending.findById(job.itemId);
}
// A pergunta trocou (nova pergunta da mesma pessoa). A vencida some do banco
// (sweepExpiredPending) e o aviso dela vence junto.
const pendingDone = (pending, job) => stamp(pending.expiresAt) !== job.basis.expiresAt;

function guessLabel(pending) {
  const g = pending.guess || {};
  return g.title || g.name || g.description || null;
}

defineType({
  code: 'G.pergunta',
  family: 'G',
  soundGroup: 'conversa',
  priority: PRIORITY.bot,
  validityMs: HOUR,
  load: loadPending,
  isDone: (pending, job) => pendingDone(pending, job),
  build: (job, pending) => ({ title: pending.question, body: 'Responda por aqui.', link: LINK, facts: { question: pending.question } }),
  buttons: () => [BUTTONS.reply],
  onAction: {
    // A resposta escrita no aviso vai para o robô ligada à pergunta.
    reply: async ({ job, item, actor, text, now }) => {
      const { receive } = require('../../bot/receive');
      await receive({ source: 'app', team: job.team, authorId: actor.userId, text, replyTo: String(item._id), now });
      return { message: 'Respondido. Está na conversa.' };
    },
  },
});

defineType({
  code: 'G.pergunta-vencendo',
  family: 'G',
  soundGroup: 'conversa',
  priority: PRIORITY.bot,
  validityMs: 25 * MIN,
  load: loadPending,
  isDone: (pending, job) => pendingDone(pending, job) || !guessLabel(pending),
  build: (job, pending) => ({
    title: 'Em 30 min eu gravo o palpite',
    body: `${guessLabel(pending)}.`,
    link: LINK,
    facts: { guess: guessLabel(pending) },
  }),
});

// Chamada quando o robô abre (ou troca) a pergunta de uma pessoa.
async function questionAsked(pending, { now = new Date() } = {}) {
  const { schedule } = require('../queue');
  const base = {
    team: pending.team,
    user: pending.user,
    day: dayKeyFromDate(now),
    itemType: 'BotPending',
    itemId: pending._id,
    basis: { expiresAt: stamp(pending.expiresAt) },
    tag: `G.pergunta:${pending.user}`,
    link: LINK,
  };
  const at = stamp(pending.expiresAt);
  await schedule({ ...base, type: 'G.pergunta', key: ['G.pergunta', pending._id, at].join(':'), sendAt: new Date(now.getTime() + ASK_DELAY_MS) });
  if (guessLabel(pending)) {
    await schedule({
      ...base,
      type: 'G.pergunta-vencendo',
      key: ['G.pergunta-vencendo', pending._id, at].join(':'),
      sendAt: new Date(pending.expiresAt.getTime() - BEFORE_EXPIRY_MS),
    });
  }
}

const actionTitle = (action) => (action.after && (action.after.title || action.after.name || action.after.description)) || null;

defineType({
  code: 'G.confira',
  family: 'G',
  soundGroup: 'conversa',
  priority: PRIORITY.bot,
  validityMs: 12 * HOUR,
  load: (job) => BotAction.findById(job.itemId),
  isDone: (action) => !action.needsReview || Boolean(action.undoneAt),
  build: (job, action) => {
    const title = actionTitle(action);
    return {
      title: title ? `Gravei "${title}"` : 'Gravei com dúvida',
      body: 'Confira.',
      link: LINK,
      facts: { action: String(action._id) },
    };
  },
});

// Chamada quando uma ação do robô é gravada com "confira".
async function reviewNeeded(action, { now = new Date() } = {}) {
  const { schedule } = require('../queue');
  await schedule({
    type: 'G.confira',
    team: action.team,
    user: action.requestedBy,
    day: dayKeyFromDate(now),
    itemType: 'BotAction',
    itemId: action._id,
    key: ['G.confira', action._id].join(':'),
    sendAt: new Date(now.getTime() + ASK_DELAY_MS),
    tag: `G.confira:${action._id}`,
    link: LINK,
  });
  // O contador das 20h, para os dois do casal (a chave não duplica).
  const day = dayKeyFromDate(now);
  if (now.getTime() < zonedDateTime(day, TIMES.toReview).getTime()) {
    const users = await User.find({ team: action.team }).select('_id');
    for (const u of users) await schedule({ type: 'G.confira-dia', team: action.team, user: u._id, day, ...dayCountEntry(u._id, day) });
  }
}

// O número do último "N itens para conferir" que saiu para a pessoa.
async function lastReviewCount(user, beforeDay) {
  const last = await NotificationJob.findOne({ user, type: 'G.confira-dia', status: 'sent', day: { $lt: beforeDay } }).sort({ sentAt: -1 });
  return last && last.facts ? last.facts.count : 0;
}

defineType({
  code: 'G.confira-dia',
  family: 'G',
  soundGroup: 'conversa',
  priority: PRIORITY.bot,
  validityMs: 90 * MIN,
  load: async (job) => {
    const { toReview } = require('../../bot/conversation');
    const review = await toReview({ team: job.team, limit: 2 });
    return { ...review, before: await lastReviewCount(job.user, job.day) };
  },
  isDone: ({ count, before }) => count === 0 || count === before,
  build: (job, { count, items }) => {
    const names = items.map((i) => i.title).filter(Boolean);
    const rest = count - names.length;
    let body = 'Estão na conversa.';
    if (names.length === 1 && rest === 0) body = `${names[0]}.`;
    else if (names.length === 2 && rest === 0) body = `${names[0]} e ${names[1]}.`;
    else if (names.length) body = `${names.join(', ')} e mais ${rest}.`;
    return {
      title: count === 1 ? '1 item para conferir' : `${count} itens para conferir`,
      body,
      link: LINK,
      facts: { count },
    };
  },
  // Só com item para conferir; o que entra durante o dia agenda por
  // reviewNeeded.
  planDay: async ({ user, dayKey }) => {
    if (!(await BotAction.exists({ team: user.team, needsReview: true, undoneAt: null }))) return [];
    return [dayCountEntry(user._id, dayKey)];
  },
});

function dayCountEntry(userId, dayKey) {
  return {
    key: ['G.confira-dia', userId, dayKey].join(':'),
    sendAt: zonedDateTime(dayKey, TIMES.toReview),
    tag: 'G.confira-dia',
    link: LINK,
  };
}

// O toque abre a folha de emoções na tela inicial (emocoes-popup). Não há
// pergunta de madrugada: essa faixa é só dentro do app.
const EMOTION_SHEET_LINK = '/app?emocao=1';

const PERIODS = [
  ['manha', 'nesta manhã'],
  ['tarde', 'nesta tarde'],
  ['noite', 'nesta noite'],
];

// Humor com um toque, sem abrir o app (decisão A de 22/12/2026). Três
// emoções da lista do app (EmotionEntry.EMOTIONS), uma de cada categoria
// (positiva, neutra, difícil), com a intensidade do meio. Quem quer dizer
// mais toca no corpo do aviso e usa a folha. No navegador só cabem os dois
// primeiros.
const MOODS = [
  { code: 'humor-bem', label: 'Bem', emotion: 'feliz' },
  { code: 'humor-meio', label: 'Mais ou menos', emotion: 'indiferente' },
  { code: 'humor-mal', label: 'Mal', emotion: 'triste' },
];
const MOOD_INTENSITY = 3;

const moodActions = Object.fromEntries(
  MOODS.map((m) => [
    m.code,
    ({ job, actor, now }) => logMood(actor, { day: job.day, period: job.basis.period, emotion: m.emotion, intensity: MOOD_INTENSITY }, now),
  ])
);

defineType({
  code: 'G.como-esta',
  family: 'G',
  soundGroup: 'conversa',
  priority: PRIORITY.routine,
  validityMs: 2 * HOUR,
  load: async (job) => ({ logged: Boolean(await EmotionEntry.exists({ user: job.user, day: job.day, period: job.basis.period })) }),
  isDone: ({ logged }) => logged,
  buttons: () => MOODS.map(({ code, label }) => ({ code, label })),
  onAction: moodActions,
  build: (job) => ({
    title: `Como você está ${PERIODS.find(([p]) => p === job.basis.period)[1]}?`,
    body: 'Um toque e pronto.',
    link: EMOTION_SHEET_LINK,
    facts: { period: job.basis.period },
  }),
  light: 'facts',
  lightPlan: async ({ user, dayKey }) => {
    const entries = [];
    for (const [period] of PERIODS) {
      if (await EmotionEntry.exists({ user: user._id, day: dayKey, period })) continue;
      entries.push({
        key: ['G.como-esta', user._id, dayKey, period].join(':'),
        basis: { period },
        sendAt: zonedDateTime(dayKey, TIMES.checkIn[period]),
        tag: `G.como-esta:${dayKey}`,
        link: EMOTION_SHEET_LINK,
      });
    }
    return entries;
  },
});

// Resposta do robô com o app fechado. Só a definição: quem agenda é
// cerebro-do-robo ou robo-no-grupo, e só para resposta em texto.
defineType({
  code: 'G.resposta',
  family: 'G',
  soundGroup: 'conversa',
  priority: PRIORITY.bot,
  validityMs: 2 * HOUR,
  load: (job) => BotMessage.findById(job.itemId),
  isDone: (msg) => !msg.reply,
  build: (job, msg) => {
    const [title, ...rest] = String(msg.reply).split('\n');
    return { title, body: rest.join(' ').trim() || 'Está na conversa.', link: LINK, facts: { message: String(msg._id) } };
  },
});

module.exports = { questionAsked, reviewNeeded };
