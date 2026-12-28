// As ferramentas de leitura do robô autônomo (robo-autonomo), a parte que lê
// o banco: só `find`, `countDocuments` e `lean`, sempre com o espaço do casal
// no filtro. Nenhuma função daqui grava (há teste que confere). As linhas
// saem na forma que present.js filtra e escreve.
//
// `env` (ver present.js) e `refs` (buildContext): a tradução dos ids do banco
// para os ids curtos (pessoas, itens já no contexto).
const User = require('../../../models/User');
const TaskItem = require('../../../models/TaskItem');
const Habit = require('../../../models/Habit');
const HabitCheckin = require('../../../models/HabitCheckin');
const Event = require('../../../models/Event');
const FinanceEntry = require('../../../models/FinanceEntry');
const FinanceCategory = require('../../../models/FinanceCategory');
const WatchlistItem = require('../../../models/WatchlistItem');
const WatchlistRating = require('../../../models/WatchlistRating');
const Vehicle = require('../../../models/Vehicle');
const VehicleMaintenance = require('../../../models/VehicleMaintenance');
const VehiclePayment = require('../../../models/VehiclePayment');
const EmotionEntry = require('../../../models/EmotionEntry');
const BotMessage = require('../../../models/BotMessage');
const { occurrencesBetween } = require('../../../utils/recurrence');
const { addDaysToKey, dayKeyFromDate, timeKeyFromDate } = require('../../../utils/dayKey');
const { pausedUntil } = require('../../../utils/pause');
const { rangeOf } = require('./present');

// Até quantos dias para trás e para frente uma consulta lê (um ano).
const MAX_SPAN_DAYS = 400;
const MAX_ROWS = 500;

const dayOf = (date) => (date ? new Date(date).toISOString().slice(0, 10) : null);

// O id curto de um item que já está no contexto (T1, H2…), ou null.
function shortIdOf(refs, model, dbId) {
  const id = String(dbId);
  for (const [short, ref] of Object.entries(refs.items || {})) {
    if (ref.model === model && ref.id === id) return short;
  }
  return null;
}

function personOf(refs, userId) {
  return userId ? refs.byUser[String(userId)] || null : null;
}

function clampRange({ from, to }, today) {
  return {
    from: from || addDaysToKey(today, -MAX_SPAN_DAYS),
    to: to || addDaysToKey(today, MAX_SPAN_DAYS),
  };
}

const FETCH = {
  async tasks({ team, refs, today }) {
    const docs = await TaskItem.find({ team }).sort({ kind: 1, period: 1, order: 1 }).limit(MAX_ROWS).lean();
    return docs.map((t) => ({
      id: shortIdOf(refs, 'TaskItem', t._id),
      title: t.title,
      kind: t.kind,
      period: t.period || 'dia-todo',
      owner: personOf(refs, t.belongsTo),
      completed: Boolean(t.completed),
      pausedUntil: pausedUntil(t, today),
    }));
  },

  async habits({ team, refs, range, today }) {
    const { from, to } = range;
    const end = to && to < today ? to : today;
    const users = await User.find({ team }).select('_id').lean();
    const habits = await Habit.find({ team }).lean();
    const checkins = await HabitCheckin.find({ habit: { $in: habits.map((h) => h._id) }, day: { $gte: from, $lte: end } }).select('habit user day value').lean();
    const { isDayExpected } = require('../../habitStreakService');
    const rows = [];
    for (const h of habits) {
      if (!h.active && !checkins.some((c) => String(c.habit) === String(h._id))) continue;
      const people = h.type === 'individual' && h.owner ? [String(h.owner)] : users.map((u) => String(u._id));
      const createdDay = dayKeyFromDate(h.createdAt || new Date(0));
      for (const userId of people) {
        let expected = 0;
        let done = 0;
        let lastDone = null;
        for (let day = from > createdDay ? from : createdDay; day <= end; day = addDaysToKey(day, 1)) {
          const isExpected = h.frequency ? isDayExpected(h, day) : true;
          const mine = checkins.filter((c) => String(c.habit) === String(h._id) && String(c.user) === userId && c.day === day);
          const ok = mine.some((c) => h.goalType !== 'quantitativo' || !h.targetValue || (c.value || 0) >= h.targetValue);
          if (isExpected) expected += 1;
          if (ok) {
            done += 1;
            lastDone = day;
          }
        }
        rows.push({
          id: shortIdOf(refs, 'Habit', h._id),
          habit: h.name,
          owner: h.type === 'individual' ? personOf(refs, h.owner) : null,
          person: personOf(refs, userId),
          expected,
          done: Math.min(done, Math.max(expected, done)),
          streak: h.currentStreak || 0,
          lastDone,
        });
      }
    }
    return rows;
  },

  async events({ team, refs, range, today }) {
    const { from, to } = clampRange(range, today);
    const candidates = await Event.find({
      team,
      date: { $lt: new Date(`${addDaysToKey(to, 1)}T00:00:00Z`) },
      $or: [
        { date: { $gte: new Date(`${from}T00:00:00Z`) } },
        { recurring: true },
        { 'recurrenceRule.frequency': { $in: ['daily', 'weekly', 'monthly', 'yearly'] } },
      ],
    }).lean();
    return occurrencesBetween(candidates, from, to)
      .slice(0, MAX_ROWS)
      .map(({ event, day }) => ({
        dbId: String(event._id),
        recurring: (event.recurrenceRule?.frequency || 'none') !== 'none',
        title: event.title,
        day,
        time: event.time || '',
        onlyFor: personOf(refs, event.onlyFor),
      }));
  },

  async finance({ team, refs, range, today }) {
    const { from, to } = clampRange(range, today);
    const docs = await FinanceEntry.find({
      team,
      date: { $gte: new Date(`${from}T00:00:00Z`), $lt: new Date(`${addDaysToKey(to, 1)}T00:00:00Z`) },
    })
      .sort({ date: 1 })
      .limit(MAX_ROWS)
      .lean();
    const categoryIds = [...new Set(docs.map((d) => d.category).filter(Boolean).map(String))];
    const categories = new Map(
      (await FinanceCategory.find({ team, _id: { $in: categoryIds } }).select('name').lean()).map((c) => [String(c._id), c.name])
    );
    return docs.map((f) => ({
      dbId: String(f._id),
      id: shortIdOf(refs, 'FinanceEntry', f._id),
      description: f.description,
      amount: f.amount,
      paidAmount: f.paidAmount || 0,
      day: dayOf(f.date),
      type: f.type,
      person: personOf(refs, f.paidBy),
      category: f.category ? categories.get(String(f.category)) || null : null,
      nature: f.nature,
    }));
  },

  async bills({ team, range, today }) {
    const { queryBills } = require('../queries/bills');
    const { items } = await queryBills({ team, to: range.to || addDaysToKey(today, 30), today });
    return items.map((b) => ({ description: b.title, day: b.day, amount: b.amount, vehicle: null }));
  },

  async watchlist({ team, refs }) {
    const docs = await WatchlistItem.find({ team }).sort({ createdAt: -1 }).limit(MAX_ROWS).lean();
    const ratings = await WatchlistRating.find({ item: { $in: docs.map((d) => d._id) } }).select('item user hearts').lean();
    const ratingOf = new Map();
    for (const r of ratings) {
      const list = ratingOf.get(String(r.item)) || [];
      list.push(`${personOf(refs, r.user) || 'alguém'} ${r.hearts}/5`);
      ratingOf.set(String(r.item), list);
    }
    return docs.map((w) => ({
      id: shortIdOf(refs, 'WatchlistItem', w._id),
      title: w.title,
      mediaType: w.type,
      status: w.status === 'visto_ouvido' ? 'visto' : 'pendente',
      rating: (ratingOf.get(String(w._id)) || []).join(', ') || null,
    }));
  },

  async vehicles({ team, refs }) {
    const vehicles = await Vehicle.find({ team }).lean();
    const names = new Map(vehicles.map((v) => [String(v._id), v.name]));
    const rows = vehicles.map((v) => ({
      id: shortIdOf(refs, 'Vehicle', v._id),
      vehicle: v.name,
      kind: 'veiculo',
      odometer: v.currentOdometer || 0,
    }));
    const maintenance = await VehicleMaintenance.find({ team }).sort({ completedAt: -1, dueDate: 1 }).limit(MAX_ROWS).lean();
    for (const m of maintenance) {
      rows.push({
        vehicle: names.get(String(m.vehicle)) || 'veículo',
        kind: 'manutencao',
        title: m.title,
        day: dayOf(m.completedAt || m.dueDate),
        status: m.status === 'concluido' ? 'feita' : 'pendente',
        amount: m.cost || null,
        odometer: m.completedOdometer || m.dueOdometer || null,
      });
    }
    const payments = await VehiclePayment.find({ team }).sort({ dueDate: 1 }).limit(MAX_ROWS).lean();
    for (const p of payments) {
      rows.push({
        vehicle: names.get(String(p.vehicle)) || 'veículo',
        kind: 'parcela',
        title: p.description,
        day: dayOf(p.dueDate),
        status: p.status === 'pago' ? 'paga' : 'pendente',
        amount: p.amount,
      });
    }
    return rows;
  },

  async emotions({ team, refs, range, today }) {
    const { from, to } = clampRange(range, today);
    const docs = await EmotionEntry.find({ team, day: { $gte: from, $lte: to } }).sort({ day: 1 }).limit(MAX_ROWS).lean();
    return docs.map((e) => ({
      person: personOf(refs, e.user),
      day: e.day,
      period: e.period,
      emotion: e.emotion,
      intensity: e.intensity,
      reasons: e.reasons || [],
    }));
  },

  async messages({ team, refs, range, today }) {
    const { from, to } = clampRange(range, today);
    const docs = await BotMessage.find({
      team,
      createdAt: { $gte: new Date(`${from}T00:00:00Z`), $lt: new Date(`${addDaysToKey(to, 2)}T00:00:00Z`) },
    })
      .sort({ createdAt: -1 })
      .limit(200)
      .select('author role text reply createdAt')
      .lean();
    return docs.reverse().map((m) => ({
      day: dayKeyFromDate(m.createdAt),
      time: timeKeyFromDate(m.createdAt),
      who: m.role === 'bot' ? 'robo' : personOf(refs, m.author),
      text: m.role === 'bot' ? '' : m.text,
      reply: m.role === 'bot' ? m.text : m.reply,
    }));
  },
};

// Lê as linhas de uma ferramenta. `env.today` é o dia de São Paulo.
async function fetchRows(tool, { team, refs, filters = {}, env }) {
  const fn = FETCH[tool];
  if (!fn || !team) return [];
  const range = rangeOf(tool, filters, env.today);
  return fn({ team, refs, range, today: env.today, filters });
}

module.exports = { fetchRows, FETCH_TOOLS: Object.keys(FETCH) };
