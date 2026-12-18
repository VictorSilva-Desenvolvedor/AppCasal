// Fonte de contas (catalogo-completo, família D): parcela de veículo pendente
// e despesa do Financeiro ainda não paga (o mesmo critério da aba "Pagar
// contas"). As duas chegam aos dois do casal; paga por qualquer um, some.
//
// - D.conta-vespera: 18h da véspera; duas ou mais viram um aviso só
// - D.conta-hoje: 9h do dia; três ou mais viram um aviso só
// - D.conta-atrasada: 10h do dia seguinte e do quinto dia
//
// O aviso relê a conta na hora de enviar: paga, apagada ou com a data mudada,
// não sai (a data mudada é replanejada pelo itemChanged da rota).
const VehiclePayment = require('../../../models/VehiclePayment');
const FinanceEntry = require('../../../models/FinanceEntry');
const Settings = require('../../../models/Settings');
const { PRIORITY, BUTTONS, defineType } = require('../catalog');
const { addDaysToKey, zonedDateTime } = require('../../../utils/dayKey');
const { dateOnlyKey } = require('../../../utils/dateOnly');
const { TIMES } = require('../timetable');
const { money, joinList, plural } = require('../wording');

const HOUR = 60 * 60 * 1000;
const LINK = { VehiclePayment: '/app/veiculos', FinanceEntry: '/app/financeiro' };

function fromPayment(p) {
  return { itemType: 'VehiclePayment', id: p._id, name: p.description, amount: p.amount, dueKey: dateOnlyKey(p.dueDate), open: p.status === 'pendente' };
}
function fromEntry(e) {
  return {
    itemType: 'FinanceEntry',
    id: e._id,
    name: e.description,
    amount: Math.max(0, e.amount - (e.paidAmount || 0)),
    dueKey: dateOnlyKey(e.date),
    open: e.type === 'despesa' && !e.wishType && (e.paidAmount || 0) < e.amount,
  };
}

// As despesas fixas do mês só nascem quando alguém abre o Financeiro. O
// relógio garante o mês de cada casal antes de planejar o dia (clock.js,
// "planejar-o-dia"); o replanejamento de cada ação não cria mês (exigido aqui:
// o arquivo da rota chama a fila).
async function ensureMonth(team) {
  try {
    await require('../../../controllers/financeMonthController').ensureCurrentMonth(team);
  } catch (err) {
    console.error('[avisos] cópia das fixas do mês falhou:', err.message);
  }
}

async function ensureMonthsForAllTeams() {
  const User = require('../../../models/User');
  for (const team of await User.distinct('team')) await ensureMonth(team);
}

// Contas em aberto do casal com vencimento entre dois dias (inclusive).
async function openBills(team, fromKey, toKey = fromKey) {
  // Folga de um dia nas pontas: o dia certo vem dos dígitos (dateOnlyKey).
  const from = zonedDateTime(addDaysToKey(fromKey, -1), '00:00');
  const to = zonedDateTime(addDaysToKey(toKey, 2), '00:00');
  const [payments, entries] = await Promise.all([
    VehiclePayment.find({ team, status: 'pendente', dueDate: { $gte: from, $lt: to } }),
    FinanceEntry.find({ team, type: 'despesa', wishType: null, date: { $gte: from, $lt: to } }),
  ]);
  return [...payments.map(fromPayment), ...entries.map(fromEntry)]
    .filter((b) => b.open && b.dueKey >= fromKey && b.dueKey <= toKey)
    .sort((a, b) => a.dueKey.localeCompare(b.dueKey) || a.name.localeCompare(b.name));
}

async function loadBill(itemType, id) {
  if (itemType === 'VehiclePayment') {
    const p = await VehiclePayment.findById(id);
    return p && fromPayment(p);
  }
  const e = await FinanceEntry.findById(id);
  return e && fromEntry(e);
}

async function hidesValues(user) {
  const settings = await Settings.findOne({ user }).select('hideFinanceValues').lean();
  return Boolean(settings?.hideFinanceValues);
}

const total = (bills) => bills.reduce((sum, b) => sum + b.amount, 0);

// "Pagar" pelo aviso: só onde existe a ação (parcela). Despesa abre o item.
const billButtons = {
  buttons: (job) => (job.itemType === 'VehiclePayment' ? [{ code: 'done', label: 'Paguei' }, BUTTONS.open] : [BUTTONS.open]),
  onAction: {
    done: async ({ job, actor }) => {
      const { payVehiclePayment } = require('../../actions/payVehiclePayment');
      await payVehiclePayment(actor, { paymentId: job.itemId });
      return { message: 'Parcela paga.' };
    },
  },
};

// Um tipo de conta: `dueOffsets` diz quantos dias o vencimento fica depois do
// dia do aviso (1 = véspera, 0 = hoje, -1 e -5 = atrasada). Com `groupFrom`
// contas ou mais no mesmo vencimento, sai um aviso só, agrupado; abaixo
// disso, um por conta.
function billType({ code, at, dueOffsets, groupFrom = Infinity, single, grouped }) {
  defineType({
    code,
    family: 'D',
    soundGroup: 'atencao',
    priority: PRIORITY.money,
    validityMs: 4 * HOUR,
    ...billButtons,
    load: async (job) => {
      const dueKey = job.basis.due;
      const hide = await hidesValues(job.user);
      if (job.basis.grouped) return { hide, bills: await openBills(job.team, dueKey) };
      const bill = await loadBill(job.itemType, job.itemId);
      if (!bill) return null;
      const sameDay = await openBills(job.team, dueKey);
      return { hide, bill, sameDayCount: sameDay.length };
    },
    isDone: (data, job) => {
      if (job.basis.grouped) return data.bills.length < groupFrom;
      return !data.bill.open || data.sameDayCount >= groupFrom;
    },
    basisOf: (data, job) => (job.basis.grouped ? job.basis : { ...job.basis, due: data.bill.dueKey }),
    build: (job, data) => {
      const lag = job.basis.lag;
      if (job.basis.grouped) {
        const text = grouped(data.bills, data.hide, lag);
        return { ...text, link: '/app/financeiro', facts: { due: job.basis.due, bills: data.bills.map((b) => [b.name, b.amount]) } };
      }
      const text = single(data.bill, data.hide, lag);
      return { ...text, link: LINK[data.bill.itemType], facts: { due: data.bill.dueKey, bill: data.bill.name, amount: data.bill.amount } };
    },
    planDay: async ({ user, dayKey }) => {
      const entries = [];
      for (const offset of dueOffsets) {
        const due = addDaysToKey(dayKey, offset);
        const bills = await openBills(user.team, due);
        if (bills.length === 0) continue;
        const base = { sendAt: zonedDateTime(dayKey, TIMES[at]), expiresAt: zonedDateTime(dayKey, TIMES.billUntil) };
        if (bills.length >= groupFrom) {
          entries.push({
            ...base,
            key: [code, user._id, dayKey, due].join(':'),
            basis: { due, grouped: true, lag: -offset },
            tag: `D.conta:${dayKey}`,
            link: '/app/financeiro',
          });
          continue;
        }
        for (const bill of bills) {
          entries.push({
            ...base,
            key: [code, user._id, bill.id, dayKey].join(':'),
            itemType: bill.itemType,
            itemId: bill.id,
            basis: { due, grouped: false, lag: -offset },
            tag: `D.conta:${bill.id}`,
            link: LINK[bill.itemType],
          });
        }
      }
      return entries;
    },
  });
}

const valueLine = (amount, hide, suffix = '') => (hide ? `Valor escondido${suffix}.` : `${money(amount)}${suffix}.`);
const names = (bills) => joinList(bills.map((b) => b.name));

billType({
  code: 'D.conta-vespera',
  at: 'billEve',
  dueOffsets: [1],
  groupFrom: 2,
  single: (bill, hide) => ({ title: `Amanhã vence: ${bill.name}`, body: valueLine(bill.amount, hide) }),
  grouped: (bills, hide) => ({
    title: `Amanhã vencem ${plural(bills.length, 'conta', 'contas')}`,
    body: hide ? `${names(bills)}.` : `${names(bills)}; ${money(total(bills))}.`,
  }),
});

billType({
  code: 'D.conta-hoje',
  at: 'billToday',
  dueOffsets: [0],
  groupFrom: 3,
  single: (bill, hide) => ({ title: `Vence hoje: ${bill.name}`, body: valueLine(bill.amount, hide) }),
  grouped: (bills, hide) => ({
    title: `Vencem hoje ${plural(bills.length, 'conta', 'contas')}`,
    body: hide ? `${names(bills)}.` : `${names(bills)}; ${money(total(bills))}.`,
  }),
});

const lateLabel = (lag) => (lag === 1 ? 'Venceu ontem' : `Venceu há ${lag} dias`);
billType({
  code: 'D.conta-atrasada',
  at: 'billLate',
  dueOffsets: [-1, -5],
  single: (bill, hide, lag) => ({ title: `${lateLabel(lag)}: ${bill.name}`, body: valueLine(bill.amount, hide, ' ainda em aberto') }),
  grouped: () => null,
});

module.exports = { openBills, hidesValues, ensureMonth, ensureMonthsForAllTeams, total };
