// Consulta de contas e parcelas (consultas-do-robo): contas em aberto do
// Financeiro (fixas e com prazo, só a mais antiga em aberto de cada série,
// como em "Contas em aberto" do contexto) e parcelas de veículo pendentes,
// com vencimento até o fim do período. As atrasadas vêm sempre, primeiro.
// O Financeiro é dos dois: no grupo, o mesmo que no app (nome e valor).
const FinanceEntry = require('../../../models/FinanceEntry');
const Vehicle = require('../../../models/Vehicle');
const VehiclePayment = require('../../../models/VehiclePayment');
const { addDaysToKey } = require('../../../utils/dayKey');

const BILL_NATURES = ['com_prazo', 'fixa'];

async function queryBills({ team, to, today }) {
  const limit = new Date(`${addDaysToKey(to, 1)}T00:00:00Z`);
  const items = [];

  const open = await FinanceEntry.find({
    team,
    type: 'despesa',
    nature: { $in: BILL_NATURES },
    $expr: { $lt: ['$paidAmount', '$amount'] },
  })
    .sort({ date: 1 })
    .select('description date amount paidAmount recurringRootId');
  const seen = new Set();
  for (const entry of open) {
    const series = String(entry.recurringRootId || entry._id);
    if (seen.has(series)) continue;
    seen.add(series);
    if (entry.date >= limit) continue;
    items.push({ title: entry.description, day: entry.date.toISOString().slice(0, 10), amount: entry.amount - (entry.paidAmount || 0) });
  }

  const payments = await VehiclePayment.find({ team, status: 'pendente', dueDate: { $lt: limit } }).sort({ dueDate: 1 });
  if (payments.length) {
    const vehicles = await Vehicle.find({ _id: { $in: payments.map((p) => p.vehicle) } }).select('name');
    const nameOf = new Map(vehicles.map((v) => [String(v._id), v.name]));
    for (const p of payments) {
      const vehicle = nameOf.get(String(p.vehicle));
      items.push({ title: vehicle ? `${p.description} de ${vehicle}` : p.description, day: p.dueDate.toISOString().slice(0, 10), amount: p.amount });
    }
  }

  items.sort((a, b) => a.day.localeCompare(b.day));
  return { items: items.map((i) => ({ ...i, late: i.day < today })) };
}

module.exports = { queryBills };
