// Família G: "reconecte o Google Agenda" (agenda-google). Sai uma vez por
// queda da autorização, só para a pessoa cuja conta caiu, e some se ela
// reconectar antes.
const { defineType, PRIORITY } = require('../catalog');

const DAY = 24 * 60 * 60 * 1000;

defineType({
  code: 'G.google-reconectar',
  family: 'G',
  soundGroup: 'sistema',
  priority: PRIORITY.bot,
  validityMs: 3 * DAY,
  level: 'essencial',
  label: 'Google Agenda: reconectar',
  load: (job) => require('../../../models/GoogleLink').findById(job.itemId),
  isDone: (link) => link.status === 'connected',
  build: () => ({
    title: 'Google Agenda desconectado',
    body: 'Os compromissos estão esperando. Abra o app no navegador e toque em Reconectar, em Configurações.',
    link: '/app/configuracoes',
  }),
});
