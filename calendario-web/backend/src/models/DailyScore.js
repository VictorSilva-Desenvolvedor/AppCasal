const mongoose = require('mongoose');

// Placar do dia de uma pessoa (catalogo-completo; costuras.md "DailyScore").
// A tarefa diária não guarda histórico: a virada apaga o "feito". Por isso o
// placar é gravado antes da virada (taskItemResetService), e o resumo da
// semana e o parcial do casal leem daqui. Hábitos entram junto (rotinas
// contam como hábito).
const dailyScoreSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    day: { type: String, required: true },
    tasksDone: { type: Number, default: 0 },
    tasksTotal: { type: Number, default: 0 },
    habitsDone: { type: Number, default: 0 },
    habitsTotal: { type: Number, default: 0 },
  },
  { timestamps: true }
);

dailyScoreSchema.index({ user: 1, day: 1 }, { unique: true });
dailyScoreSchema.index({ team: 1, day: 1 });

module.exports = mongoose.model('DailyScore', dailyScoreSchema);
