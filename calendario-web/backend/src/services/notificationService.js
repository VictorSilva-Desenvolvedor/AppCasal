const User = require('../models/User');
const Settings = require('../models/Settings');
const Notification = require('../models/Notification');
// Pelo módulo (notify.deliver), não por desestruturação, para os testes
// poderem observar a chamada.
const notify = require('./notify/deliver');

// Avisa o parceiro de uma ação feita por alguém no app. Sempre persiste a
// notificação (histórico in-app completo); o Settings do destinatário só
// controla se o aviso também é entregue no aparelho. A entrega é uma só, por
// `deliver` (celular primeiro, navegador como reserva), com o registro do sino
// como identificador do aviso.
//
// `tag` (etiqueta por item) e `soundGroup` são opcionais: avisos ao parceiro
// saem no grupo `casal` salvo quando quem chama diz outro.
async function notifyPartner({
  actorId,
  recipientId,
  title,
  body,
  link = '',
  category = 'general',
  settingsFlag = 'notifyOnPartnerActivity',
  tag = '',
  soundGroup = 'casal',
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

  await notify.deliver(recipient._id, { id: record._id, type: category, title, body, link, tag, soundGroup });
}

module.exports = { notifyPartner };
