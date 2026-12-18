const User = require('../models/User');
const Settings = require('../models/Settings');
const Notification = require('../models/Notification');
const queue = require('./notify/queue');

// Avisa o parceiro de uma ação feita por alguém no app. Sempre persiste a
// notificação (histórico in-app completo); o Settings do destinatário só
// controla se o aviso também vai para o aparelho. Nenhum aviso sai direto:
// entra na fila como `E.direto` (grupo `casal`, vale 30 minutos), que respeita
// silêncio, prioridade e distância (avisos-essenciais). `catalogo-completo`
// troca esta passagem pelos tipos de verdade da família E.
//
// `tag` (etiqueta por item) é opcional.
async function notifyPartner({
  actorId,
  recipientId,
  title,
  body,
  link = '',
  category = 'general',
  settingsFlag = 'notifyOnPartnerActivity',
  tag = '',
}) {
  let recipient;
  if (recipientId) {
    recipient = await User.findById(recipientId);
  } else {
    const actor = await User.findById(actorId, 'team');
    recipient = actor && (await User.findOne({ _id: { $ne: actorId }, includeInHabits: true, team: actor.team }));
  }
  if (!recipient) return;

  const record = await Notification.create({ recipient: recipient._id, actor: actorId, title, body, link, category });

  const settings = await Settings.findOne({ user: recipient._id });
  if (settings?.[settingsFlag] === false) return;

  await queue.schedule({
    type: 'E.direto',
    team: recipient.team,
    user: recipient._id,
    key: `E.direto:${record._id}`,
    sendAt: new Date(),
    link,
    tag: tag || `E.direto:${record._id}`,
    notification: record._id,
  });
}

module.exports = { notifyPartner };
