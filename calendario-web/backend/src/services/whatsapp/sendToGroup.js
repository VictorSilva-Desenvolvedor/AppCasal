// Enviar ao grupo do casal com as travas (whatsapp-na-vps). É o único jeito de
// o robô escrever no WhatsApp: robo-no-grupo e resumo-no-grupo só usam esta
// função.
//
// - Destino: só o grupo cadastrado do espaço, sempre. Qualquer outro é
//   recusado antes de chamar a Evolution (o número é pessoal: nada de
//   mensagem automática a outra pessoa por engano).
// - Toda mensagem começa com a marca invisível (para o robô reconhecer a
//   própria fala) e o prefixo visível, uma vez, na primeira linha.
// - O identificador do que foi enviado fica guardado (os últimos 50).
const WhatsappLink = require('../../models/WhatsappLink');
const client = require('./evolutionClient');

// U+2063 (separador invisível): não aparece na tela.
const MARK = '\u2063';
// robo-no-grupo acrescenta o nome do robô depois do emoji.
const PREFIX = '🤖 ';
const KEEP_SENT_IDS = 50;

function refuse(code, message) {
  const err = new Error(message);
  err.code = code;
  err.status = 409;
  return err;
}

async function sendToGroup({ team, text, to = null }) {
  const body = String(text || '').trim();
  if (!body) throw refuse('EMPTY', 'Mensagem vazia');
  const link = await WhatsappLink.findOne({ team });
  if (!link || !link.groupJid) throw refuse('NO_GROUP', 'Nenhum grupo cadastrado');
  if (to && to !== link.groupJid) throw refuse('WRONG_DESTINATION', 'O robô só escreve no grupo cadastrado');
  if (link.appOnlyAuto || link.appOnlyForced) throw refuse('APP_ONLY', 'Modo "só app": o robô não escreve no grupo');

  const { id } = await client.sendText(link.groupJid, `${MARK}${PREFIX}${body}`);
  if (id) {
    await WhatsappLink.updateOne({ _id: link._id }, { $push: { sentIds: { $each: [id], $slice: -KEEP_SENT_IDS } } });
  }
  return { id };
}

module.exports = { sendToGroup, MARK, PREFIX };
