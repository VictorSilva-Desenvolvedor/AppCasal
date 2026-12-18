const NotificationJob = require('../../src/models/NotificationJob');

// Os avisos ao par saem pela porta única (services/notify/partnerActivity,
// catalogo-completo): a ação entrega o fato, que vira um aviso da família E
// na fila. Algumas rotas avisam depois de responder; por isso o teste não
// confere na hora: espera o fato aparecer no banco, com limite.
const PARTNER_TYPES = /^E\./;

function jobFilter({ recipient, kind, type } = {}) {
  const filter = { type: type || PARTNER_TYPES };
  if (recipient) filter.user = recipient;
  if (kind) filter['facts.kind'] = kind;
  return filter;
}

// Devolve { job, fact }: o aviso da fila e o fato daquele tipo dentro dele.
async function waitForPartnerFact(query, { timeout = 3000, interval = 25 } = {}) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const job = await NotificationJob.findOne(jobFilter(query)).sort({ createdAt: -1 });
    if (job) {
      const fact = (job.facts || []).find((f) => !query.kind || f.kind === query.kind) || null;
      return { job, fact };
    }
    if (Date.now() > deadline) throw new Error(`Aviso ao par não apareceu em ${timeout}ms: ${JSON.stringify(query)}`);
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
}

// Para conferir que um aviso NÃO saiu (ou quantos fatos chegaram): dá tempo
// ao envio em segundo plano e então conta os fatos ao par.
async function countPartnerFactsAfterWait(query = {}, { wait = 300 } = {}) {
  await new Promise((resolve) => setTimeout(resolve, wait));
  const jobs = await NotificationJob.find(jobFilter(query));
  return jobs.reduce((n, job) => n + (job.facts || []).filter((f) => !query.kind || f.kind === query.kind).length, 0);
}

module.exports = { waitForPartnerFact, countPartnerFactsAfterWait };
