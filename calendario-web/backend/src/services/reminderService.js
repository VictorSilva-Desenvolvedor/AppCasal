const Event = require('../models/Event');
const Invitation = require('../models/Invitation');
const ReminderLog = require('../models/ReminderLog');
const Settings = require('../models/Settings');
// Pelo módulo (notify.deliver) para os testes poderem observar a chamada.
const notify = require('./notify/deliver');
const { itemLink } = require('./notify/itemLink');
const { todayKeyInTimezone } = require('../utils/dayKey');
const { normalizeRule, getOccurrencesInRange, toUTCDateOnly } = require('../utils/recurrence');

const DEFAULT_OFFSETS = [5, 3, 1];

function diffInDays(a, b) {
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

// O lembrete diz "é em N dias": só vale no dia em que foi montado. Passou da
// meia-noite de São Paulo, não é mais entregue (o mesmo artifício de
// completeTask.js: São Paulo não tem horário de verão).
function endOfTodayInSaoPaulo() {
  return new Date(`${todayKeyInTimezone()}T23:59:59.999-03:00`);
}

function formatBR(date) {
  return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

async function resolveRecipients(event) {
  const candidates = new Map();

  if (event.creator) {
    candidates.set(String(event.creator._id), event.creator);
  }

  const invitations = await Invitation.find({ event: event._id, status: 'accepted' }).populate('invitee', 'name');

  for (const inv of invitations) {
    const user = inv.invitee;
    if (!user) continue;
    candidates.set(String(user._id), user);
  }

  const ids = Array.from(candidates.keys());
  const settingsList = await Settings.find({ user: { $in: ids } });
  const settingsByUser = new Map(settingsList.map((s) => [String(s.user), s]));

  const recipients = [];
  for (const [id, user] of candidates) {
    const settings = settingsByUser.get(id);
    if (settings?.remindersMuted) continue;

    recipients.push({ user });
  }

  return recipients;
}

async function checkAndSendReminders() {
  const todayUTC = toUTCDateOnly(new Date());
  const events = await Event.find().populate('creator', 'name');

  let sent = 0;
  let skipped = 0;

  const overallMaxOffset = events.reduce((max, event) => {
    const offsets = event.reminderOffsets?.length ? event.reminderOffsets : DEFAULT_OFFSETS;
    return Math.max(max, ...offsets);
  }, Math.max(...DEFAULT_OFFSETS));
  const rangeEnd = new Date(todayUTC.getTime() + overallMaxOffset * 86400000);

  for (const event of events) {
    try {
      const offsets = event.reminderOffsets?.length ? event.reminderOffsets : DEFAULT_OFFSETS;
      const rule = normalizeRule(event);
      const qualifying = getOccurrencesInRange(event.date, rule, todayUTC, rangeEnd)
        .map((occurrence) => ({ occurrence, diff: diffInDays(occurrence, todayUTC) }))
        .filter(({ diff }) => offsets.includes(diff));

      if (qualifying.length === 0) continue;

      const recipients = await resolveRecipients(event);
      if (recipients.length === 0) continue;

      for (const { occurrence, diff } of qualifying) {
        const text = `🔔 Lembrete: "${event.title}" é em ${diff} dia${diff > 1 ? 's' : ''} (${formatBR(occurrence)}).`;
        const day = occurrence.toISOString().slice(0, 10);

        for (const { user: recipient } of recipients) {
          const filter = { event: event._id, recipient: recipient._id, offsetDays: diff, occurrenceDate: occurrence };
          const already = await ReminderLog.findOneAndUpdate(
            filter,
            { $setOnInsert: filter },
            { upsert: true, new: false }
          );

          if (already) {
            skipped++;
            continue;
          }

          const { delivered } = await notify.deliver(recipient._id, {
            type: 'event-reminder',
            title: 'Lembrete de evento',
            body: text,
            link: itemLink('event', event._id, day),
            // O lembrete novo do mesmo compromisso (no mesmo dia dele)
            // substitui o anterior na tela.
            tag: `event-reminder:${event._id}:${day}`,
            soundGroup: 'atencao',
            expiresAt: endOfTodayInSaoPaulo(),
          });

          if (delivered) {
            sent++;
          } else {
            skipped++;
            await ReminderLog.deleteOne(filter);
          }
        }
      }
    } catch (err) {
      console.error(`Falha ao processar lembretes do evento "${event.title}" (${event._id}):`, err.message);
    }
  }

  console.log(`Verificação de lembretes concluída: ${sent} enviado(s), ${skipped} pulado(s)/falho(s).`);
  return { sent, skipped };
}

module.exports = { checkAndSendReminders };
