// O "Feito" dos avisos (botoes-no-aviso): reaproveita as ações de
// services/actions/, que avisam a fila (itemChanged) e cancelam os outros
// avisos do item. As ações entram na hora do uso: actions -> announce -> queue
// -> catalog -> types -> aqui seria circular.

// Tarefa: pede "concluída" (não alterna). Já concluída, por qualquer um dos
// dois, continua como está.
async function doneTask(actor, taskId) {
  const { completeTask } = require('../actions/completeTask');
  const { changed } = await completeTask(actor, { taskId, completed: true });
  return { message: changed ? 'Tarefa concluída.' : 'Já estava feita.' };
}

// Hábito simples: marca o dia. A segunda marcação do mesmo dia é recusada
// pela ação (409): responde "já estava feito" em vez de erro.
async function doneHabit(actor, habitId, day) {
  const { checkinHabit } = require('../actions/checkinHabit');
  try {
    await checkinHabit(actor, { habit: habitId, day });
    return { message: 'Hábito marcado.' };
  } catch (err) {
    if (err.status === 409) return { message: 'Já estava feito.' };
    throw err;
  }
}

module.exports = { doneTask, doneHabit };
