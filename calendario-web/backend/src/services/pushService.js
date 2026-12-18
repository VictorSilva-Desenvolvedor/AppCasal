const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

const vapidConfigured = Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

if (vapidConfigured) {
  webpush.setVapidDetails(
    process.env.VAPID_CONTACT_EMAIL || 'mailto:no-reply@example.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

// Prazo restante em segundos (cabeçalho TTL do push da web). Sem validade, a
// biblioteca usaria quatro semanas; por isso só mandamos quando há prazo.
function ttlSeconds(expiresAt, now = Date.now()) {
  if (!expiresAt) return undefined;
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
}

function isPushReady() {
  return vapidConfigured;
}

// Envia para todas as inscrições de navegador da pessoa. Devolve quantas
// ainda valem (as mortas são apagadas e não contam) e se alguma recebeu. Só
// `notify/deliver.js` deve chamar isto.
async function sendPushNotification(userId, payload) {
  if (!vapidConfigured) return { devices: 0, sent: false };

  const subscriptions = await PushSubscription.find({ user: userId });
  if (subscriptions.length === 0) return { devices: 0, sent: false };

  let sentAny = false;
  let devices = subscriptions.length;

  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
        },
        JSON.stringify({
          id: payload.id || '',
          type: payload.type || '',
          title: payload.title,
          body: payload.body,
          link: payload.link || '',
          tag: payload.tag || '',
          soundGroup: payload.soundGroup || '',
          silent: Boolean(payload.silent),
          // Botões e validade (botoes-no-aviso): o sw.js mostra até dois e,
          // na nova tentativa sem internet, não insiste depois da validade.
          expiresAt: payload.expiresAt ? new Date(payload.expiresAt).getTime() : null,
          buttons: payload.buttons || [],
        }),
        payload.expiresAt ? { TTL: ttlSeconds(payload.expiresAt) } : {}
      );
      sentAny = true;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) {
        await PushSubscription.deleteOne({ _id: subscription._id });
        devices--;
      } else {
        console.error('Falha ao enviar push para', userId, ':', err.message);
      }
    }
  }

  return { devices, sent: sentAny };
}

module.exports = { isPushReady, sendPushNotification };
