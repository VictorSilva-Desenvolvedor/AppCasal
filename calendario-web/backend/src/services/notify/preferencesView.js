// O que a página Avisos precisa saber, montado pelo servidor para a tela não
// ter cópia do catálogo (ajustes-de-avisos, Missão 9).
//
// - families: as oito famílias, com nome, exemplos, se está ligada, o som
//   escolhido, o que o app sugere ('on' toca, 'off' em silêncio, 'mixed') e
//   os tipos (nome, nível, ligado)
// - estimates: perto de quantos avisos por dia em cada nível, com o que está
//   ligado agora (os avisos de hoje mais a média dos que nascem de alguém agir)
// - hasPartner: a conta tem par (sem par, a família Casal não vale)
// - toneAvailable: o tom só faz efeito com a IA dos avisos ligada (texto-por-ia)
const NotificationJob = require('../../models/NotificationJob');
const User = require('../../models/User');
const catalog = require('./catalog');
const planner = require('./planner');
const preferences = require('./preferences');
const { hasSound } = require('./soundGroups');
const { addDaysToKey, dayKeyFromDate, zonedDateTime } = require('../../utils/dayKey');

const FAMILIES = [
  { letter: 'A', name: 'Compromissos', examples: 'véspera, 1 hora antes, 15 minutos antes, na hora' },
  { letter: 'B', name: 'Hábitos', examples: 'na hora, sequência em risco, marcos, parciais' },
  { letter: 'C', name: 'Tarefas', examples: 'abre e fecha o período, tarefa parada' },
  { letter: 'D', name: 'Dinheiro e veículo', examples: 'conta vencendo, manutenção, objetivos, reembolso' },
  { letter: 'E', name: 'Casal', examples: 'o que seu par fez, empurrão, humor, bloco de tarefas fechado' },
  { letter: 'F', name: 'Lazer', examples: 'sugestão de filme, falta a sua nota' },
  { letter: 'G', name: 'Robô', examples: 'pergunta pendente, itens para conferir, respostas' },
  { letter: 'H', name: 'Resumos', examples: 'manhã, placar, fechamento, semana' },
];
const HIDDEN = new Set(['G.teste']);
const LEVEL_RANK = Object.fromEntries(preferences.LEVELS.map((l, i) => [l, i]));

function suggestedSound(types) {
  const rings = types.map((t) => hasSound(t.soundGroup));
  if (rings.every(Boolean)) return 'on';
  if (!rings.some(Boolean)) return 'off';
  return 'mixed';
}

// Perto de quantos avisos por dia em cada nível. Contam os avisos de hoje
// (inclusive os que a pessoa desligou hoje, que voltariam num nível mais
// cheio) mais a média dos avisos de reação, que entram do Médio para cima.
// O Completo tem o piso do planejador.
async function estimatesFor(userId, now = new Date()) {
  const dayKey = dayKeyFromDate(now);
  const from = zonedDateTime(dayKey, '00:00');
  const to = zonedDateTime(addDaysToKey(dayKey, 1), '00:00');
  const jobs = await NotificationJob.find({
    user: userId,
    sendAt: { $gte: from, $lt: to },
    $or: [{ status: { $in: ['sent', 'answered', 'pending', 'expired'] } }, { status: 'canceled', reason: 'muted' }],
  })
    .select('type')
    .lean();
  const reactive = Math.round(await planner.reactiveAverage(userId, dayKey));
  const out = {};
  for (const level of preferences.LEVELS) {
    const planned = jobs.filter((j) => {
      const def = catalog.getType(j.type);
      return def && !HIDDEN.has(def.code) && !planner.isReactive(def.code) && LEVEL_RANK[def.level] <= LEVEL_RANK[level];
    }).length;
    out[level] = planned + (level === 'essencial' ? 0 : reactive);
  }
  out.completo = Math.min(planner.CEILING, Math.max(out.completo, planner.FLOOR, out.medio));
  return out;
}

async function describeFor(user, settings, now = new Date()) {
  const prefs = preferences.effective(settings);
  const all = catalog.listTypes().filter((t) => !HIDDEN.has(t.code));
  const families = FAMILIES.map((f) => {
    const types = all
      .filter((t) => t.family === f.letter)
      .sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || a.priority - b.priority);
    return {
      ...f,
      on: prefs.families[f.letter] !== false,
      sound: prefs.sound[f.letter] || 'app',
      suggested: suggestedSound(types),
      types: types.map((t) => ({ code: t.code, label: t.label, level: t.level, on: !prefs.mutedTypes.includes(t.code) })),
    };
  });
  const person = user && user.team ? user : await User.findById(user);
  const hasPartner = person ? Boolean(await User.exists({ team: person.team, _id: { $ne: person._id } })) : false;
  return {
    families,
    estimates: await estimatesFor(person ? person._id : user, now),
    hasPartner,
    toneAvailable: require('./text/guard').isEnabled(),
  };
}

module.exports = { FAMILIES, describeFor, estimatesFor };
