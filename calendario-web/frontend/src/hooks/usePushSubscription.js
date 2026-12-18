import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

// Garante a inscrição deste navegador e manda ao servidor. Só chamar com a
// permissão já dada. Reaproveita a inscrição que já existe; o servidor grava
// por endereço, então reenviar é seguro (e reata a inscrição a quem entrou).
async function ensureSubscription() {
  const { publicKey } = await api.getVapidPublicKey();
  if (!publicKey) throw new Error('Notificações push não estão configuradas no servidor');

  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  await api.subscribePush(subscription.toJSON());
}

export function isWebPushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export function currentPermission() {
  return isWebPushSupported() ? Notification.permission : 'denied';
}

// Reinscreve sem perguntar nada, quando a permissão já foi dada. Usado ao
// entrar no app (WebPushInvite).
export async function resubscribeSilently() {
  if (currentPermission() !== 'granted') return false;
  await ensureSubscription();
  return true;
}

// Desfaz a inscrição deste navegador, no servidor e no navegador. Usado ao
// sair da conta; falhas não impedem a saída.
export async function unsubscribeThisBrowser() {
  if (!isWebPushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await api.unsubscribePush(subscription.endpoint).catch(() => {});
  await subscription.unsubscribe().catch(() => {});
}

export function usePushSubscription() {
  const [supported] = useState(() => 'serviceWorker' in navigator && 'PushManager' in window);
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.ready.then(async (registration) => {
      const existing = await registration.pushManager.getSubscription();
      setSubscribed(Boolean(existing));
    });
  }, [supported]);

  const subscribe = useCallback(async () => {
    if (!supported) return;
    setLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return false;

      await ensureSubscription();
      setSubscribed(true);
      return true;
    } finally {
      setLoading(false);
    }
  }, [supported]);

  const unsubscribe = useCallback(async () => {
    if (!supported) return;
    setLoading(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await api.unsubscribePush(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setSubscribed(false);
    } finally {
      setLoading(false);
    }
  }, [supported]);

  return { supported, subscribed, loading, subscribe, unsubscribe };
}
