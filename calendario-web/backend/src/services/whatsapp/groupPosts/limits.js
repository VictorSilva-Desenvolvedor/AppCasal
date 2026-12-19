// Os limites das mensagens automáticas no grupo (resumo-no-grupo), num lugar
// só. São cautela, não garantia: o WhatsApp não publica o que considera abuso.
// Não contam as respostas do robô a mensagens de alguém (essas têm o disjuntor
// de sendToGroup, que soma tudo).
const crypto = require('crypto');

const LIMITS = {
  perDay: 5,
  minGapMs: 30 * 60 * 1000,
  // O grupo é dos dois: nada automático entre 22h e 7h.
  quietStart: '22:00',
  quietEnd: '07:00',
  // O horário varia de 0 a 6 minutos por dia.
  jitterMax: 6,
};

function isQuiet(time) {
  return time >= LIMITS.quietStart || time < LIMITS.quietEnd;
}

function jitterMinutes(team, dayKey) {
  const hash = crypto.createHash('sha1').update(`${team}:${dayKey}`).digest();
  return hash[0] % (LIMITS.jitterMax + 1);
}

function addMinutes(time, minutes) {
  const [h, m] = time.split(':').map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// O que fazer com um assunto agora: 'wait' (ainda não, ou esperando a
// distância mínima), 'send', 'skip' (passou do teto do dia: descartado) ou
// 'expire' (passou da validade: descartado).
// `time`: HH:MM de agora; `sentToday`: [{ sentAt }] do espaço hoje.
function decide({ at, until, jitter = 0, time, sentToday = [], now = new Date(), package: inPackage = false }) {
  if (time >= until) return 'expire';
  if (time < addMinutes(at, jitter)) return 'wait';
  if (isQuiet(time)) return 'wait';
  if (sentToday.length >= LIMITS.perDay) return 'skip';
  if (!inPackage && sentToday.length) {
    const last = Math.max(...sentToday.map((p) => new Date(p.sentAt).getTime()));
    if (now.getTime() - last < LIMITS.minGapMs) return 'wait';
  }
  return 'send';
}

module.exports = { LIMITS, isQuiet, jitterMinutes, decide };
