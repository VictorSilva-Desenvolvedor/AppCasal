const mongoose = require('mongoose');

// Uma chamada da IA dos avisos (texto-por-ia): fornecedor, modelo, tempo,
// tokens, quantos avisos foram pedidos, quantos ganharam linha e o motivo de
// cada descarte. A conta de chamadas por dia fica no AiUsage (motivo
// "notify"); aqui fica o detalhe, para o placar e a revisão por amostra.
// Apagado sozinho depois de 90 dias.
const notifyTextRunSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    day: { type: String, required: true },
    // 'morning' (6h30), 'refresh' (o que mudou), 'immediate' (aviso que nasce
    // de alguém agir), 'boot' (o servidor subiu).
    kind: { type: String, required: true },
    provider: { type: String, default: '' },
    model: { type: String, default: '' },
    ms: { type: Number, default: 0 },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    notices: { type: Number, default: 0 },
    accepted: { type: Number, default: 0 },
    // motivo -> quantas opções foram descartadas por ele
    discards: { type: mongoose.Schema.Types.Mixed, default: {} },
    error: { type: String, default: null },
  },
  { timestamps: true }
);

notifyTextRunSchema.index({ team: 1, day: 1 });
notifyTextRunSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = mongoose.model('NotifyTextRun', notifyTextRunSchema);
