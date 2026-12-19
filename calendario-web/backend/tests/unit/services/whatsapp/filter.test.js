const { classify, normalizeEvent } = require('../../../../src/services/whatsapp/filter');

// O filtro da porta (whatsapp-na-vps, UC1 e UC2): função pura, sem banco.
const GROUP = '120363000000000001@g.us';
const opts = { instance: 'appcasal', groupJid: GROUP };

const upsert = (remoteJid, extra = {}) => ({
  event: 'messages.upsert',
  instance: 'appcasal',
  apikey: 'chave-que-nunca-pode-vazar',
  data: {
    key: { remoteJid, fromMe: false, id: 'ABC123', participant: '5511999990000@s.whatsapp.net' },
    pushName: 'Fulano',
    message: { conversation: 'texto privado' },
    messageType: 'conversation',
    ...extra,
  },
});

describe('UC1: o que não é do grupo é descartado', () => {
  test('conversa privada: só conta como sinal, sem conteúdo', () => {
    const out = classify(upsert('5511988887777@s.whatsapp.net'), opts);
    expect(out).toEqual({ action: 'signal' });
    expect(JSON.stringify(out)).not.toContain('texto privado');
  });

  test('outro grupo: só sinal', () => {
    expect(classify(upsert('120363999999999999@g.us'), opts)).toEqual({ action: 'signal' });
  });

  test('conversa privada que chega pelo identificador anônimo: só sinal', () => {
    expect(classify(upsert('123456789@lid'), opts)).toEqual({ action: 'signal' });
  });

  test('sem grupo cadastrado: toda mensagem é só sinal', () => {
    expect(classify(upsert(GROUP), { instance: 'appcasal', groupJid: '' })).toEqual({ action: 'signal' });
  });

  test('tipo desconhecido é descartado', () => {
    expect(classify({ event: 'presence.update', instance: 'appcasal', data: { id: GROUP } }, opts)).toEqual({ action: 'drop', reason: 'type' });
    expect(classify({ event: 'contacts.upsert', instance: 'appcasal', data: [] }, opts).action).toBe('drop');
  });

  test('outra instância é descartada, mesmo do grupo', () => {
    expect(classify({ ...upsert(GROUP), instance: 'outra' }, opts)).toEqual({ action: 'drop', reason: 'instance' });
  });

  test('corpo malformado é descartado sem lançar', () => {
    expect(classify(null, opts).action).toBe('drop');
    expect(classify('texto', opts).action).toBe('drop');
    expect(classify({ event: 'messages.upsert', instance: 'appcasal' }, opts)).toEqual({ action: 'signal' });
    expect(classify({ event: 'messages.upsert', instance: 'appcasal', data: [upsert(GROUP).data] }, opts)).toEqual({ action: 'signal' });
  });

  test('a lista de mensagens do pareamento (messages.set) não passa', () => {
    expect(classify({ event: 'messages.set', instance: 'appcasal', data: { messages: [] } }, opts).action).toBe('drop');
  });
});

describe('mensagem do grupo passa, com o conteúdo', () => {
  test('nova', () => {
    const out = classify(upsert(GROUP), opts);
    expect(out.action).toBe('group');
    expect(out.event).toBe('messages.upsert');
    expect(out.data.key.id).toBe('ABC123');
    expect(out.apikey).toBeUndefined();
  });

  test('alterada e apagada, com o grupo fora de key', () => {
    expect(classify({ event: 'messages.update', instance: 'appcasal', data: { remoteJid: GROUP, keyId: 'X', status: 'READ' } }, opts).action).toBe('group');
    expect(classify({ event: 'MESSAGES_DELETE', instance: 'appcasal', data: { remoteJid: GROUP, id: 'X' } }, opts).action).toBe('group');
    expect(classify({ event: 'messages.edited', instance: 'appcasal', data: { key: { remoteJid: GROUP, id: 'Y' } } }, opts).action).toBe('group');
  });

  test('grupo pela forma alternativa do identificador', () => {
    const body = upsert('outra-forma@lid');
    body.data.key.remoteJidAlt = GROUP;
    expect(classify(body, opts).action).toBe('group');
  });
});

describe('UC2: estado da ligação e QR code, com o tipo escrito das duas formas', () => {
  test.each(['connection.update', 'CONNECTION_UPDATE'])('%s', (event) => {
    const out = classify({ event, instance: 'appcasal', data: { instance: 'appcasal', state: 'open', statusReason: 200, wuid: '5511999990000@s.whatsapp.net' } }, opts);
    expect(out).toEqual({ action: 'connection', state: 'connected', statusReason: 200, phone: '5511999990000' });
  });

  test('os estados da Evolution viram os do app', () => {
    const state = (s) => classify({ event: 'connection.update', instance: 'appcasal', data: { state: s } }, opts).state;
    expect(state('open')).toBe('connected');
    expect(state('connecting')).toBe('connecting');
    expect(state('close')).toBe('disconnected');
    expect(state('refused')).toBe('disconnected');
    expect(classify({ event: 'connection.update', instance: 'appcasal', data: { state: 'estranho' } }, opts).action).toBe('drop');
  });

  test('queda de vez traz o motivo', () => {
    const out = classify({ event: 'connection.update', instance: 'appcasal', data: { state: 'close', statusReason: 401 } }, opts);
    expect(out).toMatchObject({ action: 'connection', state: 'disconnected', statusReason: 401 });
  });

  test.each(['qrcode.updated', 'QRCODE_UPDATED'])('%s', (event) => {
    expect(classify({ event, instance: 'appcasal', data: { qrcode: { base64: 'x' } } }, opts)).toEqual({ action: 'qrcode' });
  });

  test('normalizeEvent', () => {
    expect(normalizeEvent('MESSAGES_UPSERT')).toBe('messages.upsert');
    expect(normalizeEvent('messages-upsert')).toBe('messages.upsert');
    expect(normalizeEvent(undefined)).toBe('');
  });
});
