// O lote da IA dos avisos (texto-por-ia): uma chamada por pessoa para os
// avisos pendentes que aceitam IA e ainda não têm linha válida.
//
// - 'morning' (6h30) e 'boot' (o servidor subiu): os avisos do resto do dia;
// - 'refresh' (a cada 30 minutos): os das próximas 3 horas cuja linha falta
//   ou ficou velha (os fatos mudaram: compromisso remarcado, o par marcou o
//   hábito, aviso novo). Sem nada a refazer, não há chamada;
// - 'immediate': o aviso que nasce de alguém agir (humor do par), pedido
//   assim que entra na fila, com prazo de 20 segundos. A rodada não espera:
//   se a linha não chegou, sai o texto fixo.
//
// Para cada aviso a IA devolve até três opções; vale a primeira que passa no
// conferente e no filtro de repetição. A linha fica no aviso com a assinatura
// dos fatos. Os lotes rodam um de cada vez, fora da rodada do minuto.
const User = require('../../../models/User');
const Settings = require('../../../models/Settings');
const NotificationJob = require('../../../models/NotificationJob');
const NotifyTextRun = require('../../../models/NotifyTextRun');
const catalog = require('../catalog');
const preferences = require('../preferences');
const { recordUsage } = require('../../bot/usage');
const { dayKeyFromDate } = require('../../../utils/dayKey');
const { buildDayContext } = require('./context');
const { buildWritePrompt, toneFor } = require('./prompt');
const { checkLine, allowedFrom } = require('./check');
const { isRepeat } = require('./repeat');
const { signatureOf } = require('./signature');
// Pelo módulo, para os testes trocarem a rede por uma resposta de mentira.
const write = require('./write');
const guard = require('./guard');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const MAX_TITLE = 45;
const MAX_NOTICES = 20;
const SAME_TYPE_DAYS = 14;
const WINDOWS = {
  morning: 18 * HOUR,
  boot: 18 * HOUR,
  refresh: 3 * HOUR,
};
const TIMEOUTS = { immediate: 20 * 1000 };

const aiTypes = () => catalog.listTypes().filter((def) => def.ai).map((def) => def.code);

// Um aviso candidato: relê o item e monta título e fatos como estarão na hora
// de enviar. null = não vai para a IA agora (item sumiu, feito, lista...).
async function candidateOf(job, now) {
  const def = catalog.getType(job.type);
  if (!def || !def.ai) return null;
  const item = def.load ? await def.load(job) : null;
  if (def.load && !item) return null;
  if (def.isDone && (await def.isDone(item, job))) return null;
  const facts = await def.ai.facts(job, item);
  if (!facts) return null;
  const text = await def.build(job, item, job.sendAt > now ? job.sendAt : now);
  if (!text || !text.title || text.title.length > MAX_TITLE) return null;
  const signature = signatureOf(facts);
  // Já pedido com estes fatos: tem linha válida, ou todas as opções foram
  // reprovadas (pedir de novo gastaria cota à toa; sai o texto fixo).
  if (job.aiFactsKey === signature) return null;
  const sensitive = def.ai.sensitive ? Boolean(await def.ai.sensitive(item, facts)) : false;
  return { job, def, facts, title: text.title, signature, sensitive };
}

async function jobsFor(person, kind, now, only) {
  if (only) return only;
  const until = new Date(now.getTime() + (WINDOWS[kind] || WINDOWS.refresh));
  return NotificationJob.find({
    user: person._id,
    status: 'pending',
    type: { $in: aiTypes() },
    sendAt: { $gte: new Date(now.getTime() + (kind === 'refresh' ? MIN : 0)), $lt: until },
  }).sort({ sendAt: 1 });
}

// As linhas da IA do mesmo tipo nos últimos 14 dias (o mesmo tipo não repete
// a mesma linha nesse tempo).
async function sameTypeLines(person, now) {
  const since = new Date(now.getTime() - SAME_TYPE_DAYS * 24 * HOUR);
  const rows = await NotificationJob.find({ user: person._id, bodySource: 'ai', sentAt: { $gte: since } }).select('type body').lean();
  const byType = new Map();
  for (const r of rows) {
    if (!byType.has(r.type)) byType.set(r.type, []);
    byType.get(r.type).push(r.body);
  }
  return byType;
}

const bump = (map, reason) => {
  map[reason] = (map[reason] || 0) + 1;
};

// Escreve as linhas de uma pessoa. Devolve { calls, notices, accepted,
// skipped? }. Nunca lança para quem chamou por causa da IA.
async function writeForUser({ user, now = new Date(), kind = 'refresh', jobs: only, env = process.env, timeoutMs } = {}) {
  if (!guard.isEnabled(env)) return { calls: 0, notices: 0, accepted: 0, skipped: 'off' };
  const person = user && user._id && user.team ? user : await User.findById(user);
  if (!person) return { calls: 0, notices: 0, accepted: 0, skipped: 'no-user' };

  const candidates = [];
  for (const job of await jobsFor(person, kind, now, only)) {
    try {
      const c = await candidateOf(job, now);
      if (c) candidates.push(c);
    } catch (err) {
      console.error(`[avisos-ia] fatos de ${job.type} falharam:`, err.message);
    }
    if (candidates.length >= MAX_NOTICES) break;
  }
  if (candidates.length === 0) return { calls: 0, notices: 0, accepted: 0 };

  const gate = await guard.canCall({ team: person.team, now, env });
  if (!gate.ok) return { calls: 0, notices: candidates.length, accepted: 0, skipped: gate.reason };

  const settings = await Settings.findOne({ user: person._id }).lean();
  const tone = preferences.effective(settings).tone;
  const ctx = await buildDayContext({ user: person, now });
  const notices = candidates.map((c, i) => ({ id: `n${i + 1}`, type: c.job.type, title: c.title, facts: c.facts, tone: toneFor(tone, c.sensitive) }));
  const prompt = buildWritePrompt({ context: ctx.forAi, notices });

  const out = await write.writeLines({ prompt, ...(timeoutMs || TIMEOUTS[kind] ? { timeoutMs: timeoutMs || TIMEOUTS[kind] } : {}) });
  guard.noteResult({ team: person.team, now, ok: out.ok });
  await recordUsage({
    team: person.team,
    purpose: guard.PURPOSE,
    provider: out.provider || write.notifyProvider(env),
    attempts: [{ model: out.model || '', usage: out.usage, error: out.ok ? null : out.error }],
    now,
  });

  const discards = {};
  const recent = [...ctx.recent];
  const byType = await sameTypeLines(person, now);
  let accepted = 0;
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    const options = out.lines.get(notices[i].id) || [];
    const allowed = allowedFrom({ title: c.title, facts: c.facts, people: ctx.people });
    let line = null;
    let reason = out.ok ? 'no-line' : out.error;
    for (const option of options) {
      const verdict = checkLine(option, { allowed, knownNames: ctx.knownNames });
      if (!verdict.ok) {
        bump(discards, `check:${verdict.reason}`);
        reason = `check:${verdict.reason}`;
        continue;
      }
      if (isRepeat(option, [...recent, ...(byType.get(c.job.type) || [])])) {
        bump(discards, 'repeat');
        reason = 'repeat';
        continue;
      }
      line = option.trim();
      break;
    }
    const update = line
      ? { aiLine: line, aiFactsKey: c.signature, aiTone: notices[i].tone, aiReason: '', aiWrittenAt: now }
      : // Chamada que falhou (prazo, 503) pode ser pedida de novo no lote seguinte.
        { aiLine: '', aiFactsKey: out.ok ? c.signature : null, aiTone: null, aiReason: reason };
    await NotificationJob.updateOne({ _id: c.job._id, status: 'pending' }, { $set: update });
    if (line) {
      accepted += 1;
      recent.push(line);
    }
  }

  await NotifyTextRun.create({
    team: person.team,
    user: person._id,
    day: dayKeyFromDate(now),
    kind,
    provider: out.provider || '',
    model: out.model || '',
    ms: out.ms || 0,
    inputTokens: out.usage?.inputTokens || 0,
    outputTokens: out.usage?.outputTokens || 0,
    notices: candidates.length,
    accepted,
    discards,
    error: out.ok ? null : out.error,
  });
  return { calls: 1, notices: candidates.length, accepted };
}

// Um lote de cada vez: quem chega espera o anterior terminar.
let chain = Promise.resolve();
function oneAtATime(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

// Todas as pessoas, uma de cada vez. Erro de uma não para as outras.
function writeForAll({ now = new Date(), kind = 'refresh', filter = {}, env = process.env } = {}) {
  return oneAtATime(async () => {
    const totals = { calls: 0, notices: 0, accepted: 0 };
    if (!guard.isEnabled(env)) return { ...totals, skipped: 'off' };
    for (const user of await User.find(filter)) {
      try {
        const r = await writeForUser({ user, now, kind, env });
        totals.calls += r.calls;
        totals.notices += r.notices;
        totals.accepted += r.accepted;
      } catch (err) {
        console.error(`[avisos-ia] lote de ${user._id} falhou:`, err.message);
      }
    }
    return totals;
  });
}

// Aviso imediato: pede a linha só dele, sem prender quem agiu. Devolve a
// promessa (os testes esperam por ela); erro fica no registro.
function writeSoon(job, { now = new Date(), env = process.env } = {}) {
  if (!job || !guard.isEnabled(env)) return Promise.resolve({ calls: 0, notices: 0, accepted: 0, skipped: 'off' });
  const def = catalog.getType(job.type);
  if (!def || !def.ai || !def.ai.immediate) return Promise.resolve({ calls: 0, notices: 0, accepted: 0 });
  return oneAtATime(() => writeForUser({ user: job.user, now, kind: 'immediate', jobs: [job], env })).catch((err) => {
    console.error('[avisos-ia] linha imediata falhou:', err.message);
    return { calls: 0, notices: 0, accepted: 0, skipped: 'error' };
  });
}

// Espera os lotes na fila terminarem (testes e desligamento).
function idle() {
  return chain;
}

module.exports = { writeForUser, writeForAll, writeSoon, idle, MAX_TITLE, MAX_NOTICES };
