// Conferência e envio ao Google Agenda (agenda-google). Em vez de um aviso ao
// Google em cada caminho que muda um compromisso, a rodada compara o que o
// app tem com o que já foi enviado (GoogleEventLink) e manda a diferença.
// Qualquer caminho fica coberto, inclusive um que ainda não existe.
const crypto = require('crypto');
const Event = require('../../models/Event');
const GoogleLink = require('../../models/GoogleLink');
const GoogleEventLink = require('../../models/GoogleEventLink');
const { toGoogleEvent } = require('./eventMapper');
const { normalizeRule, getNextOccurrence, eventDayKey } = require('../../utils/recurrence');
const { todayKeyInTimezone } = require('../../utils/dayKey');
const client = require('./calendarClient');
const { googleConfig } = require('./config');

// Lote máximo por rodada, dividido entre as pessoas: o primeiro envio não
// ocupa o único núcleo da VPS nem bate no limite do Google.
const DEFAULT_LIMIT = 20;
const BASE_WAIT_MS = 60 * 1000;
const MAX_WAIT_MS = 6 * 60 * 60 * 1000;

// A impressão do que seria enviado hoje (null = nada a enviar).
function hashFor(event) {
  const payload = toGoogleEvent(event);
  if (!payload) return null;
  return crypto.createHash('sha1').update(JSON.stringify(payload)).digest('hex');
}

// O recorte dos antigos (pergunta 3): só o que ainda vai acontecer, mais as
// séries que continuam valendo. O que já foi enviado continua acompanhado.
function stillAhead(event, todayKey) {
  const rule = normalizeRule(event);
  if (rule.frequency === 'none') return eventDayKey(event.date) >= todayKey;
  return getNextOccurrence(event.date, rule, new Date(`${todayKey}T00:00:00.000Z`)) !== null;
}

// Quem recebe: o compromisso dos dois vai para todos os conectados; o de
// `onlyFor`, só para o dono.
function isFor(event, userId) {
  return !event.onlyFor || String(event.onlyFor) === String(userId);
}

// Marca o que falta fazer para cada pessoa do espaço de casal. Quem precisa
// reconectar também é conferido: o que muda fica esperando. Desconectado, não.
async function reconcileTeam(team, { now = new Date() } = {}) {
  const people = await GoogleLink.find({ team, status: { $in: ['connected', 'needs-reconnect'] } }, 'user').lean();
  if (!people.length) return { marked: 0 };
  const events = await Event.find({ team }).lean();
  const todayKey = todayKeyInTimezone();
  let marked = 0;

  for (const { user } of people) {
    const links = new Map((await GoogleEventLink.find({ user }).lean()).map((l) => [String(l.event), l]));
    const wanted = new Set();

    for (const event of events) {
      if (!isFor(event, user)) continue;
      const link = links.get(String(event._id));
      const hash = hashFor(event);
      if (!hash) continue;
      if (!link && !stillAhead(event, todayKey)) continue;
      wanted.add(String(event._id));

      if (!link) {
        await GoogleEventLink.create({ team, event: event._id, user, pending: 'upsert' });
        marked += 1;
      } else if (link.sentHash !== hash && link.pending !== 'upsert') {
        await GoogleEventLink.updateOne({ _id: link._id }, { $set: { pending: 'upsert', attempts: 0, nextAttemptAt: null, lastError: '' } });
        marked += 1;
      } else if (link.sentHash === hash && link.pending) {
        // Mudou e voltou ao que já está lá: nada a fazer.
        await GoogleEventLink.updateOne({ _id: link._id }, { $set: { pending: null, attempts: 0, nextAttemptAt: null } });
      }
    }

    for (const [eventId, link] of links) {
      if (wanted.has(eventId)) continue;
      if (!link.sentHash) {
        // Nunca chegou ao Google: só sai da fila.
        await GoogleEventLink.deleteOne({ _id: link._id });
      } else if (link.pending !== 'delete') {
        await GoogleEventLink.updateOne({ _id: link._id }, { $set: { pending: 'delete', attempts: 0, nextAttemptAt: null, lastError: '' } });
        marked += 1;
      }
    }
  }
  return { marked, now };
}

// Espera antes da tentativa seguinte: 1 min, 2, 4, 8... até 6 horas, mais
// alguns segundos ao acaso (a orientação do Google para limite de uso).
function waitFor(attempts) {
  const base = Math.min(MAX_WAIT_MS, BASE_WAIT_MS * 2 ** Math.max(0, attempts - 1));
  return base + Math.floor(Math.random() * 5000);
}

function hashPayload(payload) {
  return crypto.createHash('sha1').update(JSON.stringify(payload)).digest('hex');
}

async function pushOne(link, calendarId, now) {
  const event = link.pending === 'upsert' ? await Event.findById(link.event).lean() : null;
  const payload = event ? toGoogleEvent(event) : null;
  if (payload) {
    await client.upsertEvent(link.user, calendarId, payload, { known: Boolean(link.sentHash) });
    await GoogleEventLink.updateOne(
      { _id: link._id },
      { $set: { sentHash: hashPayload(payload), sentAt: now, pending: null, attempts: 0, nextAttemptAt: null, lastError: '' } }
    );
    return;
  }
  // Apagado (ou sem nenhuma data): tira do Google, se chegou a ir.
  if (link.sentHash) await client.removeEvent(link.user, calendarId, link.googleId);
  await GoogleEventLink.deleteOne({ _id: link._id });
}

// Envia o que está na fila de uma pessoa, até `max`. Autorização recusada para
// tudo desta pessoa (fica esperando); outra falha adia só aquele envio.
async function pushUser(person, now, max) {
  const due = await GoogleEventLink.find({
    user: person.user,
    pending: { $ne: null },
    $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
  })
    .sort({ nextAttemptAt: 1, _id: 1 })
    .limit(max)
    .lean();
  if (!due.length) return { sent: 0 };

  let sent = 0;
  let lastError = '';
  try {
    const calendarId = await client.ensureCalendar(person.user);
    for (const link of due) {
      try {
        await pushOne(link, calendarId, now);
        sent += 1;
      } catch (err) {
        if (err.code === 'GOOGLE_RECONNECT') throw err;
        lastError = err.message;
        const attempts = (link.attempts || 0) + 1;
        await GoogleEventLink.updateOne(
          { _id: link._id },
          { $set: { attempts, nextAttemptAt: new Date(now.getTime() + waitFor(attempts)), lastError: err.message.slice(0, 300) } }
        );
      }
    }
  } catch (err) {
    lastError = err.message;
    if (err.code === 'GOOGLE_RECONNECT') return { sent, reconnect: true };
  }
  await GoogleLink.updateOne(
    { user: person.user },
    { $set: { lastError: lastError.slice(0, 300), ...(sent ? { lastSyncAt: now } : {}) } }
  );
  return { sent };
}

async function pushTeam(team, { now = new Date(), limit = DEFAULT_LIMIT } = {}) {
  const people = await GoogleLink.find({ team, status: 'connected' }).lean();
  const perPerson = Math.max(1, Math.floor(limit / Math.max(1, people.length)));
  let sent = 0;
  for (const person of people) {
    try {
      sent += (await pushUser(person, now, perPerson)).sent;
    } catch (err) {
      console.error('[google] envio falhou:', err.message);
    }
  }
  return sent;
}

// Uma rodada: confere e envia, em cada espaço de casal liberado. Duas rodadas
// nunca correm juntas (a do relógio e a do empurrão).
let running = null;
async function runRound({ now = new Date(), limit = DEFAULT_LIMIT } = {}) {
  const config = googleConfig();
  if (!config) return { skipped: 'desligado' };
  if (running) return { skipped: 'em andamento' };
  running = (async () => {
    let sent = 0;
    for (const team of config.teams) {
      await reconcileTeam(team, { now });
      sent += await pushTeam(team, { now, limit });
    }
    return { sent };
  })();
  try {
    return await running;
  } finally {
    running = null;
  }
}

// Empurrão: uma rodada logo, sem esperar o minuto. Só no processo que tem o
// relógio (a VPS); um computador de desenvolvimento não manda nada ao Google.
// Se uma rodada já está correndo, roda mais uma quando ela terminar.
let again = false;
function requestRound() {
  if (!require('../clock').isClockEnabled() || !googleConfig()) return false;
  if (running) {
    again = true;
    return true;
  }
  setImmediate(async () => {
    try {
      do {
        again = false;
        await runRound();
      } while (again);
    } catch (err) {
      console.error('[google] rodada do empurrão falhou:', err.message);
    }
  });
  return true;
}

module.exports = { hashFor, reconcileTeam, stillAhead, pushTeam, runRound, requestRound, waitFor, DEFAULT_LIMIT };
