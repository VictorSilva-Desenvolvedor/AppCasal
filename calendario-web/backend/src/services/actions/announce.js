const queue = require('../notify/queue');

// Avisa a fila de que um item mudou. Chamado pelo módulo (queue.itemChanged),
// não por desestruturação, para os testes poderem observar a chamada. Uma
// falha da fila nunca derruba a ação que já foi feita.
//
// Compromisso mudou: empurra também a rodada do Google Agenda (agenda-google),
// que confere e envia a diferença. Todo caminho de compromisso passa aqui.
async function announceItemChanged(actor, { itemType, itemId, change }) {
  if (itemType === 'Event') {
    try {
      require('../google/sync').requestRound();
    } catch (err) {
      console.error('Falha ao pedir a rodada do Google Agenda:', err.message);
    }
  }
  try {
    await queue.itemChanged({ team: actor.team, itemType, itemId, change, source: actor.source });
  } catch (err) {
    console.error('Falha ao avisar a fila de que o item mudou:', err.message);
  }
}

module.exports = { announceItemChanged };
