import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { api } from './api.js';
import { unsubscribeThisBrowser } from '../hooks/usePushSubscription.js';
import { releaseDevice } from '../lib/releaseDevice.js';

// Lembra o token do Firebase deste celular (recebido em useFcmRegistration),
// para poder desregistrá-lo ao sair da conta.
const TOKEN_KEY = 'appcasal_fcm_token';
let currentToken = null;

export function rememberDeviceToken(token) {
  currentToken = token;
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Sem armazenamento: fica só na memória.
  }
}

export function readDeviceToken() {
  if (currentToken) return currentToken;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function clearDeviceToken() {
  currentToken = null;
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nada a fazer.
  }
}

// Chamado ao sair da conta, ANTES de apagar a sessão (o servidor só aceita o
// pedido com a sessão ainda válida). Nunca impede a saída.
export async function forgetThisDevice() {
  const native = Capacitor.isNativePlatform();
  await releaseDevice({
    token: native ? readDeviceToken() : null,
    unregisterToken: (token) => api.unregisterDeviceToken(token),
    deleteNativeToken: native ? () => PushNotifications.unregister() : null,
    unsubscribeBrowser: native ? null : () => unsubscribeThisBrowser(),
  });
  clearDeviceToken();
}
