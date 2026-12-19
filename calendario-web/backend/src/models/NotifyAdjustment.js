const mongoose = require('mongoose');

// Uma mudança feita pelo motor dos avisos (medir-avisos; costuras.md
// "NotifyAdjustment"): mover o horário de um tipo flexível ou pôr um tipo
// leve em descanso. Guarda o motivo em números e pode ser desfeita.
//
// - move: `delta` é o deslocamento total, em minutos, a partir da hora da
//   grade (timetable.js); `fromTime`/`toTime` são as horas de antes e depois.
//   Vale a mudança de movimento mais nova do tipo que não foi desfeita.
// - rest: o tipo não é planejado até `until`; `restDays` é o tamanho do
//   descanso (14, 28, 56).
const KINDS = ['move', 'rest'];

const notifyAdjustmentSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true },
    kind: { type: String, enum: KINDS, required: true },
    fromTime: { type: String, default: null },
    toTime: { type: String, default: null },
    delta: { type: Number, default: 0 },
    until: { type: Date, default: null },
    restDays: { type: Number, default: null },
    // { measured, reacted, ignored, rate, bestTime? }
    reason: { type: mongoose.Schema.Types.Mixed, default: null },
    undoneAt: { type: Date, default: null },
    // Contada à pessoa na fala do robô.
    announcedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notifyAdjustmentSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('NotifyAdjustment', notifyAdjustmentSchema);
module.exports.KINDS = KINDS;
