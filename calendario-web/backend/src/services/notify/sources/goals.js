// Fonte de metas e reembolsos (catalogo-completo, família D).
//
// - D.meta-marco: objetivo cruza 25, 50, 75 ou 100%; parcelamento: parcela
//   nova paga. Uma vez por marco (a chave não tem dia); se o valor voltou
//   abaixo do marco antes do envio, não sai. Vai para os dois.
// - D.reembolso-novo: reembolso criado (à mão ou pela divisão de uma
//   despesa). Vai para quem deve, se não foi quem criou.
// - D.reembolso-quitado: reembolso quitado. Vai para o outro do par.
// - D.reembolso-parado: 7 e 30 dias em aberto, para quem deve.
// - D.acerto: sexta, 18h, se o saldo entre os dois não é zero; o mesmo saldo
//   não se repete (o fato só volta se o saldo mudar).
const FinanceGoal = require('../../../models/FinanceGoal');
const Reimbursement = require('../../../models/Reimbursement');
const User = require('../../../models/User');
const { PRIORITY, defineType } = require('../catalog');
const { daysBetweenKeys, dayKeyFromDate, dayOfWeekFromKey, zonedDateTime } = require('../../../utils/dayKey');
const { TIMES, PARTNER_DELAY_MS } = require('../timetable');
const { money, plural } = require('../wording');
const { hidesValues } = require('./bills');

const HOUR = 60 * 60 * 1000;
const LINK = '/app/financeiro';
const MARKS = [25, 50, 75, 100];
const MARK_LABEL = { 25: 'um quarto do caminho', 50: 'metade do caminho', 75: 'três quartos do caminho', 100: 'meta batida' };

// Hora de um aviso de reação: logo depois do fato, mas nunca antes das 8h.
function reactionTime(at, dayKey) {
  const after = new Date(new Date(at).getTime() + PARTNER_DELAY_MS);
  const morning = zonedDateTime(dayKey, '08:00');
  return after > morning ? after : morning;
}

function goalMark(goal) {
  if (goal.type === 'parcelamento' && goal.totalInstallments) return { kind: 'installment', value: goal.paidInstallments };
  if (!goal.targetAmount) return null;
  const pct = (goal.currentAmount / goal.targetAmount) * 100;
  const reached = MARKS.filter((m) => pct >= m);
  return reached.length ? { kind: 'percent', value: reached[reached.length - 1] } : null;
}

// Arquivado (até uma data) não avisa.
function goalIsActive(goal, now = new Date()) {
  return !(goal.archivedUntil && new Date(goal.archivedUntil) > now);
}

defineType({
  code: 'D.meta-marco',
  family: 'D',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 14 * HOUR,
  load: async (job) => {
    const goal = await FinanceGoal.findById(job.itemId);
    if (!goal || !goalIsActive(goal)) return null;
    return { goal, hide: await hidesValues(job.user) };
  },
  // O valor voltou abaixo do marco.
  isDone: ({ goal }, job) => (goalMark(goal)?.value ?? 0) < job.basis.value,
  build: (job, { goal, hide }) => {
    if (job.basis.kind === 'installment') {
      return {
        title: `${goal.name}: parcela ${job.basis.value} de ${goal.totalInstallments} paga`,
        body: job.basis.value >= goal.totalInstallments ? 'Era a última.' : `Faltam ${goal.totalInstallments - job.basis.value}.`,
        link: LINK,
        facts: { goal: goal.name, paid: job.basis.value, total: goal.totalInstallments },
      };
    }
    return {
      title: `${goal.name}: ${MARK_LABEL[job.basis.value]}`,
      body: hide ? `${job.basis.value}% do objetivo.` : `${money(goal.currentAmount)} de ${money(goal.targetAmount)}.`,
      link: LINK,
      facts: { goal: goal.name, mark: job.basis.value },
    };
  },
  planDay: async ({ user, dayKey, now }) => {
    const goals = await FinanceGoal.find({ team: user.team });
    const entries = [];
    for (const goal of goals) {
      const mark = goalMark(goal);
      if (!mark || mark.value === 0 || !goalIsActive(goal, now)) continue;
      // Só o que mudou hoje: um objetivo antigo não avisa de novo a cada dia.
      if (dayKeyFromDate(goal.updatedAt) !== dayKey) continue;
      entries.push({
        key: ['D.meta-marco', user._id, goal._id, mark.kind, mark.value].join(':'),
        itemType: 'FinanceGoal',
        itemId: goal._id,
        basis: mark,
        sendAt: reactionTime(goal.updatedAt, dayKey),
        tag: `D.meta:${goal._id}`,
        link: LINK,
      });
    }
    return entries;
  },
});

const nameOf = async (id) => (await User.findById(id, 'name'))?.name || 'seu par';
const same = (a, b) => String(a?._id || a) === String(b?._id || b);

async function loadReimbursement(job) {
  const r = await Reimbursement.findById(job.itemId);
  if (!r) return null;
  return { r, hide: await hidesValues(job.user) };
}

defineType({
  code: 'D.reembolso-novo',
  family: 'D',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 6 * HOUR,
  load: loadReimbursement,
  isDone: ({ r }) => r.status !== 'pendente',
  build: async (job, { r, hide }) => {
    const to = await nameOf(r.owedTo);
    return {
      title: hide ? `Você deve um reembolso à ${to}` : `Você deve ${money(r.amount)} à ${to}`,
      body: `${r.description}.`,
      link: LINK,
      facts: { to, amount: r.amount, description: r.description },
    };
  },
  planDay: async ({ user, dayKey }) => {
    const list = await Reimbursement.find({ team: user.team, owedBy: user._id, status: 'pendente', creator: { $ne: user._id } });
    return list
      .filter((r) => dayKeyFromDate(r.createdAt) === dayKey)
      .map((r) => ({
        key: ['D.reembolso-novo', user._id, r._id].join(':'),
        itemType: 'Reimbursement',
        itemId: r._id,
        sendAt: reactionTime(r.createdAt, dayKey),
        tag: `D.reembolso:${r._id}`,
        link: LINK,
      }));
  },
});

defineType({
  code: 'D.reembolso-quitado',
  family: 'D',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 6 * HOUR,
  load: loadReimbursement,
  isDone: ({ r }) => r.status !== 'quitado',
  build: async (job, { r, hide }) => {
    const who = await nameOf(r.settledBy);
    return {
      title: hide ? `${who} quitou um reembolso` : `${who} quitou ${money(r.amount)}`,
      body: `${r.description}.`,
      link: LINK,
      facts: { who, amount: r.amount, description: r.description },
    };
  },
  planDay: async ({ user, dayKey }) => {
    const list = await Reimbursement.find({
      team: user.team,
      status: 'quitado',
      settledAt: { $ne: null },
      settledBy: { $nin: [null, user._id] },
      $or: [{ owedBy: user._id }, { owedTo: user._id }],
    });
    return list
      .filter((r) => dayKeyFromDate(r.settledAt) === dayKey)
      .map((r) => ({
        key: ['D.reembolso-quitado', user._id, r._id].join(':'),
        itemType: 'Reimbursement',
        itemId: r._id,
        sendAt: reactionTime(r.settledAt, dayKey),
        tag: `D.reembolso:${r._id}`,
        link: LINK,
      }));
  },
});

const STALE_DAYS = [7, 30];
defineType({
  code: 'D.reembolso-parado',
  family: 'D',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 4 * HOUR,
  load: loadReimbursement,
  isDone: ({ r }) => r.status !== 'pendente',
  build: async (job, { r, hide }) => {
    const to = await nameOf(r.owedTo);
    return {
      title: `Reembolso aberto há ${job.basis.days} dias`,
      body: hide ? `${r.description}, para ${to}.` : `${money(r.amount)} à ${to}.`,
      link: LINK,
      facts: { description: r.description, days: job.basis.days },
    };
  },
  planDay: async ({ user, dayKey }) => {
    const list = await Reimbursement.find({ team: user.team, owedBy: user._id, status: 'pendente' });
    return list
      .map((r) => ({ r, days: daysBetweenKeys(dayKeyFromDate(r.createdAt), dayKey) }))
      .filter(({ days }) => STALE_DAYS.includes(days))
      .map(({ r, days }) => ({
        key: ['D.reembolso-parado', user._id, r._id, days].join(':'),
        itemType: 'Reimbursement',
        itemId: r._id,
        basis: { days },
        sendAt: zonedDateTime(dayKey, TIMES.goalsAndDebts),
        tag: `D.reembolso:${r._id}`,
        link: LINK,
      }));
  },
});

// Saldo entre a pessoa e o par: positivo = o par deve à pessoa.
async function balanceFor(user) {
  const pending = await Reimbursement.find({ team: user.team, status: 'pendente', $or: [{ owedBy: user._id }, { owedTo: user._id }] });
  let balance = 0;
  for (const r of pending) balance += same(r.owedTo, user) ? r.amount : -r.amount;
  const other = pending.find(Boolean);
  const partnerId = other && (same(other.owedTo, user) ? other.owedBy : other.owedTo);
  return { balance: Math.round(balance * 100) / 100, count: pending.length, partnerId };
}

const FRIDAY = 5;
defineType({
  code: 'D.acerto',
  family: 'D',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 3 * HOUR,
  // O mesmo saldo não volta: o fato só sai de novo se o saldo mudar.
  factRepeatDays: 90,
  load: async (job) => {
    const user = await User.findById(job.user);
    if (!user) return null;
    return { ...(await balanceFor(user)), hide: await hidesValues(job.user) };
  },
  isDone: (data) => data.balance === 0,
  build: async (job, data) => {
    const partner = await nameOf(data.partnerId);
    const value = money(Math.abs(data.balance));
    const title = data.balance > 0 ? `Entre vocês: ${partner} te deve ${value}` : `Entre vocês: você deve ${value} à ${partner}`;
    return {
      title: data.hide ? `Entre vocês: há ${plural(data.count, 'reembolso', 'reembolsos')} em aberto` : title,
      body: `${plural(data.count, 'reembolso', 'reembolsos')} em aberto.`,
      link: LINK,
      facts: { balance: data.balance },
    };
  },
  planDay: async ({ user, dayKey }) => {
    if (dayOfWeekFromKey(dayKey) !== FRIDAY) return [];
    if ((await balanceFor(user)).balance === 0) return [];
    return [{ key: ['D.acerto', user._id, dayKey].join(':'), sendAt: zonedDateTime(dayKey, TIMES.settle), tag: 'D.acerto', link: LINK }];
  },
});

module.exports = { goalMark, balanceFor, reactionTime };
