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
async function doneHabit(actor, habitId, day, now) {
  const { checkinHabit } = require('../actions/checkinHabit');
  try {
    await checkinHabit(actor, { habit: habitId, day }, now ? { now } : undefined);
    return { message: 'Hábito marcado.' };
  } catch (err) {
    if (err.status === 409) return { message: 'Já estava feito.' };
    throw err;
  }
}

// Humor pelo aviso "Como você está?" (G.como-esta): registra pela mesma ação
// da tela (createEmotionEntry), no dia e na faixa do aviso. Se a pessoa já
// registrou nessa faixa (no app ou num toque anterior), não registra de novo.
async function logMood(actor, { day, period, emotion, intensity }, now) {
  const EmotionEntry = require('../../models/EmotionEntry');
  if (await EmotionEntry.exists({ user: actor.userId, day, period })) return { message: 'Já estava registrado.' };
  const { createEmotionEntry } = require('../actions/createEmotionEntry');
  await createEmotionEntry(actor, { day, period, emotion, intensity }, { now });
  return { message: 'Emoção registrada.' };
}

module.exports = { doneTask, doneHabit, logMood };
