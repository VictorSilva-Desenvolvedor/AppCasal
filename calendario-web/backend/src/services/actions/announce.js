const queue = require('../notify/queue');

// Avisa a fila de que um item mudou. Chamado pelo módulo (queue.itemChanged),
// não por desestruturação, para os testes poderem observar a chamada. Uma
// falha da fila nunca derruba a ação que já foi feita.
async function announceItemChanged(actor, { itemType, itemId, change }) {
  try {
    await queue.itemChanged({ team: actor.team, itemType, itemId, change, source: actor.source });
  } catch (err) {
    console.error('Falha ao avisar a fila de que o item mudou:', err.message);
  }
}

module.exports = { announceItemChanged };
