const Habit = require('../models/Habit');
const HabitCheckin = require('../models/HabitCheckin');
const User = require('../models/User');

// Saída do tipo de hábito "vez alternada" (sem-vez-alternada). Tudo aqui lê e
// grava direto na coleção, sem passar pelo modelo: o tipo 'alternado' e o
// campo currentTurnUserId já saíram do modelo, e estes comandos precisam
// continuar achando (e conferindo) os registros antigos.

const OLD_TYPE = 'alternado';
// Decisão da tarefa (pergunta 1, resposta A): vira Sincronizado.
const NEW_TYPE = 'casal';

function filterFor(team) {
  return team ? { type: OLD_TYPE, team } : { type: OLD_TYPE };
}

// Cópia: os hábitos alternados (ativos e arquivados), todas as marcações deles
// e um resumo legível (nome, espaço, sequência, de quem é a vez, marcações).
async function collectAlternado({ team } = {}) {
  const habits = await Habit.collection.find(filterFor(team)).sort({ _id: 1 }).toArray();
  if (habits.length === 0) return { habits: [], checkins: [], summary: [] };

  const ids = habits.map((h) => h._id);
  const checkins = await HabitCheckin.collection.find({ habit: { $in: ids } }).sort({ _id: 1 }).toArray();

  const turnIds = habits.map((h) => h.currentTurnUserId).filter(Boolean);
  const turnUsers = await User.find({ _id: { $in: turnIds } }, 'name').lean();
  const nameOf = (id) => turnUsers.find((u) => String(u._id) === String(id))?.name ?? null;

  const summary = habits.map((h) => ({
    id: String(h._id),
    name: h.name,
    team: h.team,
    active: h.active,
    currentStreak: h.currentStreak ?? 0,
    bestStreak: h.bestStreak ?? 0,
    turn: nameOf(h.currentTurnUserId),
    checkins: checkins.filter((c) => String(c.habit) === String(h._id)).length,
  }));

  return { habits, checkins, summary };
}

// Conversão: cada hábito alternado vira Sincronizado e perde a vez. Nome,
// marcações e sequência ficam como estão. Só toca o que ainda é alternado,
// então rodar de novo não muda nada. Devolve quantos hábitos mudaram.
async function convertAlternado({ team } = {}) {
  const result = await Habit.collection.updateMany(filterFor(team), {
    $set: { type: NEW_TYPE, currentTurnUserId: null },
  });
  return result.modifiedCount;
}

// Limpeza final: apaga o campo da vez de todos os hábitos (convertidos ou não,
// de qualquer espaço). Rodar de novo não muda nada. Devolve quantos mudaram.
async function cleanupTurnField() {
  const result = await Habit.collection.updateMany(
    { currentTurnUserId: { $exists: true } },
    { $unset: { currentTurnUserId: '' } }
  );
  return result.modifiedCount;
}

// Conferência: quantos hábitos ainda são do tipo antigo e quantos ainda têm o
// campo da vez. O esperado no fim é { alternado: 0, withTurnField: 0 }.
async function checkAlternadoGone() {
  const [alternado, withTurnField] = await Promise.all([
    Habit.collection.countDocuments({ type: OLD_TYPE }),
    Habit.collection.countDocuments({ currentTurnUserId: { $exists: true } }),
  ]);
  return { alternado, withTurnField };
}

module.exports = { collectAlternado, convertAlternado, cleanupTurnField, checkAlternadoGone, OLD_TYPE, NEW_TYPE };
