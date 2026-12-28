// Família E, o que falta além do bloco fechado e da tarefa feita
// (catalogo-completo). Quem cria estes avisos é a porta única
// (partnerActivity.js); aqui ficam a regra de reler e o texto.
//
// - E.parceiro-fez: o agrupado ("Maria: Academia, 2 despesas e 1 filme")
// - E.tarefa-para-voce: o par pôs tarefa na sua lista (várias em 10 minutos
//   viram um aviso)
// - E.apagou-da-sua-lista: o par apagou um item da sua lista
// - E.empurrao: o par marcou um hábito de casal e você ainda não
// - E.os-dois: a segunda pessoa completou o hábito de casal; vai para quem
//   fez primeiro
// - E.humor: o humor do par, com a emoção e o motivo (a nota escrita nunca)
// - E.apoio: o par deixou uma ideia de apoio no seu registro de humor
// - E.reacao: o par reagiu ao seu check-in
const mongoose = require('mongoose');
const Habit = require('../../../models/Habit');
const HabitCheckin = require('../../../models/HabitCheckin');
const EmotionEntry = require('../../../models/EmotionEntry');
const User = require('../../../models/User');
const { PRIORITY, defineType } = require('../catalog');
const { KINDS } = require('../partnerActivity');
const { PERIODS } = require('../timetable');
const { plural, joinList, rotate } = require('../wording');
const { dayKeyFromDate } = require('../../../utils/dayKey');
const { EMOTION_LABELS, REASON_LABELS, emotionLabelFor } = require('../../../constants/emotions');

const HOUR = 60 * 60 * 1000;

const nameOf = async (id) => (await User.findById(id, 'name'))?.name || 'Seu par';

// O item do fato ainda existe? (ação desfeita antes do envio sai da lista)
async function stillThere(fact) {
  if (fact.gone || !fact.itemType || !fact.itemId) return true;
  const model = mongoose.models[fact.itemType];
  if (!model) return true;
  return Boolean(await model.exists({ _id: fact.itemId }));
}

// "Academia, 2 despesas e 1 filme na lista"
function summarize(facts) {
  const named = [];
  const counts = new Map();
  for (const f of facts) {
    const kind = KINDS[f.kind] || {};
    if (!kind.one) {
      if (!named.includes(f.name)) named.push(f.name);
      continue;
    }
    counts.set(f.kind, (counts.get(f.kind) || 0) + 1);
  }
  const parts = [...named.filter(Boolean)];
  for (const [kind, n] of counts) parts.push(plural(n, KINDS[kind].one, KINDS[kind].many));
  return joinList(parts, 4);
}

defineType({
  code: 'E.parceiro-fez',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 2 * HOUR,
  load: async (job) => {
    const facts = [];
    for (const f of job.facts || []) if (await stillThere(f)) facts.push(f);
    if (facts.length === 0) return { facts };
    return { facts, actor: await nameOf(facts[0].actor) };
  },
  isDone: (data) => data.facts.length === 0,
  build: (job, data) => {
    const others = data.facts.filter((f) => KINDS[f.kind]?.one && f.name).map((f) => f.name);
    const window = data.facts.length === 1 ? 'Agora há pouco.' : 'Na última meia hora.';
    return {
      title: `${data.actor}: ${summarize(data.facts)}`,
      body: others.length ? `${joinList(others)}.` : window,
      link: '/app',
      facts: data.facts.map((f) => [f.kind, f.name]),
    };
  },
});

defineType({
  code: 'E.tarefa-para-voce',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 2 * HOUR,
  load: async (job) => {
    const facts = [];
    for (const f of job.facts || []) if (await stillThere(f)) facts.push(f);
    return { facts, actor: facts.length ? await nameOf(facts[0].actor) : null };
  },
  isDone: (data) => data.facts.length === 0,
  build: (job, { facts, actor }) => {
    if (facts.length === 1) {
      const period = PERIODS[facts[0].period];
      return {
        title: `${actor} pôs na sua lista`,
        body: period ? `${facts[0].name}, ${period.label.toLowerCase() === 'manhã' ? 'de manhã' : `à ${period.label.toLowerCase()}`}.` : `${facts[0].name}.`,
        link: '/app/tarefas',
        facts: facts.map((f) => f.name),
      };
    }
    return {
      title: `${actor} pôs ${plural(facts.length, 'tarefa', 'tarefas')} na sua lista`,
      body: `${joinList(facts.map((f) => f.name))}.`,
      link: '/app/tarefas',
      facts: facts.map((f) => f.name),
    };
  },
});

defineType({
  code: 'E.apagou-da-sua-lista',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 2 * HOUR,
  build: async (job) => {
    const fact = (job.facts || [])[0] || {};
    return {
      title: `${await nameOf(fact.actor)} tirou uma tarefa da sua lista`,
      body: `${fact.name}.`,
      link: '/app/tarefas',
      facts: { task: fact.name },
    };
  },
});

// Empurrão e "os dois": relê o hábito e os check-ins do dia.
async function loadHabitDay(job) {
  const habit = await Habit.findById(job.itemId);
  if (!habit || habit.active === false) return null;
  const checkins = await HabitCheckin.find({ habit: habit._id, day: job.day });
  const fact = (job.facts || [])[0] || {};
  return { habit, checkins, actor: fact.actor };
}
const didIt = (checkins, user) => checkins.some((c) => String(c.user) === String(user));

defineType({
  code: 'E.empurrao',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 3 * HOUR,
  load: loadHabitDay,
  // Você marcou, ou o check-in do par foi apagado.
  isDone: (data, job) => {
    if (data.habit.type === 'colaborativo') {
      const done = new Set(data.checkins.map((c) => String(c.subtask)));
      return !didIt(data.checkins, data.actor) || data.habit.subtasks.filter((s) => s.active).every((s) => done.has(String(s._id)));
    }
    return didIt(data.checkins, job.user) || !didIt(data.checkins, data.actor);
  },
  build: async (job, data) => {
    const actor = await nameOf(data.actor);
    if (data.habit.type === 'colaborativo') {
      const done = new Set(data.checkins.map((c) => String(c.subtask)));
      const left = data.habit.subtasks.filter((s) => s.active && !done.has(String(s._id))).length;
      return {
        title: `${actor} fez uma etapa de ${data.habit.name}`,
        body: `${plural(left, 'etapa falta', 'etapas faltam')}.`,
        link: `/app/habitos?item=${data.habit._id}`,
        facts: { habit: data.habit.name, left },
      };
    }
    return { title: `${actor} já fez ${data.habit.name} hoje`, body: 'Falta você.', link: `/app/habitos?item=${data.habit._id}`, facts: { habit: data.habit.name } };
  },
});

defineType({
  code: 'E.os-dois',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 3 * HOUR,
  load: loadHabitDay,
  isDone: (data, job) => !didIt(data.checkins, job.user) || !didIt(data.checkins, data.actor),
  build: (job, data) => ({
    title: `Vocês dois fizeram ${data.habit.name} hoje`,
    body: 'Os dois fios cruzados.',
    link: `/app/habitos?item=${data.habit._id}`,
    facts: { habit: data.habit.name },
  }),
});

const PERIOD_TEXT = { manha: 'nesta manhã', tarde: 'nesta tarde', noite: 'nesta noite' };
function reasonsText(entry) {
  return (entry.reasons || []).map((r) => (r === 'outro' && entry.reasonOther ? entry.reasonOther : REASON_LABELS[r])).filter(Boolean);
}

// O humor do par: a emoção e o motivo; a nota escrita nunca entra. A frase
// é da IA (texto-por-ia), que concorda o gênero pelo nome ("Maria está
// cansada"); para ela vão só o nome, a emoção e a faixa do dia. O motivo entra
// depois, pelo servidor. Sem a IA, sai a frase neutra. Emoção trocada: sai um
// novo no lugar, com a mesma etiqueta.
const emotionOf = (entry) => EMOTION_LABELS[entry.emotion] || { label: entry.emotion, emoji: '', category: 'neutra' };
const reasonsLine = (entry) => reasonsText(entry).join(', ').toLowerCase();

defineType({
  code: 'E.humor',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 3 * HOUR,
  load: async (job) => {
    const entry = await EmotionEntry.findById(job.itemId);
    if (!entry) return null;
    const User = require('../../../models/User');
    const author = await User.findById(entry.user).select('feminine').lean();
    return { entry, name: await nameOf(entry.user), feminine: Boolean(author && author.feminine) };
  },
  isDone: ({ entry }, job) => entry.emotion !== job.basis.emotion,
  build: (job, { entry, name, feminine }) => {
    const emotion = emotionOf(entry);
    const reasons = reasonsText(entry);
    const feeling = [`${emotion.emoji} ${emotionLabelFor(entry.emotion, feminine)}`.trim(), ...(reasons.length ? [reasons.join(', ').toLowerCase()] : [])].join(' · ');
    return {
      title: `Humor da ${name} ${PERIOD_TEXT[entry.period] || 'hoje'}`,
      body: rotate(job.day || dayKeyFromDate(new Date()), [feeling, `Registrou: ${feeling}`, `Como está: ${feeling}`]),
      link: `/app/emocoes?item=${entry._id}`,
      facts: { name, emotion: entry.emotion, period: entry.period, reasons },
    };
  },
  ai: {
    immediate: true,
    facts: (job, { entry, name }) => ({
      name,
      emotion: emotionOf(entry).label.toLowerCase(),
      period: PERIOD_TEXT[entry.period] || 'hoje',
    }),
    // Emoção difícil nunca sai em tom brincalhão.
    sensitive: ({ entry }) => emotionOf(entry).category === 'dificil',
    compose: (line, { entry }) => {
      const reasons = reasonsLine(entry);
      if (!reasons) return line;
      return `${/[.!…]$/.test(line) ? line : `${line}.`} Motivo: ${reasons}.`;
    },
  },
});

defineType({
  code: 'E.apoio',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 3 * HOUR,
  load: async (job) => {
    const entry = await EmotionEntry.findById(job.itemId);
    if (!entry) return null;
    return { entry, name: await nameOf(entry.helpTextBy) };
  },
  isDone: ({ entry }) => !entry.helpText,
  build: (job, { entry, name }) => ({
    title: `${name} deixou uma ideia para o seu dia`,
    body: entry.helpText.length > 80 ? `${entry.helpText.slice(0, 79)}…` : entry.helpText,
    link: `/app/emocoes?item=${entry._id}`,
    facts: { help: entry.helpText },
  }),
});

defineType({
  code: 'E.reacao',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 3 * HOUR,
  load: async (job) => {
    const checkin = await HabitCheckin.findById(job.itemId);
    if (!checkin) return null;
    const habit = await Habit.findById(checkin.habit, 'name');
    return { checkin, habit, name: await nameOf(job.basis.reactor) };
  },
  // Reação removida ou trocada por outra (a nova tem aviso próprio).
  isDone: ({ checkin }, job) => !checkin.reactions.some((r) => String(r.user) === job.basis.reactor && r.emoji === job.basis.emoji),
  build: (job, { checkin, habit, name }) => ({
    title: `${name} reagiu ${job.basis.emoji} ao seu ${habit?.name || 'hábito'}`,
    body: 'Hoje.',
    link: `/app/habitos?item=${checkin.habit}`,
    facts: { habit: habit?.name, emoji: job.basis.emoji },
  }),
});

module.exports = { summarize };
