// A autorização de uma pessoa venceu ou foi retirada (agenda-google): um
// aviso pela fila, só para ela, uma vez por queda (reconectar zera a marca).
// Os envios pendentes ficam na fila de reenvio e saem depois de reconectar.
const GoogleLink = require('../../models/GoogleLink');

async function reconnectNeeded(link, now = new Date()) {
  if (!link) return null;
  const claimed = await GoogleLink.findOneAndUpdate(
    { _id: link._id, reconnectNotifiedAt: null },
    { $set: { reconnectNotifiedAt: now } },
    { returnDocument: 'after' }
  );
  if (!claimed) return null;
  try {
    return await require('../notify/queue').schedule({
      type: 'G.google-reconectar',
      team: link.team,
      user: link.user,
      itemType: 'GoogleLink',
      itemId: link._id,
      sendAt: now,
      link: '/app/configuracoes',
    });
  } catch (err) {
    console.error('[google] falha ao agendar o aviso de reconectar:', err.message);
    return null;
  }
}

module.exports = { reconnectNeeded };
