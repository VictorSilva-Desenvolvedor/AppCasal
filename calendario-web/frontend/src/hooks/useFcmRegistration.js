import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { App } from '@capacitor/app';
import { api } from '../services/api.js';
import { useAuth } from './useAuth.js';
import { channelOptions, mutedGroupsFrom, permissionCode } from '../lib/notifyChannels.js';
import { readDeviceToken, rememberDeviceToken } from '../services/deviceRegistration.js';
import { noticeSignal } from '../lib/noticeOpen.js';

// Estado do aparelho (medir-avisos): a cada abertura o app conta ao servidor
// se as notificações estão liberadas e quais grupos a pessoa calou no
// Android. Falha não incomoda ninguém.
async function reportState(token, permission) {
  if (!token) return;
  let mutedGroups = [];
  if (permission === 'granted') {
    const { channels } = await PushNotifications.listChannels().catch(() => ({ channels: [] }));
    mutedGroups = mutedGroupsFrom(channels);
  }
  await api.reportDeviceState({ token, permission, mutedGroups }).catch(() => {});
}

// Registra o token FCM do app Android nativo (Capacitor) para receber push
// mesmo com o app totalmente fechado — o Web Push (usePushSubscription) não
// é confiável nesse cenário dentro da WebView. Não faz nada no navegador.
export function useFcmRegistration() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  // useNavigate muda a cada troca de tela; guardado numa referência, o
  // registro roda uma vez por sessão e não a cada navegação.
  const navigateRef = useRef(navigate);
  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    if (!isAuthenticated || !Capacitor.isNativePlatform()) return;

    let registrationListener;
    let actionListener;
    let cancelled = false;

    async function register() {
      // O ouvinte do toque vem antes de tudo: com o app fechado, o toque que
      // abriu o app chega assim que ele é ligado, e a folha de emoções da
      // tela inicial espera esse sinal para decidir (emocoes-popup).
      actionListener = await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        const link = action.notification?.data?.link;
        // Medição (medir-avisos): o toque no corpo do aviso conta como "tocado".
        const id = action.notification?.data?.id;
        if (id && action.actionId === 'tap') {
          api.reportNoticeEvent(id, 'opened', 'android').catch(() => {});
        }
        // Sinal "o app abriu por um aviso" (costuras.md): o ponto único é
        // lib/noticeOpen.js; `state.fromNotice` continua na navegação.
        noticeSignal.mark();
        if (link) navigateRef.current(link, { state: { fromNotice: true } });
      });
      if (cancelled) {
        actionListener.remove();
        return;
      }

      const status = await PushNotifications.checkPermissions();
      let granted = status.receive === 'granted';
      if (!granted) {
        const requested = await PushNotifications.requestPermissions();
        granted = requested.receive === 'granted';
      }
      if (!granted) {
        // Bloqueado: relata pelo token já conhecido deste celular, se houver.
        await reportState(readDeviceToken(), permissionCode(status.receive));
        return;
      }
      if (cancelled) return;

      // Um canal por grupo de som (lib/notifyChannels.js), com os mesmos ids
      // que o backend manda (services/notify/soundGroups.js), mais o antigo.
      // Criar de novo um canal que já existe não muda nada.
      for (const channel of channelOptions()) {
        await PushNotifications.createChannel(channel);
      }

      // Versão instalada (versionCode): a partir da 2 o app monta o aviso
      // com botões, e o servidor passa a mandar "só dados" (botoes-no-aviso).
      const appVersion = await App.getInfo()
        .then((info) => Number(info.build) || null)
        .catch(() => null);

      registrationListener = await PushNotifications.addListener('registration', (token) => {
        rememberDeviceToken(token.value);
        api
          .registerDeviceToken(token.value, appVersion)
          .then(() => reportState(token.value, 'granted'))
          .catch((err) => console.error('Falha ao registrar token FCM:', err.message));
      });

      await PushNotifications.register();
    }

    register().catch((err) => console.error('Falha ao configurar notificações push nativas:', err.message));

    return () => {
      cancelled = true;
      registrationListener?.remove();
      actionListener?.remove();
    };
  }, [isAuthenticated]);
}
