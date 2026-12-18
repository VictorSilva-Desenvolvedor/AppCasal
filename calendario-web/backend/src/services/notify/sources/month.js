// Fonte do mês do Financeiro (catalogo-completo, família D). Vai para os dois.
//
// - D.mes-aberto: dias 3 e 10, 19h, se o mês anterior continua aberto
// - D.contas-mes: dia 1, 9h15, as contas fixas do mês novo (o relógio já
//   copiou as fixas antes de planejar o dia)
// - D.contas-semana: segunda, 9h, as contas dos próximos 7 dias
// - D.pulso: 13h30, em dia com lançamento novo desde ontem, ou na segunda.
//   Quem esconde valores recebe só a porcentagem
const FinanceEntry = require('../../../models/FinanceEntry');
const FinanceMonth = require('../../../models/FinanceMonth');
const { PRIORITY, defineType } = require('../catalog');
const { addDaysToKey, dayOfWeekFromKey, zonedDateTime } = require('../../../utils/dayKey');
const { dateOnlyKey } = require('../../../utils/dateOnly');
const { TIMES } = require('../timetable');
const { money, plural, MONTHS, weekdayName } = require('../wording');
const { openBills, hidesValues, total } = require('./bills');

const HOUR = 60 * 60 * 1000;
const LINK = '/app/financeiro';
const MONDAY = 1;

const monthOf = (dayKey) => ({ year: Number(dayKey.slice(0, 4)), month: Number(dayKey.slice(5, 7)) });
const previousMonth = ({ month, year }) => (month === 1 ? { month: 12, year: year - 1 } : { month: month - 1, year });
const monthStartKey = ({ month, year }) => `${year}-${String(month).padStart(2, '0')}-01`;
const monthEndKey = (m) => {
  const next = m.month === 12 ? { month: 1, year: m.year + 1 } : { month: m.month + 1, year: m.year };
  return addDaysToKey(monthStartKey(next), -1);
};

// Tipo de dia de calendário: monta o texto com os dados de agora, sem item.
function dayType({ code, at, priority = PRIORITY.summary, validityMs = 4 * HOUR, when, load, build, light }) {
  defineType({
    code,
    family: 'D',
    soundGroup: 'sistema',
    priority,
    validityMs,
    light,
    load: async (job) => ({ ...(await load(job.team, job.day, job)), hide: await hidesValues(job.user) }),
    isDone: (data) => !data.ok,
    build: (job, data) => ({ ...build(data, job), link: LINK }),
    planDay: async ({ user, dayKey }) => {
      if (!when(dayKey)) return [];
      const data = await load(user.team, dayKey, { user: user._id });
      if (!data.ok) return [];
      return [{ key: [code, user._id, dayKey].join(':'), sendAt: zonedDateTime(dayKey, TIMES[at]), tag: `${code}:${dayKey}`, link: LINK }];
    },
  });
}

dayType({
  code: 'D.mes-aberto',
  at: 'monthOpen',
  when: (dayKey) => ['03', '10'].includes(dayKey.slice(8, 10)),
  load: async (team, dayKey) => {
    const prev = previousMonth(monthOf(dayKey));
    const record = await FinanceMonth.findOne({ team, ...prev });
    if (!record || record.status !== 'aberto') return { ok: false };
    const unpaid = await openBills(team, monthStartKey(prev), monthEndKey(prev));
    return { ok: true, prev, unpaid: unpaid.length };
  },
  build: ({ prev, unpaid }) => ({
    title: `${MONTHS[prev.month - 1]} ainda está aberto`,
    body: unpaid ? `${plural(unpaid, 'conta', 'contas')} sem pagar.` : 'Todas as contas pagas; dá para fechar.',
    facts: { month: prev.month, year: prev.year, unpaid },
  }),
});

dayType({
  code: 'D.contas-mes',
  at: 'monthBills',
  when: (dayKey) => dayKey.slice(8, 10) === '01',
  load: async (team, dayKey) => {
    const m = monthOf(dayKey);
    const fixed = await FinanceEntry.find({ team, type: 'despesa', nature: { $in: ['fixa', 'a_decidir'] }, wishType: null });
    const bills = fixed
      .map((e) => ({ name: e.description, amount: e.amount, dueKey: dateOnlyKey(e.date) }))
      .filter((b) => b.dueKey >= monthStartKey(m) && b.dueKey <= monthEndKey(m))
      .sort((a, b) => a.dueKey.localeCompare(b.dueKey));
    return { ok: bills.length > 0, m, bills };
  },
  build: ({ m, bills, hide }) => {
    const first = `a primeira vence dia ${Number(bills[0].dueKey.slice(8, 10))}`;
    return {
      title: `${MONTHS[m.month - 1]} abriu com ${plural(bills.length, 'conta fixa', 'contas fixas')}`,
      body: hide ? `${first.charAt(0).toUpperCase()}${first.slice(1)}.` : `${money(total(bills))}; ${first}.`,
      facts: { month: m.month, count: bills.length, total: total(bills) },
    };
  },
});

dayType({
  code: 'D.contas-semana',
  at: 'weekBills',
  when: (dayKey) => dayOfWeekFromKey(dayKey) === MONDAY,
  load: async (team, dayKey) => {
    const bills = await openBills(team, dayKey, addDaysToKey(dayKey, 6));
    return { ok: bills.length > 0, bills };
  },
  build: ({ bills, hide }, job) => {
    const first = bills[0].dueKey === job.day ? 'a primeira vence hoje' : `a primeira vence ${weekdayName(bills[0].dueKey)}`;
    return {
      title: `Esta semana: ${plural(bills.length, 'conta', 'contas')}`,
      body: hide ? `${first.charAt(0).toUpperCase()}${first.slice(1)}.` : `${money(total(bills))}; ${first}.`,
      facts: { week: job.day, count: bills.length, total: total(bills) },
    };
  },
});

async function monthTotals(team, dayKey) {
  const { computeMonthTotals } = require('../../../controllers/financeEntryController');
  const { month, year } = monthOf(dayKey);
  return computeMonthTotals(month, year, null, team);
}

dayType({
  code: 'D.pulso',
  at: 'pulse',
  when: () => true,
  load: async (team, dayKey) => {
    const yesterdayStart = zonedDateTime(addDaysToKey(dayKey, -1), '00:00');
    const todayStart = zonedDateTime(dayKey, '00:00');
    const yesterday = await FinanceEntry.countDocuments({ team, createdAt: { $gte: yesterdayStart, $lt: todayStart } });
    if (yesterday === 0 && dayOfWeekFromKey(dayKey) !== MONDAY) return { ok: false };
    const { totalReceitas, totalDespesas } = await monthTotals(team, dayKey);
    if (!totalDespesas) return { ok: false };
    return { ok: true, m: monthOf(dayKey), spent: totalDespesas, income: totalReceitas, yesterday };
  },
  build: ({ m, spent, income, yesterday, hide }) => {
    const pct = income ? Math.round((spent / income) * 100) : null;
    const yest = yesterday ? `ontem, ${plural(yesterday, 'lançamento', 'lançamentos')}` : 'nenhum lançamento ontem';
    const share = pct === null ? null : `${pct}% do que entrou`;
    const name = MONTHS[m.month - 1];
    return {
      title: hide ? `${name}: ${share || 'gastos do mês'}` : `${name}: ${money(spent)} gastos`,
      body: `${hide ? '' : share ? `${share}; ` : ''}${yest}.`.replace(/^./, (c) => c.toUpperCase()),
      facts: { month: m.month, spent: Math.round(spent * 100) / 100, yesterday },
    };
  },
});
