// O filtro da porta do WhatsApp (whatsapp-na-vps). Recebe o corpo de um aviso
// da Evolution e diz o que ele é, sem banco e sem registrar nada:
//
// - { action: 'drop', reason }  descartar (outra instância, tipo que não
//   interessa, corpo malformado)
// - { action: 'signal' }  mensagem de outra conversa: só prova que a Evolution
//   está viva; o conteúdo NÃO sai daqui
// - { action: 'connection', state, statusReason, phone }  estado da ligação
// - { action: 'qrcode' }  QR code novo (o cartão pede o QR à Evolution)
// - { action: 'group', event, data }  mensagem do grupo cadastrado, com o
//   conteúdo (robo-no-grupo trata)
//
// A Evolution escreve o tipo de dois jeitos ("messages.upsert" e
// "MESSAGES_UPSERT"); com byEvents o caminho usa "messages-upsert".

const MESSAGE_EVENTS = new Set(['messages.upsert', 'messages.update', 'messages.edited', 'messages.delete', 'send.message']);

const STATES = { open: 'connected', connecting: 'connecting', close: 'disconnected', refused: 'disconnected' };

function normalizeEvent(event) {
  if (typeof event !== 'string') return '';
  return event.trim().toLowerCase().replace(/[_-]/g, '.');
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

// As formas em que a conversa de uma mensagem aparece nos avisos.
function chatJids(data) {
  if (!isObject(data)) return [];
  const key = isObject(data.key) ? data.key : {};
  return [key.remoteJid, key.remoteJidAlt, data.remoteJid, data.remoteJidAlt].filter((j) => typeof j === 'string' && j);
}

function digits(jid) {
  return typeof jid === 'string' ? jid.split('@')[0].split(':')[0].replace(/\D/g, '') : '';
}

function classify(body, { instance, groupJid } = {}) {
  if (!isObject(body)) return { action: 'drop', reason: 'body' };
  if (instance && body.instance !== instance) return { action: 'drop', reason: 'instance' };
  const event = normalizeEvent(body.event);

  if (MESSAGE_EVENTS.has(event)) {
    if (groupJid && chatJids(body.data).includes(groupJid)) {
      return { action: 'group', event, data: body.data };
    }
    return { action: 'signal' };
  }

  if (event === 'connection.update') {
    const data = isObject(body.data) ? body.data : {};
    const state = STATES[data.state];
    if (!state) return { action: 'drop', reason: 'state' };
    const reason = Number(data.statusReason);
    return {
      action: 'connection',
      state,
      statusReason: Number.isFinite(reason) ? reason : null,
      phone: digits(data.wuid),
    };
  }

  if (event === 'qrcode.updated') return { action: 'qrcode' };

  return { action: 'drop', reason: 'type' };
}

module.exports = { classify, normalizeEvent, MESSAGE_EVENTS };
