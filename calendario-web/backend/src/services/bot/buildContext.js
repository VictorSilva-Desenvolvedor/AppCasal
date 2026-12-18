// Monta, a partir do banco, o contexto que acompanha a mensagem no
// `interpret` (forma em context.js). Os IDs do banco viram IDs curtos (H1,
// T1, C1, V1, P1, Q1) e a tradução fica em `refs`, para o código conferir e
// executar o que a IA devolveu. Só entra o que é do espaço do casal; nada de
// senha, dinheiro de lançamentos ou humor.
const User = require('../../models/User');
const Habit = require('../../models/Habit');
const Routine = require('../../models/Routine');
const TaskItem = require('../../models/TaskItem');
const Event = require('../../models/Event');
const Vehicle = require('../../models/Vehicle');
const VehiclePayment = require('../../models/VehiclePayment');
const BotPending = require('../../models/BotPending');
const FinanceEntry = require('../../models/FinanceEntry');
const FinanceCategory = require('../../models/FinanceCategory');
const { normalizeName } = require('./validate');
const { dayKeyFromDate, addDaysToKey } = require('../../utils/dayKey');
const { occurrencesBetween, eventDayKey } = require('../../utils/recurrence');
const { nowFromDate } = require('./context');

// Quantos dias de compromissos vão para a IA. Corte de custo previsto no
// plano: baixar para 7.
const EVENT_DAYS = 14;
const PAYMENTS_PER_VEHICLE = 3;
// Contas que se repetem em aberto (uma por série, a mais antiga) e categorias
// de despesa que vão para a IA: só nomes e datas, sem valores.
const MAX_BILLS = 15;
const BILL_NATURES = ['com_prazo', 'fixa'];

function slug(name) {
  return String(name)
    .split(/\s+/)[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'pessoa';
}

// Pessoas do casal: o id curto é o primeiro nome sem acento ("victor").
function peopleOf(users) {
  const people = {};
  const byUser = {};
  const couple = users.map((u) => {
    let id = slug(u.name);
    for (let n = 2; people[id]; n += 1) id = `${slug(u.name)}${n}`;
    people[id] = String(u._id);
    byUser[String(u._id)] = id;
    return { id, name: u.name, aliases: [...(u.aliases || [])] };
  });
  return { couple, people, byUser };
}

function openPendingQuery(team, userId, now) {
  return BotPending.findOne({ team, user: userId, expiresAt: { $gt: now } });
}

// `pending`: a pergunta a que a mensagem responde, quando vem ligada a ela
// (`replyTo`). Entra como se fosse de quem manda, porque é quem está
// respondendo (a IA só responde pergunta de quem mandou).
async function buildContext({ team, senderId, now = new Date(), pending } = {}) {
  const today = dayKeyFromDate(now);
  const users = await User.find({ team }).sort({ createdAt: 1 }).select('name aliases');
  const { couple, people, byUser } = peopleOf(users);
  const sender = byUser[String(senderId)];

  const items = {};

  // Rotinas vivas (habito-tarefa): R1, R2… O hábito de cada uma aponta para ela.
  const routineDocs = await Routine.find({ team, archived: false }).sort({ createdAt: 1 });
  const routineIdOf = {};
  const routines = routineDocs.map((r, i) => {
    const id = `R${i + 1}`;
    items[id] = { model: 'Routine', id: String(r._id), name: r.name, owner: String(r.owner) };
    if (r.habit) routineIdOf[String(r.habit)] = id;
    return { id, name: r.name, owner: byUser[String(r.owner)] || null, daysOfWeek: r.daysOfWeek, time: r.time };
  });

  const habits = (await Habit.find({ team, active: true }).sort({ createdAt: 1 })).map((h, i) => {
    const id = `H${i + 1}`;
    items[id] = {
      model: 'Habit',
      id: String(h._id),
      name: h.name,
      habitType: h.type,
      owner: h.owner ? String(h.owner) : null,
      quantity: h.goalType === 'quantitativo',
    };
    const entry = {
      id,
      name: h.name,
      owner: h.type === 'individual' && h.owner ? byUser[String(h.owner)] || null : null,
      mode: h.goalType === 'quantitativo' ? 'quantity' : 'check',
    };
    // Hábito de rotina: marca qualquer dia desta semana até hoje.
    if (routineIdOf[String(h._id)]) entry.routine = routineIdOf[String(h._id)];
    return entry;
  });

  const tasks = (await TaskItem.find({ team, completed: false }).sort({ kind: 1, period: 1, order: 1, createdAt: 1 })).map(
    (t, i) => {
      const id = `T${i + 1}`;
      items[id] = { model: 'TaskItem', id: String(t._id), title: t.title };
      return { id, title: t.title, kind: t.kind, period: t.period || 'dia-todo', owner: byUser[String(t.belongsTo)] || null };
    }
  );

  const lastDay = addDaysToKey(today, EVENT_DAYS);
  const candidates = await Event.find({
    team,
    date: { $lte: new Date(`${lastDay}T00:00:00Z`) },
    $or: [
      { date: { $gte: new Date(`${today}T00:00:00Z`) } },
      { recurring: true },
      { 'recurrenceRule.frequency': { $in: ['daily', 'weekly', 'monthly', 'yearly'] } },
    ],
  });
  const events = occurrencesBetween(candidates, today, lastDay).map(({ event, day }, i) => {
    const id = `C${i + 1}`;
    items[id] = {
      model: 'Event',
      id: String(event._id),
      title: event.title,
      date: eventDayKey(event.date),
      day,
      time: event.time || '',
      recurring: (event.recurrenceRule?.frequency || 'none') !== 'none',
    };
    return { id, title: event.title, date: day, time: event.time || '' };
  });

  const vehicles = [];
  let paymentCount = 0;
  const vehicleDocs = await Vehicle.find({ team }).sort({ createdAt: 1 }).select('name');
  for (const [i, v] of vehicleDocs.entries()) {
    const pendingPayments = await VehiclePayment.find({ team, vehicle: v._id, status: 'pendente' })
      .sort({ dueDate: 1 })
      .limit(PAYMENTS_PER_VEHICLE);
    if (!pendingPayments.length) continue;
    const vehicleId = `V${i + 1}`;
    items[vehicleId] = { model: 'Vehicle', id: String(v._id), name: v.name };
    vehicles.push({
      id: vehicleId,
      name: v.name,
      payments: pendingPayments.map((p) => {
        paymentCount += 1;
        const id = `P${paymentCount}`;
        items[id] = { model: 'VehiclePayment', id: String(p._id), label: p.description, vehicleId: String(v._id) };
        return { id, label: p.description, dueDate: p.dueDate.toISOString().slice(0, 10), amount: p.amount };
      }),
    });
  }

  // Contas em aberto: a mais antiga de cada série (o "paguei a vps").
  const openBills = await FinanceEntry.find({ team, type: 'despesa', nature: { $in: BILL_NATURES }, $expr: { $lt: ['$paidAmount', '$amount'] } })
    .sort({ date: 1 })
    .select('description date recurringRootId');
  const seenSeries = new Set();
  const bills = [];
  for (const entry of openBills) {
    const series = String(entry.recurringRootId || entry._id);
    if (seenSeries.has(series)) continue;
    seenSeries.add(series);
    if (bills.length >= MAX_BILLS) break;
    const id = `B${bills.length + 1}`;
    items[id] = { model: 'FinanceEntry', id: String(entry._id), label: entry.description };
    bills.push({ id, label: entry.description, dueDate: entry.date.toISOString().slice(0, 10) });
  }

  const categoryDocs = await FinanceCategory.find({ team, type: 'despesa' }).sort({ name: 1 }).select('name');
  const categories = {};
  for (const c of categoryDocs) categories[normalizeName(c.name)] = String(c._id);

  const open = pending === undefined ? await openPendingQuery(team, senderId, now) : pending;
  const refs = { items, people, byUser, sender: String(senderId), pending: {}, categories };
  let contextPending = null;
  if (open) {
    refs.pending.Q1 = String(open._id);
    contextPending = { id: 'Q1', from: sender, question: open.question, draft: open.draft };
  }

  const context = {
    now: nowFromDate(now),
    sender,
    couple,
    habits,
    routines,
    tasks,
    events,
    vehicles,
    watchlist: [],
    bills,
    financeCategories: categoryDocs.map((c) => c.name),
    pending: contextPending,
  };
  return { context, refs };
}

module.exports = { buildContext, EVENT_DAYS };
