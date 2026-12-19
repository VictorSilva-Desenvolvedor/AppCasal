const mongoose = require('mongoose');

// Resumo diário dos avisos (medir-avisos; costuras.md "NotifyDailyStat"): por
// pessoa, dia, tipo, hora (São Paulo) e origem do texto, quantos saíram e
// como ficaram (services/notify/metrics.js). Fica guardado depois que os
// avisos de mais de 90 dias são apagados.
const notifyDailyStatSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    day: { type: String, required: true },
    type: { type: String, required: true },
    hour: { type: Number, required: true },
    bodySource: { type: String, default: 'fixed' },
    sent: { type: Number, default: 0 },
    reacted: { type: Number, default: 0 },
    ignored: { type: Number, default: 0 },
    unknown: { type: Number, default: 0 },
    pending: { type: Number, default: 0 },
    excluded: { type: Number, default: 0 },
  },
  { timestamps: true }
);

notifyDailyStatSchema.index({ user: 1, day: 1, type: 1, hour: 1, bodySource: 1 }, { unique: true });

module.exports = mongoose.model('NotifyDailyStat', notifyDailyStatSchema);
