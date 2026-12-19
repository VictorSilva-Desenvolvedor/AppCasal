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
// - Disjuntor (robo-no-grupo): textos e reações do robô contam num teto por
//   minuto e por hora. Passou do teto, o robô entra em "só app" (forçado: só
//   o dono religa) e o dono é avisado por push. É a proteção do número
//   pessoal contra um laço.
const WhatsappLink = require('../../models/WhatsappLink');
const client = require('./evolutionClient');

// U+2063 (separador invisível): não aparece na tela.
const MARK = '\u2063';
// O nome do robô (Configurações) vai depois do emoji: "🤖 Sapo: ...". A trava
// de reconhecer a própria fala olha a marca e o emoji, nunca o nome.
const PREFIX = '🤖 ';
const KEEP_SENT_IDS = 50;
const LIMITS = { perMinute: 10, perHour: 40 };
const MIN = 60 * 1000;

let sentAt = new Map(); // team -> [ms]

function resetCounters() {
  sentAt = new Map();
}

function prefixFor(link) {
  const name = String(link.robotName || '').trim();
  return name ? `${PREFIX}${name}: ` : PREFIX;
}

function refuse(code, message) {
  const err = new Error(message);
  err.code = code;
  err.status = 409;
  return err;
}

async function openLink(team, to) {
  const link = await WhatsappLink.findOne({ team });
  if (!link || !link.groupJid) throw refuse('NO_GROUP', 'Nenhum grupo cadastrado');
  if (to && to !== link.groupJid) throw refuse('WRONG_DESTINATION', 'O robô só escreve no grupo cadastrado');
  if (link.appOnlyAuto || link.appOnlyForced) throw refuse('APP_ONLY', 'Modo "só app": o robô não escreve no grupo');
  return link;
}

// Abre o disjuntor: "só app" forçado (só o dono religa) e o dono avisado por
// push. Usado pelo teto de mensagens e pelas falhas seguidas das mensagens
// automáticas (resumo-no-grupo).
async function tripBreaker(link, { now = new Date(), reason = 'disjuntor' } = {}) {
  const state = require('./state');
  await state.setAppOnly(link.team, { mode: 'forced', on: true, now, reason });
  if (link.owner) {
    await require('../notify/queue')
      .schedule({
        type: 'G.robo-pausado',
        team: link.team,
        user: link.owner,
        itemType: 'WhatsappLink',
        itemId: link._id,
        sendAt: now,
        key: `G.robo-pausado:${link._id}:${Math.floor(now.getTime() / MIN)}`,
        link: '/app/configuracoes',
      })
      .catch((err) => console.error('[whatsapp] falha ao avisar o disjuntor:', err.message));
  }
  console.warn(`[whatsapp] disjuntor (${reason}): robô foi para "só app"`);
}

// Conta uma saída; passou do teto, desliga o grupo e avisa o dono.
async function countOrTrip(link) {
  const now = Date.now();
  const list = (sentAt.get(link.team) || []).filter((t) => now - t < 60 * MIN);
  sentAt.set(link.team, list);
  const lastMinute = list.filter((t) => now - t < MIN).length;
  if (lastMinute < LIMITS.perMinute && list.length < LIMITS.perHour) {
    list.push(now);
    return;
  }
  await tripBreaker(link, { now: new Date(now), reason: 'disjuntor' });
  throw refuse('CIRCUIT_OPEN', 'O robô passou do teto de mensagens e parou');
}

// `quote`: { key, text } da mensagem a citar (pergunta "respondendo àquela").
async function sendToGroup({ team, text, to = null, quote = null }) {
  const body = String(text || '').trim();
  if (!body) throw refuse('EMPTY', 'Mensagem vazia');
  const link = await openLink(team, to);
  await countOrTrip(link);

  const quoted = quote ? { key: quote.key, message: { conversation: String(quote.text || '') } } : undefined;
  const { id } = await client.sendText(link.groupJid, `${MARK}${prefixFor(link)}${body}`, { quoted });
  if (id) {
    await WhatsappLink.updateOne({ _id: link._id }, { $push: { sentIds: { $each: [id], $slice: -KEEP_SENT_IDS } } });
  }
  return { id };
}

// Reação (✅, ❌) numa mensagem do grupo. `key`: { remoteJid, id, fromMe, participant }.
async function reactInGroup({ team, key, emoji }) {
  const link = await openLink(team, key?.remoteJid || '-');
  await countOrTrip(link);
  await client.sendReaction(key, emoji);
}

// Enquete no grupo (resumo-no-grupo), com as mesmas travas. O nome leva a
// marca e o prefixo; as opções vão como vieram.
async function sendPollToGroup({ team, name, values }) {
  const title = String(name || '').trim();
  if (!title) throw refuse('EMPTY', 'Enquete sem nome');
  const link = await openLink(team, null);
  await countOrTrip(link);
  const { id } = await client.sendPoll(link.groupJid, { name: `${MARK}${prefixFor(link)}${title}`, values });
  if (id) {
    await WhatsappLink.updateOne({ _id: link._id }, { $push: { sentIds: { $each: [id], $slice: -KEEP_SENT_IDS } } });
  }
  return { id };
}

module.exports = { sendToGroup, reactInGroup, sendPollToGroup, tripBreaker, resetCounters, prefixFor, MARK, PREFIX, LIMITS };
