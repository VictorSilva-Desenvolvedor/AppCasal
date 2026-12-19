// Service worker do AppCasal.
// Só cuida dos avisos (push) do navegador — cache offline do app entra numa
// fase futura. Fica "burro" de propósito: só lê os campos que o servidor já
// manda prontos (services/notify/deliver.js): title, body, link, tag, silent,
// buttons e expiresAt.
//
// Botões no aviso (botoes-no-aviso): até dois (limite do Chrome). O toque
// chama POST /api/notifications/:id/action com a cópia da sessão que as
// telas guardam no Cache Storage (src/services/sharedSession.js). Sem
// internet, diz que não registrou e tenta de novo pela sincronização em
// segundo plano, onde o navegador tem; onde não tem, o toque abre o item.

const SHARED_SESSION_CACHE = 'appcasal-sessao';
const SHARED_SESSION_URL = '/__sessao__';
// Pedidos guardados sem internet, um por aviso.
const PENDING_CACHE = 'appcasal-avisos-pendentes';
const SYNC_PREFIX = 'aviso:';
const MAX_WEB_BUTTONS = 2;
// Só abre o item; não passa pelo servidor.
const LOCAL_ACTIONS = ['open'];

const MESSAGES = {
  offline: 'Sem internet. Vou registrar quando a conexão voltar.',
  offlineNoRetry: 'Não deu para registrar. Toque para abrir.',
  session: 'Abra o app para concluir.',
  gone: 'Esse aviso não vale mais.',
};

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
    data: {
      link: payload.link || '',
      id: payload.id || '',
      tag: payload.tag || '',
      expiresAt: payload.expiresAt || null,
    },
  };
  const buttons = Array.isArray(payload.buttons) ? payload.buttons.slice(0, MAX_WEB_BUTTONS) : [];
  if (buttons.length > 0 && payload.id) {
    // O campo de resposta só existe no Chrome; nos outros o botão abre o item.
    options.actions = buttons.map((b) =>
      b.code === 'reply' ? { action: b.code, title: b.label, type: 'text', placeholder: 'Escreva aqui' } : { action: b.code, title: b.label },
    );
  }
  // Etiqueta por item: o aviso novo do mesmo item substitui o anterior. Com
  // som, o substituto toca de novo (renotify só vale com etiqueta).
  if (payload.tag) {
    options.tag = payload.tag;
    options.renotify = !payload.silent;
  }

  event.waitUntil(
    self.registration
      .showNotification(payload.title || 'AppCasal', options)
      .then(() => (payload.id ? reportEvent(payload.id, 'shown') : null)),
  );
});

// Medição (medir-avisos): relata ao servidor que o aviso foi mostrado,
// tocado ou fechado. Sem sessão ou sem internet, deixa para lá: marca vazia
// quer dizer "não sei".
async function reportEvent(id, eventCode) {
  try {
    const session = await readSession();
    if (!session || !session.token || !id) return;
    const apiBase = session.apiBase || `${self.location.origin}/api`;
    await fetch(`${apiBase}/notifications/${encodeURIComponent(id)}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
      body: JSON.stringify({ event: eventCode, from: 'web', at: new Date().toISOString() }),
    });
  } catch {
    // Sem internet: fica sem a marca.
  }
}

// Marca "o app abriu por um aviso" (cópia de withNoticeMark em
// src/lib/noticeOpen.js): a tela inicial não abre a folha de emoções sozinha.
function withNoticeMark(link) {
  const target = link || '/app';
  return `${target}${target.includes('?') ? '&' : '?'}de=aviso`;
}

// Abre o item: foca uma aba do app já aberta e a leva ao endereço; sem aba
// aberta, abre uma nova.
async function openItem(link) {
  const url = new URL(withNoticeMark(link), self.location.origin).href;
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
}

async function readSession() {
  try {
    const cache = await caches.open(SHARED_SESSION_CACHE);
    const res = await cache.match(SHARED_SESSION_URL);
    return res ? await res.json() : null;
  } catch {
    return null;
  }
}

// Troca o aviso na tela por uma frase curta; o toque nela abre o item.
function showMessage(data, message) {
  return self.registration.showNotification('AppCasal', {
    body: message,
    icon: '/icon-heart.png',
    badge: '/icon-heart.png',
    silent: true,
    tag: data.tag || `aviso-${data.id}`,
    data: { link: data.link, id: data.id, tag: data.tag },
  });
}

// Tira da tela o que restou deste aviso (a frase "sem internet", por exemplo).
async function closeNotice(data) {
  const shown = await self.registration.getNotifications();
  shown.filter((n) => n.data?.id === data.id).forEach((n) => n.close());
}

// Chama a rota. Devolve { result: 'ok' | 'session' | 'gone' | 'error' | 'offline', message? }.
async function sendAction(request) {
  const session = await readSession();
  if (!session || !session.token) return { result: 'session' };
  const apiBase = session.apiBase || `${self.location.origin}/api`;
  let res;
  try {
    res = await fetch(`${apiBase}/notifications/${encodeURIComponent(request.id)}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
      body: JSON.stringify({ action: request.action, ...(request.text ? { text: request.text } : {}) }),
    });
  } catch {
    return { result: 'offline' };
  }
  const body = await res.json().catch(() => ({}));
  if (res.ok) return { result: 'ok', message: body.message };
  if (res.status === 401) return { result: 'session' };
  if (res.status === 410) return { result: 'gone' };
  return { result: 'error', message: body.message };
}

const pendingUrl = (id) => `/__aviso__/${encodeURIComponent(id)}`;

async function savePending(request) {
  const cache = await caches.open(PENDING_CACHE);
  await cache.put(pendingUrl(request.id), new Response(JSON.stringify(request), { headers: { 'Content-Type': 'application/json' } }));
}

async function takePending(id) {
  const cache = await caches.open(PENDING_CACHE);
  const res = await cache.match(pendingUrl(id));
  return res ? res.json() : null;
}

async function dropPending(id) {
  const cache = await caches.open(PENDING_CACHE);
  await cache.delete(pendingUrl(id));
}

async function handleResult(data, outcome) {
  if (outcome.result === 'ok') return closeNotice(data);
  if (outcome.result === 'session') return showMessage(data, MESSAGES.session);
  if (outcome.result === 'gone') return showMessage(data, MESSAGES.gone);
  return showMessage(data, outcome.message || MESSAGES.offlineNoRetry);
}

async function runButton(data, action, text) {
  const request = { id: data.id, action, text: text || '', link: data.link, tag: data.tag, expiresAt: data.expiresAt };
  const outcome = await sendAction(request);
  if (outcome.result !== 'offline') return handleResult(data, outcome);

  // Sem internet: tenta de novo quando a conexão voltar, onde o navegador deixa.
  if (self.registration.sync) {
    try {
      await savePending(request);
      await self.registration.sync.register(`${SYNC_PREFIX}${data.id}`);
      return showMessage(data, MESSAGES.offline);
    } catch {
      await dropPending(data.id).catch(() => {});
    }
  }
  return showMessage(data, MESSAGES.offlineNoRetry);
}

// Toque no aviso: num botão, age sem abrir o app; no corpo (ou em "Abrir"),
// abre o item.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const action = event.action;

  if (action && !LOCAL_ACTIONS.includes(action) && data.id) {
    event.waitUntil(runButton(data, action, event.reply));
    return;
  }
  event.waitUntil(Promise.all([openItem(data.link), data.id ? reportEvent(data.id, 'opened') : null]));
});

// Fechou o aviso sem tocar (arrastou ou limpou): "dispensado".
self.addEventListener('notificationclose', (event) => {
  const data = event.notification.data || {};
  if (data.id) event.waitUntil(reportEvent(data.id, 'dismissed'));
});

// A conexão voltou: manda o pedido guardado. Para quando o servidor responde
// (qualquer resposta) ou quando a validade do aviso acaba. Erro de rede faz o
// navegador tentar de novo mais tarde.
self.addEventListener('sync', (event) => {
  if (!event.tag.startsWith(SYNC_PREFIX)) return;
  const id = event.tag.slice(SYNC_PREFIX.length);
  event.waitUntil(
    (async () => {
      const request = await takePending(id);
      if (!request) return;
      const data = { id: request.id, link: request.link, tag: request.tag };
      if (request.expiresAt && Date.now() >= Number(request.expiresAt)) {
        await dropPending(id);
        await showMessage(data, MESSAGES.gone);
        return;
      }
      const outcome = await sendAction(request);
      if (outcome.result === 'offline') throw new Error('ainda sem internet');
      await dropPending(id);
      await handleResult(data, outcome);
    })(),
  );
});
