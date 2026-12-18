// Família E: casal (avisos-essenciais).
//
// - E.direto (provisório): os avisos ao parceiro de hoje (`notifyPartner`)
//   passando pela fila, com o mesmo texto. `catalogo-completo` troca pelos
//   tipos de verdade da família E.
const Notification = require('../../../models/Notification');
const { PRIORITY, defineType } = require('../catalog');

const MIN = 60 * 1000;

defineType({
  code: 'E.direto',
  family: 'E',
  soundGroup: 'casal',
  priority: PRIORITY.partner,
  validityMs: 30 * MIN,
  // O texto mora no registro do sino (Notification) gravado por notifyPartner.
  load: (job) => (job.notification ? Notification.findById(job.notification) : null),
  build: (job, record) => ({ title: record.title, body: record.body, link: record.link || job.link }),
});
