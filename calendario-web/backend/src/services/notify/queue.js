// Fila de avisos — ponto mínimo criado por acoes-do-robo.
//
// A fila de verdade (NotificationJob, schedule, cancelForItem, runTick,
// planDay) é da tarefa fila-de-avisos. Enquanto ela não existe, só `itemChanged`
// está aqui, e não faz nada: as ações (services/actions/) já a chamam sempre
// que um item muda, para a fila reagir (cancelar ou criar avisos) quando
// existir. O que ela recebe está fixado em
// tests/integration/services/actions/itemChanged.test.js, que serve de contrato.
//
// Recebe: { team, itemType ('Event' | 'TaskItem' | 'HabitCheckin'), itemId,
// change ('created' | 'updated' | 'deleted'), source ('app' | 'bot') }.
// eslint-disable-next-line no-unused-vars
async function itemChanged({ team, itemType, itemId, change, source }) {
  // Sem fila ainda: nada a fazer.
}

module.exports = { itemChanged };
