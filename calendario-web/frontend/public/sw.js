// Service worker do AppCasal.
// Só cuida dos avisos (push) do navegador — cache offline do app entra numa
// fase futura. Fica "burro" de propósito: só lê os campos que o servidor já
// manda prontos (services/notify/deliver.js): title, body, link, tag, silent.

// Versão nova assume na hora, sem esperar as abas antigas fecharem.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'AppCasal', body: event.data.text() };
  }

  const options = {
    body: payload.body || '',
    icon: '/icon-heart.png',
    badge: '/icon-heart.png',
    silent: Boolean(payload.silent),
    data: { link: payload.link || '', id: payload.id || '' },
  };
  // Etiqueta por item: o aviso novo do mesmo item substitui o anterior. Com
  // som, o substituto toca de novo (renotify só vale com etiqueta).
  if (payload.tag) {
    options.tag = payload.tag;
    options.renotify = !payload.silent;
  }

  event.waitUntil(self.registration.showNotification(payload.title || 'AppCasal', options));
});

// Tocar no aviso abre o item: foca uma aba do app já aberta e a leva ao
// endereço; sem aba aberta, abre uma nova.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = event.notification.data?.link || '/app';
  const url = new URL(link, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const sameOrigin = windows.filter((client) => new URL(client.url).origin === self.location.origin);
      for (const client of sameOrigin) {
        try {
          await client.focus();
          if (client.url !== url && 'navigate' in client) await client.navigate(url);
          return;
        } catch {
          // Aba que não deixa ser levada (sem controle do worker): tenta a próxima.
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
