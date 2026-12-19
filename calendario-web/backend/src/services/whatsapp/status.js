// O estado do WhatsApp do robô em uma palavra, e a pergunta única "o grupo
// está ativo?" que robo-no-grupo e resumo-no-grupo consultam antes de ler ou
// escrever no grupo (whatsapp-na-vps).
const WhatsappLink = require('../../models/WhatsappLink');

// 'off' (nunca pareado) | 'app-only' | 'disconnected' | 'no-signal' |
// 'connecting' | 'connected'
function statusOf(link) {
  if (!link) return 'off';
  if (link.appOnlyAuto || link.appOnlyForced) return 'app-only';
  if (link.state === 'disconnected') return link.stateSince || link.lastSignalAt ? 'disconnected' : 'off';
  if (link.outageStartedAt) return 'no-signal';
  return link.state;
}

async function isGroupActive(team) {
  const link = await WhatsappLink.findOne({ team }).lean();
  if (!link || !link.groupJid) return false;
  return statusOf(link) === 'connected';
}

module.exports = { statusOf, isGroupActive };
