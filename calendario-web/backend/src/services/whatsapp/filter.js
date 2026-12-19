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

// ---------------------------------------------------------------------------
// robo-no-grupo: ler uma mensagem do grupo (já filtrada por `classify`).
// Função pura. Formatos da Evolution 2.3.8 em docs/tasks/robo-no-grupo/pesquisa.md.
// Devolve um destes:
// - { kind: 'text', id, fromMe, authorJids, sentAt, text, replyToId, key }
// - { kind: 'audio', ...o mesmo sem texto, audio: { seconds, bytes, mimetype }, raw }
// - { kind: 'vote', id, fromMe, authorJids, sentAt, pollId, selected, raw }
//   (resumo-no-grupo). `selected`: os nomes das opções escolhidas, a escolha
//   inteira da pessoa; null quando a Evolution não abriu o voto (a enquete não
//   estava no banco dela) e só veio o conteúdo cifrado.
// - { kind: 'edit', targetId, text (null se não deu para ler), fromMe, authorJids }
// - { kind: 'delete', targetId, fromMe, authorJids }
// - { kind: 'drop', reason }

const WRAPPERS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage', 'editedMessage'];
const EDIT_TYPES = new Set([14, 'MESSAGE_EDIT']);
const REVOKE_TYPES = new Set([0, 'REVOKE']);

function unwrap(message) {
  let m = message;
  for (let i = 0; i < 5 && isObject(m); i += 1) {
    const wrapper = WRAPPERS.find((w) => isObject(m[w]) && isObject(m[w].message));
    if (!wrapper) break;
    m = m[wrapper].message;
  }
  return isObject(m) ? m : {};
}

function textOf(m) {
  if (!isObject(m)) return null;
  const t =
    (typeof m.conversation === 'string' && m.conversation) ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    null;
  const clean = typeof t === 'string' ? t.trim() : '';
  return clean || null;
}

function contextOf(m) {
  for (const value of Object.values(m)) {
    if (isObject(value) && isObject(value.contextInfo)) return value.contextInfo;
  }
  return null;
}

function authorOf(key) {
  return [key.participant, key.participantAlt].filter((j) => typeof j === 'string' && j.includes('@'));
}

function drop(reason) {
  return { kind: 'drop', reason };
}

function fromProtocol(protocol, key) {
  const targetId = protocol?.key?.id || key?.id || null;
  if (!targetId) return drop('protocol');
  const base = { targetId, fromMe: Boolean(key?.fromMe), authorJids: authorOf(key || {}) };
  if (REVOKE_TYPES.has(protocol.type)) return { kind: 'delete', ...base };
  if (EDIT_TYPES.has(protocol.type) || (protocol.type === undefined && protocol.editedMessage)) {
    return { kind: 'edit', ...base, text: textOf(unwrap(protocol.editedMessage)) };
  }
  return drop('protocol');
}

function readGroupMessage(event, data) {
  if (!isObject(data)) return drop('body');
  if (event === 'messages.delete') {
    const targetId = data.id || data.key?.id;
    return targetId ? { kind: 'delete', targetId, fromMe: Boolean(data.fromMe), authorJids: authorOf(data) } : drop('body');
  }
  if (event === 'messages.edited') return fromProtocol(data, data.key);
  if (event === 'messages.update') {
    const edited = data.message?.editedMessage;
    if (!data.keyId || !isObject(edited)) return drop('update');
    return { kind: 'edit', targetId: data.keyId, text: textOf(unwrap(edited.message || edited)), fromMe: Boolean(data.fromMe), authorJids: authorOf(data) };
  }
  if (event !== 'messages.upsert') return drop('type');

  const key = isObject(data.key) ? data.key : null;
  if (!key || typeof key.id !== 'string' || !key.id) return drop('body');
  const m = unwrap(data.message);
  if (isObject(m.protocolMessage)) return fromProtocol(m.protocolMessage, key);

  const seconds = Number(data.messageTimestamp);
  const base = {
    id: key.id,
    fromMe: Boolean(key.fromMe),
    authorJids: authorOf(key),
    sentAt: Number.isFinite(seconds) && seconds > 0 ? new Date(seconds * 1000) : null,
  };
  if (isObject(m.pollUpdateMessage)) {
    const options = m.pollUpdateMessage.vote?.selectedOptions;
    const selected = Array.isArray(options) && options.every((o) => typeof o === 'string') ? options : null;
    return { kind: 'vote', ...base, pollId: m.pollUpdateMessage.pollCreationMessageKey?.id || null, selected, raw: { key, message: data.message } };
  }
  if (isObject(m.audioMessage)) {
    const a = m.audioMessage;
    return {
      kind: 'audio',
      ...base,
      audio: { seconds: Number(a.seconds) || 0, bytes: Number(a.fileLength) || 0, mimetype: String(a.mimetype || '') },
      replyToId: contextOf(m)?.stanzaId || null,
      key: { remoteJid: key.remoteJid, id: key.id, fromMe: Boolean(key.fromMe), participant: key.participant },
      raw: { key, message: data.message },
    };
  }
  const text = textOf(m);
  if (!text) return drop('kind');
  const context = (isObject(data.contextInfo) && data.contextInfo.stanzaId ? data.contextInfo : null) || contextOf(m);
  return {
    kind: 'text',
    ...base,
    text,
    replyToId: context?.stanzaId || null,
    key: { remoteJid: key.remoteJid, id: key.id, fromMe: Boolean(key.fromMe), participant: key.participant },
  };
}

module.exports = { classify, normalizeEvent, readGroupMessage, MESSAGE_EVENTS };
