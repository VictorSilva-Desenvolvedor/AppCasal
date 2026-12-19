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

module.exports = { hashFor, reconcileTeam, stillAhead };
