const Notification = require('../../src/models/Notification');

// Os avisos ao par saem depois da resposta, sem a rota esperar. Por isso o
// teste não confere na hora: aguarda o registro aparecer no banco, com limite.
async function waitForNotification(filter, { timeout = 3000, interval = 25 } = {}) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const found = await Notification.findOne(filter);
    if (found) return found;
    if (Date.now() > deadline) {
      throw new Error(`Aviso não apareceu em ${timeout}ms: ${JSON.stringify(filter)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
}

// Para conferir que um aviso NÃO saiu: dá tempo ao envio em segundo plano e
// então conta.
async function countNotificationsAfterWait(filter, { wait = 300 } = {}) {
  await new Promise((resolve) => setTimeout(resolve, wait));
  return Notification.countDocuments(filter);
}

module.exports = { waitForNotification, countNotificationsAfterWait };
