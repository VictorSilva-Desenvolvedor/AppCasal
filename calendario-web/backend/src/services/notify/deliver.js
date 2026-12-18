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
const { resolveSoundGroup, hasSound } = require('./soundGroups');

// O aviso (costuras.md, "Campos do aviso em deliver"):
// - id: identificador do aviso (hoje o registro do sino, quando há; depois o
//   NotificationJob da fila), para saber depois qual foi tocado ou respondido
// - type: o tipo do aviso (ex.: 'habit-nudge', 'A.15min')
// - title, body: o texto
// - link: o endereço do item: tela + `?item=<id>` e, para compromisso que
//   repete, `&dia=<AAAA-MM-DD>`
// - tag: etiqueta por item; o aviso novo com a mesma etiqueta substitui o
//   anterior na tela em vez de empilhar
// - soundGroup: 'atencao' | 'casal' | 'conversa' | 'sistema' (padrão 'atencao')
// - expiresAt: validade
// - buttons: até três { code, label } (catalog.buttonsFor)
// Os envios recebem o aviso já pronto, com `silent` calculado do grupo, para o
// lado do aparelho (sw.js) só ler campos.
const MAX_BUTTONS = 3;

function normalizeButtons(buttons) {
  if (!Array.isArray(buttons)) return [];
  return buttons
    .filter((b) => b && typeof b.code === 'string' && b.code && typeof b.label === 'string' && b.label)
    .slice(0, MAX_BUTTONS)
    .map((b) => ({ code: b.code, label: b.label }));
}

function normalizeNotice(notice) {
  const soundGroup = resolveSoundGroup(notice.soundGroup);
  return {
    id: notice.id ? String(notice.id) : '',
    type: notice.type || '',
    title: notice.title || 'AppCasal',
    body: notice.body || '',
    link: notice.link || '',
    tag: notice.tag || '',
    soundGroup,
    silent: !hasSound(soundGroup),
    expiresAt: notice.expiresAt ? new Date(notice.expiresAt) : null,
    buttons: normalizeButtons(notice.buttons),
  };
}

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

  const ready = normalizeNotice(notice);
  const android = await fcmService.sendFcmPush(userId, ready);
  if (android.sent) return { delivered: true, via: 'android', reason: null };

  const web = await pushService.sendPushNotification(userId, ready);
  if (web.sent) return { delivered: true, via: 'web', reason: null };

  const hadDevice = android.devices > 0 || web.devices > 0;
  return { delivered: false, via: null, reason: hadDevice ? 'failed' : 'no-device' };
}

module.exports = { deliver, normalizeNotice };
