// Família G: o WhatsApp do robô sem sinal e de volta (whatsapp-na-vps). Em
// silêncio (grupo `sistema`), uma vez por queda, para cada um dos dois. Não
// são de hora marcada: dentro do silêncio da noite, esperam o fim dele.
const { defineType, PRIORITY } = require('../catalog');

const HOUR = 60 * 60 * 1000;

function duration(minutes) {
  const m = Math.max(1, Math.round(Number(minutes) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

const loadLink = (job) => require('../../../models/WhatsappLink').findById(job.itemId);

defineType({
  code: 'G.robo-sem-sinal',
  family: 'G',
  soundGroup: 'sistema',
  priority: PRIORITY.bot,
  validityMs: 12 * HOUR,
  level: 'essencial',
  label: 'Robô sem sinal no WhatsApp',
  load: loadLink,
  // Voltou antes de o aviso sair: não sai.
  isDone: (link) => !link.outageStartedAt,
  build: (job, link) => ({
    title: 'Robô sem sinal',
    body: link?.appOnlyAuto
      ? 'O WhatsApp do robô foi desconectado. Até parear de novo em Configurações, use o app.'
      : 'O que for escrito no grupo agora não chega ao app. Use o app até ele voltar.',
    link: '/app/configuracoes',
  }),
});

defineType({
  code: 'G.robo-voltou',
  family: 'G',
  soundGroup: 'sistema',
  priority: PRIORITY.bot,
  validityMs: 12 * HOUR,
  level: 'essencial',
  label: 'Robô voltou ao WhatsApp',
  load: loadLink,
  build: (job) => ({
    title: 'Robô voltou',
    body: `Ficou fora por ${duration(job.facts?.minutes)}. O que foi escrito no grupo nesse tempo pode não ter chegado.`,
    link: '/app/configuracoes',
  }),
});

// O disjuntor (robo-no-grupo): o robô passou do teto de mensagens no grupo e
// foi para "só app". Só para o dono do número.
defineType({
  code: 'G.robo-pausado',
  family: 'G',
  soundGroup: 'sistema',
  priority: PRIORITY.bot,
  validityMs: 12 * HOUR,
  level: 'essencial',
  label: 'Robô pausado no grupo',
  load: loadLink,
  isDone: (link) => !link || !link.appOnlyForced,
  build: () => ({
    title: 'Robô pausado no grupo',
    body: 'Ele mandou mensagens demais em pouco tempo e parou, para proteger o seu número. Religue em Configurações.',
    link: '/app/configuracoes',
  }),
});

module.exports = { duration };
