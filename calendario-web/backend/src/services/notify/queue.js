// Fila de avisos: a única porta de saída (fila-de-avisos).
//
// - schedule: agendar um aviso (chave única: agendar duas vezes dá um só)
// - cancelForItem: cancelar os avisos pendentes de um item
// - itemChanged: um item mudou (chamada pelas ações, services/actions/announce.js)
// - planDay: montar os avisos do dia de uma pessoa
// - runTick: a rodada do relógio de minuto
//
// A fila não conhece os itens: pergunta ao tipo, no catalog.js.
const NotificationJob = require('../../models/NotificationJob');
const Settings = require('../../models/Settings');
const User = require('../../models/User');
const catalog = require('./catalog');
const preferences = require('./preferences');
const marks = require('./marks');
// Na hora do uso: tuning -> catalog -> types -> queue seria circular.
const tuning = () => require('./tuning');
// Pelo módulo (notify.deliver) para os testes poderem observar a chamada.
const notify = require('./deliver');
const { todayKeyInTimezone, dayKeyFromDate, zonedDateTime } = require('../../utils/dayKey');
const { signatureOf } = require('./text/signature');

// A segunda linha da IA (texto-por-ia): vale só se os fatos de agora são os
// mesmos com que ela foi escrita; senão fica o texto fixo do build. Qualquer
// erro aqui também fica com o fixo: a IA nunca segura nem derruba um aviso.
async function withAiLine(def, job, item, text) {
  if (!def.ai || !job.aiLine) return { text, aiReason: job.aiReason || '' };
  try {
    const facts = await def.ai.facts(job, item);
    if (!facts || signatureOf(facts) !== job.aiFactsKey) return { text, aiReason: 'stale' };
    const body = def.ai.compose ? def.ai.compose(job.aiLine, item, job) : job.aiLine;
    return { text: { ...text, body, bodySource: 'ai' }, aiReason: '' };
  } catch (err) {
    console.error(`[fila] linha da IA de ${job.type} descartada:`, err.message);
    return { text, aiReason: 'stale' };
  }
}

// Assinatura de um fato: tipo + fatos com as chaves em ordem.
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
const factKeyOf = (type, facts) => `${type}:${stableStringify(facts)}`;

// O mesmo fato com o mesmo valor já saiu para a pessoa? No mesmo dia de São
// Paulo; o tipo de rodízio lento (`factRepeatDays`) espera mais.
async function sameFactSent(def, job, factKey, now) {
  const since = def.factRepeatDays
    ? new Date(now.getTime() - def.factRepeatDays * 24 * 60 * 60 * 1000)
    : zonedDateTime(dayKeyFromDate(now), '00:00');
  return NotificationJob.exists({ user: job.user, factKey, status: 'sent', sentAt: { $gte: since }, _id: { $ne: job._id } });
}

function requireType(code) {
  const def = catalog.getType(code);
  if (!def) throw new Error(`Tipo de aviso desconhecido: ${code}`);
  return def;
}

function defaultKey({ type, user, itemId, sendAt }) {
  return [type, String(user), itemId ? String(itemId) : '-', new Date(sendAt).toISOString()].join(':');
}

// Agenda um aviso. Com a mesma chave:
// - pendente: atualiza (hora, validade, base...)
// - cancelado: volta a pendente com os dados novos (é assim que o replanejamento
//   recria um aviso cancelado por "item mudou")
// - enviado, vencido ou respondido: fica como está (não reenvia)
async function schedule(params) {
  const def = requireType(params.type);
  const sendAt = new Date(params.sendAt);
  const key = params.key || defaultKey({ ...params, sendAt });
  const data = {
    team: params.team,
    user: params.user,
    type: def.code,
    itemType: params.itemType || null,
    itemId: params.itemId || null,
    basis: params.basis === undefined ? null : params.basis,
    day: params.day || null,
    sendAt,
    expiresAt: params.expiresAt ? new Date(params.expiresAt) : new Date(sendAt.getTime() + def.validityMs),
    tag: params.tag || (params.itemId ? `${def.code}:${params.itemId}` : def.code),
    // O tipo diz o grupo e a prioridade; um aviso pode trocar (ex.: manutenção
    // que vence hoje toca, a de 7 dias antes chega em silêncio).
    soundGroup: params.soundGroup || def.soundGroup,
    priority: params.priority ?? def.priority,
    link: params.link || '',
    notification: params.notification || null,
    snoozeCount: params.snoozeCount || 0,
    followUp: Boolean(params.followUp),
  };
  if (params.facts !== undefined) data.facts = params.facts;

  const updated = await NotificationJob.findOneAndUpdate(
    { key, status: { $in: ['pending', 'canceled'] } },
    { $set: { ...data, status: 'pending', reason: '' } },
    { returnDocument: 'after' }
  );
  if (updated) return updated;

  try {
    return await NotificationJob.create({ ...data, key });
  } catch (err) {
    if (err.code === 11000) return NotificationJob.findOne({ key });
    throw err;
  }
}

// Cancela os avisos pendentes de um item. Devolve quantos.
async function cancelForItem({ itemType, itemId, reason = 'canceled', user } = {}) {
  const filter = { itemType, itemId, status: 'pending' };
  if (user) filter.user = user;
  const res = await NotificationJob.updateMany(filter, { $set: { status: 'canceled', reason } });
  return res.modifiedCount;
}

// ---------------------------------------------------------------------------
// A rodada

// Distância mínima entre dois avisos para a mesma pessoa (hora marcada não espera).
const MIN_GAP_MS = 5 * 60 * 1000;
// Reserva mais velha que isso é de uma rodada que caiu no meio: pode ser retomada.
const STALE_CLAIM_MS = 2 * 60 * 1000;
// Silêncio e pausa moram em preferences.js (a pergunta "pode receber agora?").
const { isQuiet } = preferences;

// Relê o item antes de enviar. Devolve { ok, item } ou { ok: false, reason }.
// Tipo sem item (ex.: resumo) também pode reler: o `load` dele monta os dados
// de agora a partir da pessoa e do dia.
async function recheck(def, job) {
  if (!def.load) return { ok: true, item: null };
  const item = await def.load(job);
  if (!item) return { ok: false, reason: 'deleted' };
  if (def.isDone && (await def.isDone(item, job))) return { ok: false, reason: 'done' };
  if (def.basisOf && job.basis !== null && job.basis !== undefined) {
    const now = await def.basisOf(item, job);
    if (JSON.stringify(now) !== JSON.stringify(job.basis)) return { ok: false, reason: 'changed' };
  }
  return { ok: true, item };
}

const setStatus = (job, status, extra = {}) =>
  NotificationJob.updateOne({ _id: job._id }, { $set: { status, claimedAt: null, ...extra } });

let ticking = null;
let lastTick = null; // { at, ms, sent }

// Tenta enviar um aviso já reservado. Devolve 'sent', 'skip' (não saiu, mas a
// pessoa pode receber outro nesta rodada) ou 'stop' (erro passageiro: tenta na
// próxima rodada).
// `silent`: a pergunta "pode receber agora?" mandou sair sem som. `prefs`: o
// som que a pessoa escolheu para a família decide o grupo.
async function sendOne(def, job, now, { silent = false, prefs = null } = {}) {
  const check = await recheck(def, job);
  if (!check.ok) {
    await setStatus(job, 'canceled', { reason: check.reason });
    return 'skip';
  }

  let result;
  let text;
  let buttons = [];
  let sentGroup = null;
  let measure = {};
  let aiReason = '';
  try {
    text = await def.build(job, check.item, now);
    if (text && text.facts) {
      text.factKey = factKeyOf(job.type, text.facts);
      if (await sameFactSent(def, job, text.factKey, now)) {
        await setStatus(job, 'canceled', { reason: 'same-fact' });
        return 'skip';
      }
    }
    ({ text, aiReason } = await withAiLine(def, job, check.item, text));
    buttons = await catalog.buttonsFor(def, job, check.item, now);
    sentGroup = silent || job.followUp ? 'sistema' : preferences.soundGroupFor(def.family, job.soundGroup, prefs);
    measure = await marks.sendMarks(job.user, now);
    result = await notify.deliver(job.user, {
      id: String(job._id),
      type: job.type,
      title: text.title,
      body: text.body,
      link: text.link || job.link,
      tag: job.tag,
      soundGroup: sentGroup,
      expiresAt: job.expiresAt,
      buttons,
    });
  } catch (err) {
    result = { delivered: false, reason: 'failed', error: err.message };
  }

  if (result.delivered) {
    await setStatus(job, 'sent', {
      sentAt: now,
      via: result.via,
      title: text.title,
      body: text.body,
      bodySource: text.bodySource || 'fixed',
      aiReason,
      link: text.link || job.link,
      actions: buttons.map((b) => b.code),
      sentGroup,
      ...measure,
      ...(text.facts ? { facts: text.facts, factKey: text.factKey } : {}),
    });
    return 'sent';
  }
  if (result.reason === 'expired') {
    await setStatus(job, 'expired', { reason: 'expired' });
    return 'skip';
  }
  if (result.reason === 'no-device') {
    await setStatus(job, 'canceled', { reason: 'no-device' });
    return 'skip';
  }
  await NotificationJob.updateOne(
    { _id: job._id },
    { $set: { claimedAt: null, lastError: result.error || 'envio falhou' }, $inc: { attempts: 1 } }
  );
  return 'stop';
}

async function tickOnce(now) {
  const stats = { sent: 0, expired: 0, canceled: 0 };

  const expired = await NotificationJob.updateMany(
    { status: 'pending', expiresAt: { $lte: now } },
    { $set: { status: 'expired', reason: 'expired', claimedAt: null } }
  );
  stats.expired = expired.modifiedCount;

  const staleBefore = new Date(now.getTime() - STALE_CLAIM_MS);
  const due = await NotificationJob.find({
    status: 'pending',
    sendAt: { $lte: now },
    $or: [{ claimedAt: null }, { claimedAt: { $lt: staleBefore } }],
  }).sort({ priority: 1, sendAt: 1, _id: 1 });

  const byUser = new Map();
  for (const job of due) {
    const k = String(job.user);
    if (!byUser.has(k)) byUser.set(k, []);
    byUser.get(k).push(job);
  }

  for (const [userId, jobs] of byUser) {
    const settings = await Settings.findOne({ user: userId }).lean();
    // Os tipos em descanso (medir-avisos) contam como "não quer".
    const prefs = tuning().withResting(preferences.effective(settings), await tuning().activeFor(userId, now));
    const last = await NotificationJob.findOne({ user: userId, sentAt: { $ne: null } })
      .sort({ sentAt: -1 })
      .select('sentAt')
      .lean();
    const gapOk = !last || now.getTime() - new Date(last.sentAt).getTime() >= MIN_GAP_MS;

    for (const job of jobs) {
      const def = catalog.getType(job.type);
      if (!def) {
        await setStatus(job, 'canceled', { reason: 'unknown-type' });
        stats.canceled++;
        continue;
      }
      // A pessoa não quer (família, tipo, nível): cancela. Silêncio ou pausa:
      // espera a próxima rodada.
      const answer = preferences.canReceive(def, settings, now, prefs);
      if (!answer.ok) {
        if (answer.hold) continue;
        await setStatus(job, 'canceled', { reason: answer.reason === 'resting' ? 'resting' : 'muted' });
        stats.canceled++;
        continue;
      }
      // Adiamento pedido pela pessoa fura a distância mínima (não o silêncio).
      if (!gapOk && !def.timed && !(job.snoozeCount > 0) && !job.followUp) continue;

      const claimed = await NotificationJob.findOneAndUpdate(
        { _id: job._id, status: 'pending', claimedAt: job.claimedAt },
        { $set: { claimedAt: now } },
        { returnDocument: 'after' }
      );
      if (!claimed) continue;

      const outcome = await sendOne(def, claimed, now, { silent: answer.silent, prefs });
      if (outcome === 'sent') {
        stats.sent++;
        break;
      }
      if (outcome === 'stop') break;
      stats.canceled++;
    }
  }
  return stats;
}

// A rodada do relógio de minuto. Pega tudo que está pendente e já passou da
// hora (não só o deste minuto): uma rodada perdida não perde aviso. Uma rodada
// não começa enquanto a anterior não terminou.
async function runTick({ now = new Date() } = {}) {
  if (ticking) return { skipped: true };
  const started = Date.now();
  ticking = tickOnce(now);
  try {
    const stats = await ticking;
    lastTick = { at: now.toISOString(), ms: Date.now() - started, ...stats };
    if (lastTick.ms > 5000) console.warn(`[fila] rodada demorou ${lastTick.ms} ms`);
    return stats;
  } finally {
    ticking = null;
  }
}

async function queueStatus() {
  const pending = await NotificationJob.countDocuments({ status: 'pending' });
  return { lastTickAt: lastTick ? lastTick.at : null, lastTickMs: lastTick ? lastTick.ms : null, pending };
}

// ---------------------------------------------------------------------------
// Planejamento: de onde vêm os avisos de coisas que repetem.

// Só entra na fila o que ainda está dentro da validade. O tipo pode encurtar o
// prazo de criação (`planGraceMs`): o "em 1 hora" não nasce a 30 minutos do
// compromisso, mesmo valendo até 20 minutos antes.
function stillPlannable(def, entry, now) {
  const sendAt = new Date(entry.sendAt).getTime();
  const expiresAt = entry.expiresAt ? new Date(entry.expiresAt).getTime() : sendAt + def.validityMs;
  if (expiresAt <= now.getTime()) return false;
  if (def.planGraceMs !== undefined && now.getTime() > sendAt + def.planGraceMs) return false;
  return true;
}

// Pergunta a cada tipo do catalog "o que esta pessoa tem para este dia?" e
// agenda. Como a chave é única, rodar duas vezes não duplica. Um tipo que
// falha não impede os outros.
async function planDay({ user, dayKey = todayKeyInTimezone(), now = new Date() } = {}) {
  const person = user && user._id && user.team ? user : await User.findById(user);
  if (!person) return 0;
  // O motor dos avisos (medir-avisos): tipos em descanso não entram, e os
  // tipos flexíveis saem na hora que ele escolheu.
  const active = await tuning().activeFor(person._id, now);
  const prefs = tuning().withResting(preferences.effective(await Settings.findOne({ user: person._id }).lean()), active);
  let planned = 0;
  for (const def of catalog.listTypes()) {
    if (!def.planDay) continue;
    // O que a pessoa desligou nem entra na fila.
    if (!preferences.allows(def, prefs).ok) continue;
    try {
      const raw = (await def.planDay({ user: person, dayKey, now })) || [];
      const entries = raw.map((e) => tuning().shiftEntry(e, active.shifts[def.code]));
      for (const entry of entries) {
        if (!stillPlannable(def, entry, now)) continue;
        await schedule({ day: dayKey, ...entry, team: person.team, user: person._id, type: def.code });
        planned++;
      }
    } catch (err) {
      console.error(`[fila] planejar ${def.code} para ${person._id} falhou:`, err.message);
    }
  }
  return planned;
}

// planDay para todas as pessoas (filtro opcional, ex.: { team }).
async function planDayForAll({ dayKey = todayKeyInTimezone(), now = new Date(), filter = {} } = {}) {
  const users = await User.find(filter);
  let planned = 0;
  for (const user of users) planned += await planDay({ user, dayKey, now });
  return planned;
}

// Um item mudou (criado, editado, feito ou apagado). Cancela os pendentes do
// item e replaneja o dia do casal: o que ainda vale volta (mesma chave, com a
// base nova); o que perdeu o sentido fica cancelado.
//
// Recebe: { team, itemType ('Event' | 'TaskItem' | 'HabitCheckin'), itemId,
// change ('created' | 'updated' | 'deleted'), source ('app' | 'bot') }.
// Contrato em tests/integration/services/actions/itemChanged.test.js.
// eslint-disable-next-line no-unused-vars
// `now` é opcional (testes); o dia replanejado é o de `now` em São Paulo.
async function itemChanged({ team, itemType, itemId, change, source, now = new Date() }) {
  if (itemType && itemId) await cancelForItem({ itemType, itemId, reason: `item-${change}` });
  if (team) await planDayForAll({ filter: { team }, now, dayKey: dayKeyFromDate(now) });
}

// A pessoa mudou as preferências: cancela os pendentes que ela não quer mais
// e replaneja o dia dela, para voltar o que foi religado (mesma chave).
async function preferencesChanged({ user, now = new Date() }) {
  const person = user && user._id && user.team ? user : await User.findById(user);
  if (!person) return { canceled: 0, planned: 0 };
  const prefs = tuning().withResting(preferences.effective(await Settings.findOne({ user: person._id }).lean()), await tuning().activeFor(person._id, now));
  const pending = await NotificationJob.find({ user: person._id, status: 'pending' }).select('type').lean();
  const off = pending.filter((job) => {
    const def = catalog.getType(job.type);
    return def && !preferences.allows(def, prefs).ok;
  });
  let canceled = 0;
  if (off.length) {
    const res = await NotificationJob.updateMany(
      { _id: { $in: off.map((j) => j._id) }, status: 'pending' },
      { $set: { status: 'canceled', reason: 'muted', claimedAt: null } }
    );
    canceled = res.modifiedCount;
  }
  const planned = await planDay({ user: person, dayKey: dayKeyFromDate(now), now });
  return { canceled, planned };
}

module.exports = {
  preferencesChanged,
  MIN_GAP_MS,
  factKeyOf,
  schedule,
  cancelForItem,
  itemChanged,
  planDay,
  planDayForAll,
  runTick,
  queueStatus,
  isQuiet,
  stillPlannable,
};
