// Caminho único de envio de avisos (Android e navegador).
//
// Todo aviso que sai do servidor passa por aqui. `deliver` só entrega e conta
// o que aconteceu: não grava o histórico do sino, não olha preferências e não
// decide horário. Quem chama decide tudo isso antes.
//
// Regra "sem dobro" (decisão do usuário em 17/12/2026): primeiro o app do
// celular; o navegador é reserva e só é usado quando nenhum celular recebeu.
//
// Os envios são chamados pelo módulo (fcmService.sendFcmPush), não por
// desestruturação, para os testes poderem observá-los.
const fcmService = require('../fcmService');
const pushService = require('../pushService');

// Validade: um aviso com `expiresAt` no passado não sai. O prazo também viaja
// com o envio (fcmService e pushService), para o Firebase e o serviço de push
// do navegador descartarem o aviso se o aparelho ficar desligado até lá.
function isExpired(notice, now = new Date()) {
  if (!notice.expiresAt) return false;
  return new Date(notice.expiresAt).getTime() <= now.getTime();
}

// Devolve { delivered, via, reason }:
// - via: 'android' | 'web' | null
// - reason (quando não entregou): 'expired' (passou da validade, nada foi
//   enviado), 'no-device' (a pessoa não tem aparelho válido) ou 'failed'
//   (tem aparelho, mas o envio falhou).
async function deliver(userId, notice = {}) {
  if (isExpired(notice)) return { delivered: false, via: null, reason: 'expired' };

  const android = await fcmService.sendFcmPush(userId, notice);
  if (android.sent) return { delivered: true, via: 'android', reason: null };

  const web = await pushService.sendPushNotification(userId, notice);
  if (web.sent) return { delivered: true, via: 'web', reason: null };

  const hadDevice = android.devices > 0 || web.devices > 0;
  return { delivered: false, via: null, reason: hadDevice ? 'failed' : 'no-device' };
}

module.exports = { deliver };
