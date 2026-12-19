# Pesquisa: os avisos de mensagem da Evolution 2.3.8

Feita em 19/12/2026 (Missão 1, parte de documentação), lendo o código-fonte da etiqueta 2.3.8 e
o do Baileys que ela usa (`7.0.0-rc.9`). **O número ainda não foi pareado: nada foi conferido
num aviso de verdade.** O que precisa ser conferido depois do pareamento está no fim.

Atalhos: SVC = `src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts` da Evolution
2.3.8 (<https://github.com/EvolutionAPI/evolution-api/tree/2.3.8>); BL = `src/` do Baileys
`v7.0.0-rc.9` (<https://github.com/WhiskeySockets/Baileys/tree/v7.0.0-rc.9>).

## Mensagem nova (`messages.upsert`)

- `data = { key, pushName, status, message, contextInfo, messageType, messageTimestamp, instanceId, source }`
  (SVC ~l.4652, `prepareMessage`).
- `key`: `remoteJid`, `fromMe`, `id`, `participant`, `participantAlt` (só em grupo),
  `addressingMode` (`lid` ou `pn`). Não há `senderPn` nem `participantPn` nesta versão.
  O autor pode vir como `...@lid` em `participant` e o número em `participantAlt`, ou o contrário.
- `messageTimestamp`: **segundos** desde 1970.
- Texto com `extendedTextMessage`: a Evolution copia o texto para `message.conversation` e apaga
  o `extendedTextMessage`. **O "em resposta a" fica só em `data.contextInfo.stanzaId`** (com
  `participant` e `quotedMessage`). Em mídia, também em `message.<tipo>.contextInfo`.
- Mensagem temporária e de "ver uma vez" chegam **embrulhadas** (`ephemeralMessage`,
  `viewOnceMessage`, `viewOnceMessageV2`, `documentWithCaptionMessage`, cada uma com
  `.message` dentro); `messageType` vira o nome do embrulho e o `contextInfo` do topo fica vazio.
  O filtro desembrulha e lê o `contextInfo` de dentro.
- Só passam `type` `notify` e `append` (SVC ~l.1166). Mensagem com `protocolMessage` (edição,
  apagar) **não** sai como upsert, salvo embrulhada; o filtro trata as duas formas.

## O robô e o dono do número

- **O que o robô envia por `/message/sendText` não volta como `messages.upsert`**: o socket usa
  `emitOwnEvents: false` (SVC ~l.658); sai só o aviso `send.message` (SVC ~l.2545), que não
  pedimos, mas que o filtro deixa passar se vier. O tratamento descarta `send.message`.
  As três travas continuam valendo (o WhatsApp Web do dono ou outro aparelho podem repetir).
- **O que o dono digita no celular chega como `messages.upsert` com `fromMe: true`**
  (BL `Utils/decode-wa-message.ts` ~l.139-159).

## Edição

Saem **dois avisos** para a mesma edição; o tratamento precisa ser seguro de repetir:

- `messages.edited`: o `data` é o `protocolMessage` cru: `{ key: { id: <da original>, ... }, type,
  editedMessage: { conversation | extendedTextMessage.text } }` (SVC ~l.1122). O mesmo aviso sai
  também para outros `protocolMessage`, inclusive o de apagar (`type` REVOKE); o filtro olha o
  `type` (número 14 ou `MESSAGE_EDIT`; 0 ou `REVOKE`). Número ou texto: não confirmado.
- `messages.update`: `{ keyId: <da original>, remoteJid, fromMe, participant, status,
  message: { editedMessage: { message: { ...texto novo } } } }` (SVC ~l.1611).
- Com `DATABASE_SAVE_DATA_*` ligado e a original fora do banco, o `messages.update` é pulado.
  Hoje está desligado.

## Apagar para todos

- `messages.delete` com `{ remoteJid, fromMe, id: <da apagada>, participant, status: 'DELETED' }`
  (SVC ~l.1655). Também sai um `messages.edited` com `type` REVOKE.

## Áudio

- `POST /chat/getBase64FromMediaMessage/{instância}` com `{ message: { key, message } }`
  (`convertToMp4` opcional). **Com a mensagem inteira no corpo o banco da Evolution não é
  consultado** (SVC ~l.3841): funciona com `DATABASE_SAVE_DATA_NEW_MESSAGE=false`.
  Resposta (201): `{ mediaType, fileName, size: { fileLength }, mimetype, base64 }`.
- `audioMessage` traz `seconds`, `fileLength`, `mimetype`, `ptt`, `url`, `directPath`,
  `mediaKey` (o conjunto exato vem do protocolo do WhatsApp: não confirmado).
- Serviço de transcrição: **Gemini**, a IA que o app já usa (o áudio vai inline em
  `generateContent`); nada de conta nova.

## Responder citando e reagir

- `sendText` aceita `quoted: { key: { id, remoteJid, fromMe, participant }, message }`. Só `key.id`
  é obrigatório, mas sem banco é preciso mandar `message` (ex.: `{ conversation: "..." }`), e em
  grupo `participant` com o autor (senão o Baileys põe o grupo como autor da citação).
- `sendReaction`: `{ key: { id, remoteJid, fromMe, participant }, reaction }`; `participant` não é
  exigido pela Evolution, mas é o autor da mensagem no protocolo do WhatsApp: mandamos sempre.

## A conferir depois do pareamento

1. Um texto, uma resposta citando, uma foto com legenda, uma mensagem temporária e um áudio no
   grupo: os campos acima batem? `participant` vem como `@lid`, número ou os dois?
2. Uma linha do robô: confirmar que **não** volta como `messages.upsert`.
3. Editar uma mensagem: chegam os dois avisos? O texto novo vem? `type` é número ou texto?
4. Apagar para todos: chega `messages.delete` com o `id` certo?
5. A reação ✅ aparece na mensagem de outra pessoa (com `participant`)? A citação aparece com o
   autor certo?
6. Baixar um áudio pela rota acima, com a mensagem inteira.
