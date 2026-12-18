const { initializeApp, cert } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');
const DeviceToken = require('../models/DeviceToken');

// Canal antigo, usado só quando o aviso não traz grupo de som. Os canais por
// grupo (atencao, casal, conversa, sistema) são criados pelo app
// (frontend/src/lib/notifyChannels.js); canal que o celular ainda não criou
// cai no canal genérico do Firebase.
const ANDROID_CHANNEL_ID = 'appcasal_default';

let fcmReady = false;

// firebase-admin v14 não expõe mais a API antiga (admin.credential.cert,
// admin.messaging()) no objeto principal — só os submódulos modulares.
if (process.env.FCM_SERVICE_ACCOUNT_JSON) {
  try {
    initializeApp({
      credential: cert(JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON)),
    });
    fcmReady = true;
    console.log('[FCM] firebase-admin inicializado com sucesso — push notifications ativo.');
  } catch (err) {
    console.error('[FCM] Falha ao iniciar firebase-admin:', err.message);
  }
} else {
  console.warn('[FCM] FCM_SERVICE_ACCOUNT_JSON não definida — push notifications desativado.');
}

// Prazo restante em milissegundos, para o Firebase descartar o aviso se o
// celular só aparecer depois da validade. Sem validade, fica o padrão dele.
function ttlMs(expiresAt, now = Date.now()) {
  if (!expiresAt) return undefined;
  return Math.max(0, new Date(expiresAt).getTime() - now);
}

function isFcmReady() {
  return fcmReady;
}

// Envia para todos os celulares da pessoa. Devolve quantos aparelhos ainda
// valem (os que o Firebase disse que não existem mais são apagados e não
// contam) e se algum recebeu. Só `notify/deliver.js` deve chamar isto.
async function sendFcmPush(userId, payload) {
  if (!fcmReady) return { devices: 0, sent: false };

  const tokens = await DeviceToken.find({ user: userId });
  if (tokens.length === 0) return { devices: 0, sent: false };

  let sentAny = false;
  let devices = tokens.length;

  for (const deviceToken of tokens) {
    try {
      await getMessaging().send({
        token: deviceToken.token,
        notification: { title: payload.title, body: payload.body },
        // Dados do Firebase só aceitam texto.
        data: {
          id: payload.id || '',
          type: payload.type || '',
          link: payload.link || '',
          tag: payload.tag || '',
          soundGroup: payload.soundGroup || '',
        },
        android: {
          priority: 'high',
          ...(payload.expiresAt ? { ttl: ttlMs(payload.expiresAt) } : {}),
          notification: {
            // O canal é o grupo de som; o som de verdade é o do canal criado
            // no celular (Android 8+), defaultSound só vale nos mais antigos.
            channelId: payload.soundGroup || ANDROID_CHANNEL_ID,
            ...(payload.tag ? { tag: payload.tag } : {}),
            priority: 'high',
            defaultSound: !payload.silent,
            visibility: 'public',
          },
        },
      });
      sentAny = true;
    } catch (err) {
      if (
        err.code === 'messaging/registration-token-not-registered' ||
        err.code === 'messaging/invalid-argument'
      ) {
        await DeviceToken.deleteOne({ _id: deviceToken._id });
        devices--;
      } else {
        console.error('Falha ao enviar FCM para', userId, ':', err.message);
      }
    }
  }

  return { devices, sent: sentAny };
}

module.exports = { isFcmReady, sendFcmPush };
