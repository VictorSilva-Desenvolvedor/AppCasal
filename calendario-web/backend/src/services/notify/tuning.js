// O motor dos avisos (medir-avisos; costuras.md "tuning"). Uma vez por dia
// olha as últimas quatro semanas de cada pessoa e faz no máximo duas mudanças
// por semana:
// - move o horário de um tipo flexível (timetable.FLEX_WINDOWS) 30 minutos
//   na direção da hora em que a pessoa mais reage;
// - põe em descanso um tipo leve que ela ignora; o planejador completa o dia
//   com outra fonte leve, mantendo o total (planner.balanceDay).
// Nunca mexe em hora marcada, conta vencendo, pergunta do robô nem na hora do
// hábito. Toda mudança vira um NotifyAdjustment, com o motivo em números, é
// contada na conversa (uma fala por semana) e pode ser desfeita.
const NotificationJob = require('../../models/NotificationJob');
const NotifyAdjustment = require('../../models/NotifyAdjustment');
const Settings = require('../../models/Settings');
const User = require('../../models/User');
const catalog = require('./catalog');
const metrics = require('./metrics');
const preferences = require('./preferences');
const { deviceStateFor } = require('./deviceState');
const { FLEX_WINDOWS } = require('./timetable');
const { hourLabel } = require('./wording');
const { dayKeyFromDate, timeKeyFromDate, zonedDateTime } = require('../../utils/dayKey');

// Os números das travas, num ponto só (calibrar depois de um mês de uso).
const TUNING = Object.freeze({
  windowDays: 28,
  minSends: 10,
  minUseDays: 14,
  stepMin: 30,
  slotMin: 30,
  moveBelowRate: 0.5,
  restIgnoredRate: 0.8,
  restDays: [14, 28, 56],
  maxResting: 3,
  maxPerPersonWeek: 2,
  maxPerTypeWeek: 1,
  undoCooldownDays: 28,
  announceEveryDays: 7,
});

const MIN_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MIN_MS;
const WEEK_MS = 7 * DAY_MS;

const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m) => {
  const v = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};

// A chave geral (variável de ambiente NOTIFY_TUNING=off desliga para todos).
const globalOn = (env = process.env) => env.NOTIFY_TUNING !== 'off';

// ---------------------------------------------------------------------------
// Decisões (funções puras)

function flexWindowFor(def) {
  if (!def || def.timed) return null;
  return FLEX_WINDOWS[def.code] || null;
}

// Tipo leve que pode descansar: chega em silêncio, não é de hora marcada,
// não é pergunta do robô nem compromisso, não é conta vencendo e não é do
// nível Essencial.
function canRest(def) {
  if (!def || def.timed) return false;
  if (def.soundGroup !== 'sistema') return false;
  if (['A', 'G'].includes(def.family)) return false;
  if (def.code.startsWith('D.conta')) return false;
  return def.level !== 'essencial';
}

function countJobs(jobs, ctx) {
  const out = { measured: 0, reacted: 0, ignored: 0 };
  for (const job of jobs) {
    const s = metrics.classify(job, ctx);
    if (s === 'reacted') out.reacted++;
    if (s === 'ignored') out.ignored++;
  }
  out.measured = out.reacted + out.ignored;
  out.rate = out.measured ? Math.round((out.reacted / out.measured) * 100) / 100 : null;
  return out;
}

function quietAt(minutes, settings, now) {
  return preferences.isQuiet(zonedDateTime(dayKeyFromDate(now), toTime(minutes)), settings);
}

// A hora (HH:MM) em que o tipo costuma sair: a mais comum.
function usualTime(jobs) {
  const count = new Map();
  for (const j of jobs) {
    const t = timeKeyFromDate(j.sendAt || j.sentAt);
    count.set(t, (count.get(t) || 0) + 1);
  }
  let best = null;
  for (const [t, n] of count) if (!best || n > best[1]) best = [t, n];
  return best ? best[0] : null;
}

// Mover o horário? -> { kind: 'move', type, fromTime, toTime, delta, reason } ou null.
function decideMove({ def, typeJobs, allJobs, now = new Date(), settings = null, mutedGroups = [], blocked = false, currentDelta = 0 }) {
  const window = flexWindowFor(def);
  if (!window) return null;
  const ctx = { now, mutedGroups, blocked };
  const counts = countJobs(typeJobs, ctx);
  if (counts.measured < TUNING.minSends) return null;
  if (counts.rate >= TUNING.moveBelowRate) return null;

  const current = usualTime(typeJobs);
  if (!current) return null;
  const cur = toMin(current);
  const base = cur - currentDelta;
  const lo = base - window.early;
  const hi = base + window.late;

  // As reações da pessoa (a qualquer aviso), por faixa de 30 minutos.
  const slots = new Map();
  for (const j of allJobs) {
    if (metrics.classify(j, ctx) !== 'reacted') continue;
    const at = metrics.reactionAt(j);
    const m = toMin(timeKeyFromDate(at));
    const slot = Math.floor(m / TUNING.slotMin) * TUNING.slotMin;
    if (slot < lo || slot > hi || quietAt(slot, settings, now)) continue;
    slots.set(slot, (slots.get(slot) || 0) + 1);
  }
  let best = null;
  for (const [slot, n] of slots) {
    if (!best || n > best.n || (n === best.n && Math.abs(slot - cur) < Math.abs(best.slot - cur))) best = { slot, n };
  }
  if (!best || Math.abs(best.slot - cur) < TUNING.stepMin) return null;

  const step = best.slot > cur ? TUNING.stepMin : -TUNING.stepMin;
  const delta = currentDelta + step;
  if (delta < -window.early || delta > window.late) return null;
  const next = base + delta;
  if (quietAt(next, settings, now)) return null;
  return {
    kind: 'move',
    type: def.code,
    fromTime: current,
    toTime: toTime(next),
    delta,
    reason: { ...counts, bestTime: toTime(best.slot) },
  };
}

// Pôr em descanso? -> { kind: 'rest', type, restDays, until, reason } ou null.
function decideRest({ def, typeJobs, now = new Date(), mutedGroups = [], blocked = false, previousRests = 0 }) {
  if (!canRest(def)) return null;
  const counts = countJobs(typeJobs, { now, mutedGroups, blocked });
  if (counts.measured < TUNING.minSends) return null;
  if (counts.ignored / counts.measured < TUNING.restIgnoredRate) return null;
  const restDays = TUNING.restDays[Math.min(previousRests, TUNING.restDays.length - 1)];
  return { kind: 'rest', type: def.code, restDays, until: new Date(now.getTime() + restDays * DAY_MS), reason: counts };
}

// As travas. Recebe as candidatas e devolve as que podem ser feitas agora.
// - recent: mudanças da pessoa nos últimos 7 dias
// - undone: mudanças desfeitas nos últimos 28 dias
// - resting: quantos tipos já estão em descanso
function gate({ candidates, now = new Date(), recent = [], undone = [], resting = 0, firstTrackedAt = null, blocked = false, personOn = true, global = true }) {
  if (!global || !personOn || blocked) return [];
  if (!firstTrackedAt || now.getTime() - new Date(firstTrackedAt).getTime() < TUNING.minUseDays * DAY_MS) return [];
  let budget = TUNING.maxPerPersonWeek - recent.length;
  let restSlots = TUNING.maxResting - resting;
  const touched = new Set(recent.map((a) => a.type));
  const refused = new Set(undone.map((a) => `${a.type}:${a.kind}`));
  const out = [];
  const ranked = [...candidates].sort((a, b) => (a.reason.rate ?? 1) - (b.reason.rate ?? 1));
  for (const c of ranked) {
    if (budget <= 0) break;
    if (touched.has(c.type) || refused.has(`${c.type}:${c.kind}`)) continue;
    if (c.kind === 'rest') {
      if (restSlots <= 0) continue;
      restSlots--;
    }
    out.push(c);
    touched.add(c.type);
    budget--;
  }
  return out;
}

// ---------------------------------------------------------------------------
// O que vale agora para uma pessoa

// -> { shifts: { tipo: minutos }, resting: [tipos] }
async function activeFor(userId, now = new Date()) {
  const list = await NotifyAdjustment.find({ user: userId, undoneAt: null }).sort({ createdAt: -1, _id: -1 }).lean();
  const shifts = {};
  const resting = [];
  for (const a of list) {
    if (a.kind === 'move' && !(a.type in shifts)) shifts[a.type] = a.delta;
    if (a.kind === 'rest' && a.until && new Date(a.until).getTime() > now.getTime() && !resting.includes(a.type)) resting.push(a.type);
  }
  return { shifts, resting };
}

// Aplica o deslocamento a um aviso planejado (hora e validade andam juntas).
function shiftEntry(entry, minutes) {
  if (!minutes || !entry.sendAt) return entry;
  const ms = minutes * MIN_MS;
  const out = { ...entry, sendAt: new Date(new Date(entry.sendAt).getTime() + ms) };
  if (entry.expiresAt) out.expiresAt = new Date(new Date(entry.expiresAt).getTime() + ms);
  return out;
}

// As preferências com os tipos em descanso (preferences.allows responde
// "em descanso").
function withResting(prefs, active) {
  return active && active.resting.length ? { ...prefs, resting: active.resting } : prefs;
}

// ---------------------------------------------------------------------------
// A passada diária

let lastPass = null;

async function tunePerson(person, now = new Date()) {
  const settings = await Settings.findOne({ user: person._id }).lean();
  const prefs = preferences.effective(settings);
  const state = await deviceStateFor(person._id);
  const since = new Date(now.getTime() - TUNING.windowDays * DAY_MS);
  const [jobs, history, first] = await Promise.all([
    NotificationJob.find({ user: person._id, status: { $in: metrics.SENT }, sentAt: { $gte: since } }).lean(),
    NotifyAdjustment.find({ user: person._id }).sort({ createdAt: -1 }).lean(),
    NotificationJob.findOne({ user: person._id, tracked: true, sentAt: { $ne: null } }).sort({ sentAt: 1 }).select('sentAt').lean(),
  ]);
  const active = await activeFor(person._id, now);

  const byType = new Map();
  for (const j of jobs) {
    if (!byType.has(j.type)) byType.set(j.type, []);
    byType.get(j.type).push(j);
  }

  const candidates = [];
  for (const [code, list] of byType) {
    const def = catalog.getType(code);
    if (!def || active.resting.includes(code)) continue;
    // Conta só o que saiu depois da última mudança do tipo (o horário novo, a
    // volta do descanso).
    const last = history.find((a) => a.type === code && !a.undoneAt);
    const from = last ? Math.max(new Date(last.createdAt).getTime(), last.until ? new Date(last.until).getTime() : 0) : 0;
    const typeJobs = list.filter((j) => new Date(j.sentAt).getTime() >= from);
    const ctx = { now, mutedGroups: state.mutedGroups, blocked: state.blocked };
    // Primeiro tenta mudar a hora (mais leve); sem hora melhor, o descanso.
    const move = decideMove({ def, typeJobs, allJobs: jobs, settings, ...ctx, currentDelta: active.shifts[code] || 0 });
    const rest = move ? null : decideRest({ def, typeJobs, ...ctx, previousRests: history.filter((a) => a.type === code && a.kind === 'rest' && !a.undoneAt).length });
    if (move || rest) candidates.push(move || rest);
  }

  const chosen = gate({
    candidates,
    now,
    recent: history.filter((a) => now.getTime() - new Date(a.createdAt).getTime() < WEEK_MS),
    undone: history.filter((a) => a.undoneAt && now.getTime() - new Date(a.undoneAt).getTime() < TUNING.undoCooldownDays * DAY_MS),
    resting: active.resting.length,
    firstTrackedAt: first ? first.sentAt : null,
    blocked: state.blocked,
    personOn: prefs.autoTune !== false,
    global: globalOn(),
  });

  const created = [];
  for (const c of chosen) {
    created.push(
      await NotifyAdjustment.create({
        team: person.team,
        user: person._id,
        type: c.type,
        kind: c.kind,
        fromTime: c.fromTime || null,
        toTime: c.toTime || null,
        delta: c.delta || 0,
        until: c.until || null,
        restDays: c.restDays || null,
        reason: c.reason,
        createdAt: now,
      })
    );
  }
  return created;
}

async function runPass({ now = new Date() } = {}) {
  let changes = 0;
  for (const person of await User.find({})) {
    try {
      changes += (await tunePerson(person, now)).length;
    } catch (err) {
      console.error(`[motor dos avisos] ${person._id} falhou:`, err.message);
    }
  }
  lastPass = { at: now.toISOString(), changes };
  return lastPass;
}

const passStatus = () => lastPass;

// ---------------------------------------------------------------------------
// Lista, desfazer e a fala do robô

function adjustmentView(a) {
  const def = catalog.getType(a.type);
  return {
    id: String(a._id),
    type: a.type,
    label: def ? def.label : a.type,
    kind: a.kind,
    fromTime: a.fromTime,
    toTime: a.toTime,
    until: a.until,
    restDays: a.restDays,
    reason: a.reason,
    createdAt: a.createdAt,
    undoneAt: a.undoneAt,
  };
}

// As mudanças da pessoa nos últimos 90 dias, da mais nova para a mais velha.
async function listFor(userId, now = new Date()) {
  const since = new Date(now.getTime() - 90 * DAY_MS);
  const list = await NotifyAdjustment.find({ user: userId, createdAt: { $gte: since } }).sort({ createdAt: -1, _id: -1 }).lean();
  return list.map(adjustmentView);
}

function undoError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// Desfaz uma mudança da própria pessoa: o horário volta ao anterior, o tipo
// sai do descanso. O motor não refaz a mesma mudança por 28 dias. O dia é
// replanejado na hora.
async function undo({ userId, id, now = new Date() }) {
  const mongoose = require('mongoose');
  if (!mongoose.isValidObjectId(id)) throw undoError(404, 'NOT_FOUND', 'Mudança não encontrada.');
  const adj = await NotifyAdjustment.findOne({ _id: id, user: userId });
  if (!adj) throw undoError(404, 'NOT_FOUND', 'Mudança não encontrada.');
  if (!adj.undoneAt) {
    adj.undoneAt = now;
    await adj.save();
    await require('./queue').preferencesChanged({ user: userId, now });
  }
  return adjustmentView(adj.toObject());
}

// "Placar do meio-dia" agora sai às 13h / fica em descanso por 14 dias.
function changeLine(a) {
  const def = catalog.getType(a.type);
  const label = `"${def ? def.label : a.type}"`;
  if (a.kind === 'move') return `${label} agora sai às ${hourLabel(a.toTime)}`;
  return `${label} fica em descanso por ${a.restDays} dias`;
}

// A fala da semana: junta as mudanças ainda não contadas de cada pessoa numa
// fala só, no máximo uma por semana. Sem números (a conversa é do casal; os
// números ficam na página Avisos de cada um).
async function announceChanges({ now = new Date() } = {}) {
  const { announce } = require('../bot/conversation');
  const pending = await NotifyAdjustment.find({ announcedAt: null, undoneAt: null }).sort({ createdAt: 1 }).lean();
  const byUser = new Map();
  for (const a of pending) {
    const k = String(a.user);
    if (!byUser.has(k)) byUser.set(k, []);
    byUser.get(k).push(a);
  }
  let spoken = 0;
  for (const [userId, list] of byUser) {
    const lastSpoken = await NotifyAdjustment.findOne({ user: userId, announcedAt: { $ne: null } }).sort({ announcedAt: -1 }).lean();
    if (lastSpoken && now.getTime() - new Date(lastSpoken.announcedAt).getTime() < TUNING.announceEveryDays * DAY_MS) continue;
    const person = await User.findById(userId).lean();
    if (!person) continue;
    const text = `${person.name}, ajustei seus avisos: ${list.map(changeLine).join('; ')}. Se não gostou, dá para desfazer em Configurações, Avisos.`;
    await announce({ team: person.team, text });
    await NotifyAdjustment.updateMany({ _id: { $in: list.map((a) => a._id) } }, { $set: { announcedAt: now } });
    spoken++;
  }
  return spoken;
}

module.exports = {
  TUNING,
  globalOn,
  flexWindowFor,
  canRest,
  decideMove,
  decideRest,
  gate,
  activeFor,
  shiftEntry,
  withResting,
  tunePerson,
  runPass,
  passStatus,
  listFor,
  undo,
  changeLine,
  announceChanges,
};
