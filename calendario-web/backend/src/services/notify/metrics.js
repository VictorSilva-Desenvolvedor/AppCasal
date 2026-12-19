// "Reagiu" e "ignorou" (medir-avisos; costuras.md "metrics"). Funções puras
// sobre as marcas do aviso (NotificationJob). A regra (pergunta 3: a):
// reagiu = tocou, respondeu por botão, fez o que o aviso pedia em 30 minutos
// ou abriu o app em 10 minutos; ignorou = nenhum deles, com o aviso vencido.
// Marca vazia de aparelho que não relata é "não sei", nunca "ignorou".
//
// Situações:
// - 'reacted': reagiu
// - 'ignored': ignorou
// - 'unknown': não sei (medição ainda não valia, app bloqueado, ou o
//   aparelho relata "mostrado" e o relato não veio)
// - 'pending': ainda vale e ninguém reagiu
// - 'excluded': fora da conta (não saiu, chegou com o app aberto, ou o grupo
//   de som está calado no Android)
const SENT = ['sent', 'answered'];
const REACTION_FIELDS = ['openedAt', 'answeredAt', 'doneAfterAt', 'appOpenedAt'];
const SITUATIONS = ['reacted', 'ignored', 'unknown', 'pending', 'excluded'];

const time = (v) => (v ? new Date(v).getTime() : null);

// A hora da primeira reação, ou null.
function reactionAt(job) {
  const times = REACTION_FIELDS.map((f) => time(job[f])).filter((t) => t !== null);
  return times.length ? new Date(Math.min(...times)) : null;
}

// ctx: { now, mutedGroups = [], blocked = false }
function classify(job, { now = new Date(), mutedGroups = [], blocked = false } = {}) {
  if (!SENT.includes(job.status) || !job.sentAt) return 'excluded';
  if (job.withAppOpen) return 'excluded';
  if (job.sentGroup && mutedGroups.includes(job.sentGroup)) return 'excluded';
  if (reactionAt(job)) return 'reacted';
  if (!job.tracked || blocked) return 'unknown';
  if (time(job.expiresAt) > now.getTime()) return 'pending';
  if (job.via === 'android' && job.canReportShown && !job.shownAt && !job.dismissedAt) return 'unknown';
  return 'ignored';
}

// Conta as situações de uma lista de avisos enviados.
function summarize(jobs, ctx = {}) {
  const out = { sent: 0, reacted: 0, ignored: 0, unknown: 0, excluded: 0, pending: 0 };
  for (const job of jobs) {
    out.sent++;
    out[classify(job, ctx)]++;
  }
  return out;
}

module.exports = { SENT, SITUATIONS, REACTION_FIELDS, reactionAt, classify, summarize };
