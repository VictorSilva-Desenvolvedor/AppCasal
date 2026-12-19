// Planejador do dia (catalogo-completo, Missão 25; costuras.md "planner").
//
// 1. Conta (6h45): os avisos da pessoa já na fila para hoje (pendentes que
//    ainda valem, enviados e respondidos) mais a previsão dos que dependem de
//    alguém agir (parceiro, robô, marcos): a média dos últimos 7 dias ou, sem
//    histórico, 6. Na recontagem, a previsão cai com o que resta do dia.
// 2. Acima do teto (40): corta de baixo para cima: lazer, rodízio lento,
//    parciais extras; por fim alarga a janela do agrupado do parceiro.
// 3. Abaixo do piso (28), só no nível Completo (ajustes-de-avisos): liga as fontes leves em ordem e para no piso:
//    desagrupar o parceiro, fatos do dia, rodízio lento (um fato por tipo e
//    nunca o mesmo item em menos de 7 dias), parciais extras. Fatos acabaram
//    antes do piso: o dia fica abaixo e isso é registrado (pergunta 4: a).
// 4. Reconta às 12h e às 17h e repete 2 e 3 para o resto do dia.
// 5. O aviso leve sem hora própria vai para o maior intervalo sem aviso do
//    dia (8h às 21h30).
//
// A decisão do dia fica em NotifyDayPlan; o agrupado do parceiro lê dali.
const NotifyDayPlan = require('../../models/NotifyDayPlan');
const NotificationJob = require('../../models/NotificationJob');
const User = require('../../models/User');
const catalog = require('./catalog');
const Settings = require('../../models/Settings');
const preferences = require('./preferences');
const { addDaysToKey, dayKeyFromDate, todayKeyInTimezone, zonedDateTime } = require('../../utils/dayKey');
const { TIMES } = require('./timetable');
// Na hora do uso (tuning -> catalog -> types).
const tuning = () => require('./tuning');

const FLOOR = 28;
const CEILING = 40;
const DEFAULT_REACTIVE = 6;
// Desagrupar o "parceiro fez" rende, em média, uns dois avisos a mais.
const UNGROUP_GAIN = 2;
const LEVELS = ['ungroup', 'facts', 'slow', 'extra'];
const DAY_START = '06:45';
const DAY_END = '22:00';
const SPREAD_FROM = '08:00';
const SPREAD_UNTIL = '21:30';
const DAY_MS = 24 * 60 * 60 * 1000;

// Os avisos que nascem de alguém agir, e não do planejamento do dia.
const REACTIVE = new Set([
  'G.pergunta', 'G.pergunta-vencendo', 'G.confira', 'G.resposta',
  'B.marco', 'B.recorde', 'D.meta-marco', 'D.reembolso-novo', 'D.reembolso-quitado',
  'F.falta-nota', 'F.notas-dos-dois',
]);
const isReactive = (type) => (type.startsWith('E.') && type !== 'E.bloco-fechado') || REACTIVE.has(type);

async function dayPlanFor(user, day) {
  return NotifyDayPlan.findOne({ user, day }).lean();
}

const dayBounds = (dayKey) => [zonedDateTime(dayKey, '00:00'), zonedDateTime(addDaysToKey(dayKey, 1), '00:00')];

// Média diária dos avisos de reação enviados nos 7 dias antes; sem nenhum
// aviso enviado nesses dias, o valor de partida.
async function reactiveAverage(user, dayKey) {
  const from = zonedDateTime(addDaysToKey(dayKey, -7), '00:00');
  const to = zonedDateTime(dayKey, '00:00');
  const sent = await NotificationJob.find({ user, status: { $in: ['sent', 'answered'] }, sentAt: { $gte: from, $lt: to } }).select('type').lean();
  if (sent.length === 0) return DEFAULT_REACTIVE;
  return sent.filter((j) => isReactive(j.type)).length / 7;
}

// Quanto do dia ainda falta (1 às 6h45, 0 às 22h).
function restOfDay(dayKey, now) {
  const start = zonedDateTime(dayKey, DAY_START).getTime();
  const end = zonedDateTime(dayKey, DAY_END).getTime();
  const from = Math.max(start, now.getTime());
  return Math.max(0, Math.min(1, (end - from) / (end - start)));
}

const liveFilter = (user, dayKey, now) => {
  const [from, to] = dayBounds(dayKey);
  return {
    user,
    sendAt: { $gte: from, $lt: to },
    $or: [{ status: { $in: ['sent', 'answered'] } }, { status: 'pending', expiresAt: { $gt: now } }],
  };
};

async function countDay({ user, dayKey, now = new Date() }) {
  const id = user._id || user;
  const queued = await NotificationJob.countDocuments(liveFilter(id, dayKey, now));
  const reactive = Math.round((await reactiveAverage(id, dayKey)) * restOfDay(dayKey, now));
  return queued + reactive;
}

// Hora para um aviso leve sem hora: o meio do maior intervalo sem aviso.
async function spreadTime(user, dayKey, now) {
  const start = Math.max(zonedDateTime(dayKey, SPREAD_FROM).getTime(), now.getTime());
  const end = zonedDateTime(dayKey, SPREAD_UNTIL).getTime();
  if (start >= end) return null;
  const jobs = await NotificationJob.find({ ...liveFilter(user, dayKey, now), sendAt: { $gte: new Date(start), $lte: new Date(end) } }).select('sendAt').lean();
  const points = [start, ...jobs.map((j) => j.sendAt.getTime()).sort((a, b) => a - b), end];
  let best = [start, end];
  for (let i = 1; i < points.length; i++) {
    if (points[i] - points[i - 1] > best[1] - best[0]) best = [points[i - 1], points[i]];
  }
  return new Date(Math.round((best[0] + best[1]) / 2 / 60000) * 60000);
}

// O mesmo item do rodízio lento já saiu há menos de `factRepeatDays`?
async function slowRepeated(def, user, entry, now) {
  if (!entry.itemId) return false;
  const since = new Date(now.getTime() - (def.factRepeatDays || 7) * DAY_MS);
  return NotificationJob.exists({ user, type: def.code, itemId: entry.itemId, status: { $in: ['sent', 'answered'] }, sentAt: { $gte: since } });
}

// Agenda os avisos leves de um nível até chegar na meta (o piso, ou o total
// de antes do descanso). Devolve a previsão.
async function addLevel(level, { person, dayKey, now, forecast, added, prefs, target = FLOOR, shifts = {} }) {
  const { schedule, stillPlannable } = require('./queue');
  for (const def of catalog.listTypes()) {
    if (forecast >= target) break;
    if (def.light !== level || !def.lightPlan) continue;
    if (!preferences.allows(def, prefs).ok) continue;
    // Rodízio lento: um fato por tipo por dia.
    if (level === 'slow' && (await NotificationJob.exists({ user: person._id, type: def.code, day: dayKey, status: { $ne: 'canceled' } }))) continue;
    let entries = [];
    try {
      entries = (await def.lightPlan({ user: person, dayKey, now })) || [];
    } catch (err) {
      console.error(`[planejador] ${def.code} para ${person._id} falhou:`, err.message);
    }
    for (const raw of entries) {
      if (forecast >= target) break;
      if (raw.key && (await NotificationJob.exists({ key: raw.key }))) continue;
      if (level === 'slow' && (await slowRepeated(def, person._id, raw, now))) continue;
      const entry = tuning().shiftEntry({ ...raw }, shifts[def.code]);
      if (!entry.sendAt) {
        entry.sendAt = await spreadTime(person._id, dayKey, now);
        if (!entry.sendAt) continue;
      }
      if (new Date(entry.sendAt).getTime() < now.getTime() || !stillPlannable(def, entry, now)) continue;
      await schedule({ day: dayKey, ...entry, team: person.team, user: person._id, type: def.code });
      forecast++;
      added.push(def.code);
      if (level === 'slow') break;
    }
  }
  return forecast;
}

// Quantos avisos os tipos em descanso dariam no resto do dia (medir-avisos).
async function restGapOf(person, dayKey, now, active) {
  if (!active.resting.length) return 0;
  const { stillPlannable } = require('./queue');
  let gap = 0;
  for (const code of active.resting) {
    const def = catalog.getType(code);
    if (!def || !def.planDay) continue;
    try {
      const entries = (await def.planDay({ user: person, dayKey, now })) || [];
      gap += entries.filter((e) => e.sendAt && new Date(e.sendAt).getTime() >= now.getTime() && stillPlannable(def, e, now)).length;
    } catch (err) {
      console.error(`[planejador] descanso de ${code} para ${person._id} falhou:`, err.message);
    }
  }
  return gap;
}

// O que sai primeiro acima do teto: lazer, rodízio lento, parciais extras.
function cutRank(job) {
  const def = catalog.getType(job.type);
  if (!def || def.timed) return null;
  if (def.family === 'F') return 0;
  if (def.light === 'slow') return 1;
  if (job.type === 'B.parcial' && TIMES.partialExtra.some((t) => job.key.endsWith(`:${t}`))) return 2;
  return null;
}

async function cutDown({ person, dayKey, now, forecast, cut }) {
  const pending = await NotificationJob.find({ ...liveFilter(person._id, dayKey, now), status: 'pending', sendAt: { $gt: now } }).sort({ priority: -1, sendAt: -1 });
  const ranked = pending.map((job) => ({ job, rank: cutRank(job) })).filter((x) => x.rank !== null).sort((a, b) => a.rank - b.rank);
  for (const { job } of ranked) {
    if (forecast <= CEILING) break;
    await NotificationJob.updateOne({ _id: job._id, status: 'pending' }, { $set: { status: 'canceled', reason: 'ceiling' } });
    forecast--;
    cut.push(job.type);
  }
  // Ainda acima: o agrupado do parceiro junta numa janela maior.
  if (forecast > CEILING && !cut.includes('E.parceiro-fez')) cut.push('E.parceiro-fez');
  return forecast;
}

// A conta e o equilíbrio do dia de uma pessoa. Pode rodar de novo (12h, 17h):
// as chaves são únicas e a decisão de desagrupar fica.
async function balanceDay({ user, dayKey = todayKeyInTimezone(), now = new Date() }) {
  const person = user && user._id && user.team ? user : await User.findById(user);
  if (!person) return null;
  const previous = await dayPlanFor(person._id, dayKey);
  const added = [...(previous?.added || [])];
  const cut = [...(previous?.cut || [])];
  let ungroup = Boolean(previous?.ungroup);

  // O dia parado só é completado para quem está no nível Completo
  // (ajustes-de-avisos); os tipos leves desligados não entram. Os tipos em
  // descanso (medir-avisos) também não; o que eles dariam hoje é reposto com
  // outra fonte leve, mantendo o total do nível.
  const active = await tuning().activeFor(person._id, now);
  const prefs = tuning().withResting(preferences.effective(await Settings.findOne({ user: person._id }).lean()), active);
  const restGap = previous && previous.restGap !== null && previous.restGap !== undefined ? previous.restGap : await restGapOf(person, dayKey, now, active);
  let restAdded = previous?.restAdded || 0;

  let forecast = (await countDay({ user: person, dayKey, now })) + (ungroup ? UNGROUP_GAIN : 0);
  const floorTarget = prefs.level === 'completo' ? FLOOR : 0;
  const restRemaining = Math.max(0, restGap - restAdded);
  const target = Math.max(floorTarget, restRemaining ? Math.min(CEILING, forecast + restRemaining) : 0);
  if (forecast > CEILING) {
    forecast = await cutDown({ person, dayKey, now, forecast, cut });
  } else if (forecast < target) {
    const start = forecast;
    // Desagrupar o parceiro não é aviso com fato: só vale para o piso.
    const levels = forecast < floorTarget ? LEVELS : LEVELS.filter((l) => l !== 'ungroup');
    for (const level of levels) {
      if (forecast >= target) break;
      if (level === 'ungroup') {
        if (!ungroup) {
          ungroup = true;
          forecast += UNGROUP_GAIN;
          added.push('ungroup');
        }
        continue;
      }
      forecast = await addLevel(level, { person, dayKey, now, forecast, added, prefs, target, shifts: active.shifts });
    }
    restAdded += Math.min(restRemaining, forecast - start);
  }

  return NotifyDayPlan.findOneAndUpdate(
    { user: person._id, day: dayKey },
    {
      $set: {
        team: person.team, forecast, ungroup, added, cut,
        belowFloor: forecast < FLOOR && prefs.level === 'completo',
        rested: active.resting, restGap, restAdded, restShort: Math.max(0, restGap - restAdded),
        countedAt: now,
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();
}

// Para todas as pessoas (o relógio chama às 6h45, 12h e 17h).
async function balanceDayForAll({ dayKey, now = new Date() } = {}) {
  const day = dayKey || dayKeyFromDate(now);
  const plans = [];
  for (const user of await User.find({})) {
    try {
      plans.push(await balanceDay({ user, dayKey: day, now }));
    } catch (err) {
      console.error(`[planejador] dia de ${user._id} falhou:`, err.message);
    }
  }
  return plans;
}

module.exports = { FLOOR, CEILING, DEFAULT_REACTIVE, UNGROUP_GAIN, dayPlanFor, countDay, reactiveAverage, balanceDay, balanceDayForAll, isReactive };
