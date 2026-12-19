const { readGroupMessage } = require('../../../../src/services/whatsapp/filter');

// robo-no-grupo, UC1: o filtro lê a mensagem do grupo (função pura). Formatos
// da Evolution 2.3.8 (docs/tasks/robo-no-grupo/pesquisa.md).
const GROUP = '120363000000000001@g.us';
const key = (extra = {}) => ({ remoteJid: GROUP, fromMe: false, id: 'M1', participant: '111@lid', participantAlt: '5511988887777@s.whatsapp.net', ...extra });
const upsert = (message, extra = {}) => ({ key: key(), pushName: 'Maria', message, messageTimestamp: 1766070000, ...extra });

describe('UC1: mensagem nova', () => {
  test('texto simples: id, autor bruto, hora de envio e texto', () => {
    const out = readGroupMessage('messages.upsert', upsert({ conversation: 'dentista quinta 15h' }));
    expect(out).toEqual({
      kind: 'text',
      id: 'M1',
      fromMe: false,
      authorJids: ['111@lid', '5511988887777@s.whatsapp.net'],
      sentAt: new Date(1766070000 * 1000),
      text: 'dentista quinta 15h',
      replyToId: null,
      key: { remoteJid: GROUP, id: 'M1', fromMe: false, participant: '111@lid' },
    });
  });

  test('texto longo ainda embrulhado e resposta citando (contextInfo no topo)', () => {
    const out = readGroupMessage(
      'messages.upsert',
      upsert({ extendedTextMessage: { text: 'sim' } }, { contextInfo: { stanzaId: 'ROBO1', participant: '5511999990000@s.whatsapp.net' } })
    );
    expect(out).toMatchObject({ kind: 'text', text: 'sim', replyToId: 'ROBO1' });
  });

  test('legenda de foto vira texto; foto sem legenda é descartada', () => {
    expect(readGroupMessage('messages.upsert', upsert({ imageMessage: { caption: 'conta de luz 120' } }))).toMatchObject({ kind: 'text', text: 'conta de luz 120' });
    expect(readGroupMessage('messages.upsert', upsert({ imageMessage: {} })).kind).toBe('drop');
    expect(readGroupMessage('messages.upsert', upsert({ videoMessage: { caption: 'olha' } }))).toMatchObject({ kind: 'text', text: 'olha' });
  });

  test('temporária e "ver uma vez" são desembrulhadas, com o "em resposta a" de dentro', () => {
    const temp = upsert({ ephemeralMessage: { message: { extendedTextMessage: { text: 'mercado amanhã', contextInfo: { stanzaId: 'ROBO2' } } } } });
    expect(readGroupMessage('messages.upsert', temp)).toMatchObject({ kind: 'text', text: 'mercado amanhã', replyToId: 'ROBO2' });
    const once = upsert({ viewOnceMessageV2: { message: { imageMessage: { caption: 'boleto' } } } });
    expect(readGroupMessage('messages.upsert', once)).toMatchObject({ kind: 'text', text: 'boleto' });
  });

  test('figurinha, reação, enquete de outra pessoa e localização: descartar', () => {
    for (const message of [
      { stickerMessage: {} },
      { reactionMessage: { text: '👍', key: { id: 'X' } } },
      { pollCreationMessageV3: { name: 'pizza?' } },
      { locationMessage: { degreesLatitude: 1 } },
      {},
    ]) {
      expect(readGroupMessage('messages.upsert', upsert(message)).kind).toBe('drop');
    }
  });

  test('áudio vira "transcrever", com duração, tamanho e a mensagem inteira para baixar', () => {
    const audioMessage = { seconds: 12, fileLength: '40000', mimetype: 'audio/ogg; codecs=opus', ptt: true, url: 'u', mediaKey: { 0: 1 } };
    const out = readGroupMessage('messages.upsert', upsert({ audioMessage }));
    expect(out).toMatchObject({ kind: 'audio', id: 'M1', audio: { seconds: 12, bytes: 40000, mimetype: 'audio/ogg; codecs=opus' } });
    expect(out.raw).toEqual({ key: key(), message: { audioMessage } });
  });

  test('voto numa enquete vira "voto" (tratado em resumo-no-grupo)', () => {
    const out = readGroupMessage('messages.upsert', upsert({ pollUpdateMessage: { pollCreationMessageKey: { id: 'POLL1' } } }));
    expect(out).toMatchObject({ kind: 'vote', id: 'M1', pollId: 'POLL1', selected: null });
  });

  test('voto aberto pela Evolution traz os nomes escolhidos; cifrado vira null', () => {
    const open = readGroupMessage('messages.upsert', upsert({ pollUpdateMessage: { pollCreationMessageKey: { id: 'P' }, vote: { selectedOptions: ['Lixo', 'Louça'] } } }));
    expect(open.selected).toEqual(['Lixo', 'Louça']);
    const empty = readGroupMessage('messages.upsert', upsert({ pollUpdateMessage: { pollCreationMessageKey: { id: 'P' }, vote: { selectedOptions: [] } } }));
    expect(empty.selected).toEqual([]);
    const sealed = readGroupMessage('messages.upsert', upsert({ pollUpdateMessage: { pollCreationMessageKey: { id: 'P' }, vote: { encPayload: { type: 'Buffer', data: [1] } } } }));
    expect(sealed.selected).toBeNull();
    const hashes = readGroupMessage('messages.upsert', upsert({ pollUpdateMessage: { pollCreationMessageKey: { id: 'P' }, vote: { selectedOptions: [{ type: 'Buffer', data: [1] }] } } }));
    expect(hashes.selected).toBeNull();
  });

  test('enviada por mim e sem hora: fromMe e hora nula', () => {
    const out = readGroupMessage('messages.upsert', { key: key({ fromMe: true, participant: undefined, participantAlt: undefined }), message: { conversation: 'oi' } });
    expect(out).toMatchObject({ kind: 'text', fromMe: true, authorJids: [], sentAt: null });
  });

  test('o aviso do que o próprio número mandou pela Evolution é descartado', () => {
    expect(readGroupMessage('send.message', upsert({ conversation: '\u2063🤖 Dentista' })).kind).toBe('drop');
  });

  test('corpo malformado: descartar', () => {
    expect(readGroupMessage('messages.upsert', null).kind).toBe('drop');
    expect(readGroupMessage('messages.upsert', { message: { conversation: 'x' } }).kind).toBe('drop');
  });
});

describe('UC1: edição e apagar', () => {
  test('messages.edited com texto novo', () => {
    const out = readGroupMessage('messages.edited', { key: key({ id: 'M1' }), type: 14, editedMessage: { conversation: 'dentista sexta 15h' } });
    expect(out).toMatchObject({ kind: 'edit', targetId: 'M1', text: 'dentista sexta 15h' });
  });

  test('messages.update com o texto novo dentro de editedMessage', () => {
    const out = readGroupMessage('messages.update', {
      keyId: 'M1',
      remoteJid: GROUP,
      status: 'SERVER_ACK',
      message: { editedMessage: { message: { extendedTextMessage: { text: 'dentista sexta' } } } },
    });
    expect(out).toMatchObject({ kind: 'edit', targetId: 'M1', text: 'dentista sexta' });
  });

  test('edição sem texto legível: edit com texto nulo', () => {
    const out = readGroupMessage('messages.edited', { key: key({ id: 'M1' }), type: 'MESSAGE_EDIT', editedMessage: {} });
    expect(out).toMatchObject({ kind: 'edit', targetId: 'M1', text: null });
  });

  test('messages.update só de entrega ou leitura: descartar', () => {
    expect(readGroupMessage('messages.update', { keyId: 'M1', remoteJid: GROUP, status: 'READ' }).kind).toBe('drop');
  });

  test('apagar: messages.delete e o protocolMessage REVOKE', () => {
    expect(readGroupMessage('messages.delete', { remoteJid: GROUP, id: 'M1', status: 'DELETED' })).toMatchObject({ kind: 'delete', targetId: 'M1' });
    expect(readGroupMessage('messages.edited', { key: key({ id: 'M1' }), type: 'REVOKE' })).toMatchObject({ kind: 'delete', targetId: 'M1' });
    expect(readGroupMessage('messages.edited', { key: key({ id: 'M1' }), type: 0 })).toMatchObject({ kind: 'delete', targetId: 'M1' });
  });

  test('outros protocolMessage (configuração de temporárias): descartar', () => {
    expect(readGroupMessage('messages.edited', { key: key(), type: 'EPHEMERAL_SETTING' }).kind).toBe('drop');
  });

  test('edição embrulhada que chega como mensagem nova', () => {
    const out = readGroupMessage('messages.upsert', upsert({ ephemeralMessage: { message: { protocolMessage: { key: { id: 'M9' }, type: 14, editedMessage: { conversation: 'novo' } } } } }));
    expect(out).toMatchObject({ kind: 'edit', targetId: 'M9', text: 'novo' });
  });
});
