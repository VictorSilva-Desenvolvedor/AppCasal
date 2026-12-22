// Porta única do "o que o parceiro fez" (catalogo-completo; costuras.md
// "partnerActivity"). Toda rota e toda ação entregam aqui o fato do que a
// pessoa fez, e a porta decide:
//
// - 'grouped': entra no aviso agrupado do par (E.parceiro-fez)
// - 'immediate': vira o aviso próprio, na hora (empurrão, humor, reação,
//   tarefa posta na sua lista...)
// - 'log': fica só no registro de atividades (que a rota já grava)
// - 'none': nada (concluir tarefa: quem avisa é o bloco fechado)
//
// Nenhuma rota envia aviso ao par por conta própria: o antigo `notifyPartner`
// e o tipo provisório `E.direto` saíram.
const User = require('../../models/User');
const NotificationJob = require('../../models/NotificationJob');
const { dayKeyFromDate } = require('../../utils/dayKey');
const { PARTNER_DELAY_MS } = require('./timetable');

const MIN = 60 * 1000;

// Cada tipo de fato: para onde vai e, no agrupado, como é contado.
// `one`/`many`: o substantivo na contagem ("2 despesas"); sem eles, o fato
// aparece pelo nome (hábito marcado: "Academia").
const KINDS = {
  // Agrupado
  'habit-checkin': { route: 'grouped' },
  expense: { route: 'grouped', one: 'despesa', many: 'despesas' },
  income: { route: 'grouped', one: 'receita', many: 'receitas' },
  'bill-created': { route: 'grouped', one: 'conta nova', many: 'contas novas' },
  'bill-paid': { route: 'grouped', one: 'conta paga', many: 'contas pagas' },
  'maintenance-done': { route: 'grouped', one: 'manutenção feita', many: 'manutenções feitas' },
  'event-created': { route: 'grouped', one: 'compromisso novo', many: 'compromissos novos' },
  'event-updated': { route: 'grouped', one: 'compromisso mudado', many: 'compromissos mudados' },
  'event-deleted': { route: 'grouped', one: 'compromisso apagado', many: 'compromissos apagados', gone: true },
  'watchlist-added': { route: 'grouped', one: 'filme na lista', many: 'filmes na lista' },
  'watchlist-watched': { route: 'grouped', one: 'filme visto', many: 'filmes vistos' },
  'watchlist-rated': { route: 'grouped', one: 'nota de filme', many: 'notas de filme' },
  'goal-created': { route: 'grouped', one: 'objetivo novo', many: 'objetivos novos' },
  'month-closed': { route: 'grouped', one: 'mês fechado', many: 'meses fechados' },
  'month-reopened': { route: 'grouped', one: 'mês reaberto', many: 'meses reabertos' },
  'finance-import': { route: 'grouped', one: 'importação de planilha', many: 'importações de planilha' },
  'habit-created': { route: 'grouped', one: 'hábito novo', many: 'hábitos novos' },
  'habit-deleted': { route: 'grouped', one: 'hábito apagado', many: 'hábitos apagados', gone: true },
  'routine-created': { route: 'grouped', one: 'rotina nova', many: 'rotinas novas' },
  // Imediato: o tipo próprio
  'task-for-you': { route: 'immediate', type: 'E.tarefa-para-voce' },
  'task-removed': { route: 'immediate', type: 'E.apagou-da-sua-lista' },
  'habit-nudge': { route: 'immediate', type: 'E.empurrao' },
  'habit-both': { route: 'immediate', type: 'E.os-dois' },
  emotion: { route: 'immediate', type: 'E.humor' },
  'help-text': { route: 'immediate', type: 'E.apoio' },
  reaction: { route: 'immediate', type: 'E.reacao' },
  // Sem aviso
  'task-done': { route: 'none' },
};
// O que não está na tabela fica só no registro de atividades: categoria,
// edição ou arquivo de hábito, avaliação ou reação removida, check-in
// removido, congelador, veículo, manutenção ou parcela cadastrada, humor
// mudado sem trocar a emoção, pedidos de atualização...

// Agrupado: janela de 30 minutos a partir da primeira ação; fecha antes com
// 5; até 8 avisos por dia. Dia parado (planner.js): um por ação, com 10
// minutos entre eles.
const GROUP_WINDOW_MS = 30 * MIN;
const GROUP_MAX_FACTS = 5;
const GROUP_MAX_PER_DAY = 8;
const UNGROUPED_GAP_MS = 10 * MIN;
const GROUP_TYPE = 'E.parceiro-fez';

function classify(fact) {
  const entry = KINDS[fact.kind];
  if (!entry) return 'log';
  // Compromisso só de quem criou não entra.
  if (fact.onlyFor && String(fact.onlyFor) === String(fact.actorId)) return 'log';
  return entry.route;
}

// O par de quem agiu: o outro do casal que conta nos hábitos (contas extras,
// como a de teste, não recebem).
async function partnersOf(actorId, recipientId) {
  if (recipientId) {
    const r = await User.findById(recipientId);
    return r ? [r] : [];
  }
  const actor = await User.findById(actorId, 'team');
  if (!actor) return [];
  return User.find({ _id: { $ne: actorId }, includeInHabits: true, team: actor.team });
}

const sameFact = (a, b) => a.kind === b.kind && String(a.itemId || '') === String(b.itemId || '') && String(a.name || '') === String(b.name || '');

function factOf(fact, now) {
  return {
    kind: fact.kind,
    actor: String(fact.actorId),
    name: fact.name || '',
    itemType: fact.itemType || null,
    itemId: fact.itemId ? String(fact.itemId) : null,
    gone: Boolean(KINDS[fact.kind]?.gone),
    at: now.toISOString(),
  };
}

// A decisão do dia da pessoa (planner.js): dia parado desagrupa; dia acima
// do teto alarga a janela do agrupado.
async function groupingFor(user, day) {
  const { dayPlanFor } = require('./planner');
  const plan = await dayPlanFor(user, day);
  return {
    ungrouped: Boolean(plan?.ungroup),
    windowMs: (plan?.cut || []).includes(GROUP_TYPE) ? 2 * GROUP_WINDOW_MS : GROUP_WINDOW_MS,
  };
}

// Acrescenta um fato ao agrupado da pessoa. Devolve o aviso, ou null quando
// o limite do dia já foi atingido (o fato fica só no registro).
async function addToGroup(recipient, fact, now) {
  const { schedule } = require('./queue');
  const day = dayKeyFromDate(now);
  const item = factOf(fact, now);

  const grouping = await groupingFor(recipient._id, day);
  if (grouping.ungrouped) {
    const last = await NotificationJob.findOne({ user: recipient._id, type: GROUP_TYPE, day, status: { $ne: 'canceled' } }).sort({ sendAt: -1 });
    const earliest = now.getTime() + PARTNER_DELAY_MS;
    const sendAt = new Date(Math.max(earliest, last ? last.sendAt.getTime() + UNGROUPED_GAP_MS : 0));
    return schedule({
      type: GROUP_TYPE, team: recipient.team, user: recipient._id, day, sendAt,
      key: [GROUP_TYPE, recipient._id, now.toISOString(), item.itemId || item.name].join(':'),
      facts: [item], tag: `${GROUP_TYPE}:${day}`, link: fact.link || '/app',
    });
  }

  const open = await NotificationJob.findOne({ user: recipient._id, type: GROUP_TYPE, day, status: 'pending' }).sort({ createdAt: -1 });
  if (open && (open.facts || []).length < GROUP_MAX_FACTS) {
    const facts = open.facts || [];
    if (facts.some((f) => sameFact(f, item))) return open;
    facts.push(item);
    const update = { facts };
    if (facts.length >= GROUP_MAX_FACTS) update.sendAt = now;
    return NotificationJob.findByIdAndUpdate(open._id, { $set: update }, { returnDocument: 'after' });
  }

  const today = await NotificationJob.countDocuments({ user: recipient._id, type: GROUP_TYPE, day, status: { $ne: 'canceled' } });
  if (today >= GROUP_MAX_PER_DAY) return null;
  return schedule({
    type: GROUP_TYPE, team: recipient.team, user: recipient._id, day,
    sendAt: new Date(now.getTime() + grouping.windowMs),
    key: [GROUP_TYPE, recipient._id, now.toISOString()].join(':'),
    facts: [item], tag: `${GROUP_TYPE}:${day}`, link: '/app',
  });
}

// Tarefas postas na sua lista: várias em 10 minutos viram um aviso. Enquanto
// o aviso não saiu, a tarefa nova entra nele; se já saiu, sai outro com a
// mesma etiqueta (substitui na tela) e a lista inteira da janela.
const TASK_WINDOW_MS = 10 * MIN;
async function addTaskForYou(recipient, fact, now) {
  const { schedule } = require('./queue');
  const type = 'E.tarefa-para-voce';
  const day = dayKeyFromDate(now);
  const item = { ...factOf(fact, now), period: fact.period || null };
  const recent = await NotificationJob.findOne({
    user: recipient._id, type, status: { $in: ['pending', 'sent'] }, createdAt: { $gte: new Date(now.getTime() - TASK_WINDOW_MS) },
  }).sort({ createdAt: -1 });
  if (recent && recent.status === 'pending') {
    const facts = [...(recent.facts || []).filter((f) => !sameFact(f, item)), item];
    return NotificationJob.findByIdAndUpdate(recent._id, { $set: { facts } }, { returnDocument: 'after' });
  }
  const facts = recent ? [...(recent.facts || []), item] : [item];
  return schedule({
    type, team: recipient.team, user: recipient._id, day,
    sendAt: new Date(now.getTime() + PARTNER_DELAY_MS),
    key: [type, recipient._id, now.toISOString()].join(':'),
    facts, tag: `${type}:${recent ? recent.tag.split(':').pop() : now.getTime()}`, link: '/app/tarefas',
  });
}

// Os demais imediatos: um aviso por fato, com a chave e a etiqueta que o
// tipo pede (`key`/`tag` vêm do fato), 2 minutos depois.
async function addImmediate(recipient, fact, now) {
  const { schedule } = require('./queue');
  const type = KINDS[fact.kind].type;
  const day = fact.day || dayKeyFromDate(now);
  const item = factOf(fact, now);
  const job = await schedule({
    type, team: recipient.team, user: recipient._id, day,
    itemType: fact.itemType || null,
    itemId: fact.itemId || null,
    basis: fact.basis === undefined ? null : fact.basis,
    sendAt: new Date(now.getTime() + (fact.delayMs ?? PARTNER_DELAY_MS)),
    key: [type, recipient._id, fact.key || item.itemId || now.toISOString()].join(':'),
    facts: [{ ...item, ...(fact.extra || {}) }],
    tag: fact.tag || `${type}:${item.itemId || day}`,
    link: fact.link || '/app',
  });
  // A segunda linha da IA (texto-por-ia), pedida já, sem esperar: se não
  // chegar até a rodada que envia, sai o texto fixo.
  require('./text/batch').writeSoon(job, { now });
  return job;
}

// A entrada: `fact` = { actorId, kind, name?, itemType?, itemId?, link?,
// recipientId?, onlyFor?, ... }. Nunca lança: aviso não derruba ação.
// Devolve a decisão ('grouped' | 'immediate' | 'log' | 'none').
const idOf = (v) => (v && v._id ? v._id : v);

async function partnerDid(input, { now = new Date() } = {}) {
  // Quem agiu pode chegar como registro populado (check-in, por exemplo).
  const fact = { ...input, actorId: idOf(input.actorId), recipientId: idOf(input.recipientId), onlyFor: idOf(input.onlyFor) };
  const route = classify(fact);
  if (route === 'log' || route === 'none') return route;
  try {
    const recipients = await partnersOf(fact.actorId, fact.recipientId);
    for (const recipient of recipients) {
      if (String(recipient._id) === String(fact.actorId)) continue;
      if (route === 'grouped') await addToGroup(recipient, fact, now);
      else if (fact.kind === 'task-for-you') await addTaskForYou(recipient, fact, now);
      else await addImmediate(recipient, fact, now);
    }
  } catch (err) {
    console.error(`[avisos] porta do parceiro falhou (${fact.kind}):`, err.message);
  }
  return route;
}

// Ação desfeita antes do envio: sai da lista do agrupado; lista vazia cancela.
async function withdraw({ itemType, itemId, kind }) {
  const pending = await NotificationJob.find({ type: { $in: [GROUP_TYPE, 'E.tarefa-para-voce'] }, status: 'pending', 'facts.itemId': String(itemId) });
  for (const job of pending) {
    const facts = (job.facts || []).filter((f) => !(String(f.itemId) === String(itemId) && (!itemType || f.itemType === itemType) && (!kind || f.kind === kind)));
    if (facts.length === 0) await NotificationJob.updateOne({ _id: job._id }, { $set: { status: 'canceled', reason: 'withdrawn', facts } });
    else await NotificationJob.updateOne({ _id: job._id }, { $set: { facts } });
  }
}

module.exports = { KINDS, classify, partnerDid, withdraw, GROUP_TYPE, GROUP_WINDOW_MS, GROUP_MAX_FACTS, GROUP_MAX_PER_DAY, UNGROUPED_GAP_MS };
