// A rodada de sinal do WhatsApp (whatsapp-na-vps), a cada minuto no relógio.
//
// "Conectado" não quer dizer "funcionando" (a lição do app-familia). A rodada
// junta o que a Evolution informa com a hora do último aviso que ela mandou:
// - a Evolution fora do ar, ou desconectada: queda;
// - conectada mas calada há mais de 30 min, entre 7h e 22h: "sem sinal", e um
//   reinício da ligação, no máximo um a cada 30 min (de madrugada o silêncio é
//   normal e não conta);
// - fora há 10 min ou mais: um aviso pela fila para cada pessoa, uma vez por
//   queda; ao voltar, um aviso de volta com quanto tempo ficou fora;
// - a queda fecha quando chega sinal depois dela; com 2 min ou mais, fica no
//   registro. Voltar o sinal desliga o "só app" automático (nunca o forçado).
const User = require('../../models/User');
const WhatsappLink = require('../../models/WhatsappLink');
const { whatsappConfig } = require('./config');
const client = require('./evolutionClient');
const state = require('./state');
const { timeKeyFromDate } = require('../../utils/dayKey');

const MIN = 60 * 1000;
const SILENCE_MS = 30 * MIN;
const RESTART_EVERY_MS = 30 * MIN;
const LOG_FROM_MS = 2 * MIN;
const NOTIFY_FROM_MS = 10 * MIN;

function isDaytime(now) {
  const time = timeKeyFromDate(now);
  return time >= '07:00' && time < '22:00';
}

async function notifyAll(link, type, now, facts = undefined) {
  const queue = require('../notify/queue');
  const users = await User.find({ team: link.team }, '_id');
  const outageKey = link.outageStartedAt.getTime();
  for (const user of users) {
    try {
      await queue.schedule({
        type,
        team: link.team,
        user: user._id,
        itemType: 'WhatsappLink',
        itemId: link._id,
        sendAt: now,
        key: `${type}:${link._id}:${outageKey}:${user._id}`,
        link: '/app/configuracoes',
        ...(facts ? { facts } : {}),
      });
    } catch (err) {
      console.error(`[whatsapp] falha ao agendar ${type}:`, err.message);
    }
  }
}

// O problema de agora, ou null.
function problemOf(link, reachable, now) {
  // Nunca funcionou (pareamento começado e largado): não é queda.
  if (!link.lastSignalAt) return null;
  if (!reachable) return 'evolution-fora';
  if (link.state === 'disconnected') return 'desconectado';
  if (link.state !== 'connected' || !isDaytime(now)) return null;
  const last = link.lastSignalAt || link.stateSince;
  if (last && now.getTime() - last.getTime() > SILENCE_MS) return 'sem-sinal';
  return null;
}

async function runSignalCheck(now = new Date()) {
  const config = whatsappConfig();
  if (!config) return null;
  const link = await WhatsappLink.findOne({ team: config.team });
  if (!link) return null;

  let reachable = true;
  try {
    const reported = await client.connectionState();
    if (reported !== link.state) {
      link.state = reported;
      link.stateSince = now;
    }
  } catch {
    reachable = false;
  }

  const problem = problemOf(link, reachable, now);
  if (problem) {
    if (!link.outageStartedAt) link.outageStartedAt = now;
    // Na queda, o próximo aviso que chegar grava o sinal na hora.
    require('./inbox').resetMemo(link.team);
  }

  if (problem === 'sem-sinal' && (!link.lastRestartAt || now - link.lastRestartAt >= RESTART_EVERY_MS)) {
    link.lastRestartAt = now;
    try {
      await client.restart();
      await state.log(link.team, 'restart', now, { reason: 'sem-sinal' });
    } catch {
      await state.log(link.team, 'restart', now, { reason: 'sem-sinal: falhou' });
    }
  }

  // A queda fecha quando chega sinal depois dela, com a ligação conectada.
  const recovered =
    !problem && link.outageStartedAt && link.state === 'connected' && link.lastSignalAt && link.lastSignalAt >= link.outageStartedAt;
  if (recovered) {
    const startedAt = link.outageStartedAt;
    const duration = now.getTime() - startedAt.getTime();
    if (duration >= LOG_FROM_MS) await state.log(link.team, 'outage', startedAt, { endedAt: now, reason: 'voltou' });
    if (link.outageNotifiedAt) await notifyAll(link, 'G.robo-voltou', now, { minutes: Math.max(1, Math.round(duration / MIN)) });
    link.outageStartedAt = null;
    link.outageNotifiedAt = null;
  } else if (link.outageStartedAt && !link.outageNotifiedAt && now - link.outageStartedAt >= NOTIFY_FROM_MS) {
    link.outageNotifiedAt = now;
    await notifyAll(link, 'G.robo-sem-sinal', now);
  }

  await link.save();
  if (recovered && link.appOnlyAuto) await state.setAppOnly(link.team, { mode: 'auto', on: false, now, reason: 'voltou' });
  return { problem, recovered: Boolean(recovered) };
}

module.exports = { runSignalCheck, isDaytime, SILENCE_MS, RESTART_EVERY_MS };
