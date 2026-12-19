const mongoose = require('mongoose');

// A conta do dia de uma pessoa (catalogo-completo, services/notify/planner):
// quantos avisos a fila previa, quantos o planejador ligou ou cortou, e se o
// dia ficou "parado" (abaixo do piso). `ungroup` faz o "o que o parceiro fez"
// sair um por ação. `belowFloor` registra o dia que terminou abaixo do piso
// mesmo com as fontes leves (pergunta 4: manda menos e registra).
const notifyDayPlanSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    day: { type: String, required: true },
    forecast: { type: Number, default: 0 },
    ungroup: { type: Boolean, default: false },
    added: { type: [String], default: [] },
    cut: { type: [String], default: [] },
    belowFloor: { type: Boolean, default: false },
    // Descanso (medir-avisos): os tipos em descanso hoje, quantos avisos eles
    // dariam (contado uma vez por dia), quantos o planejador repôs com outra
    // fonte leve e quantos ficaram sem reposição (sem fato disponível).
    rested: { type: [String], default: [] },
    restGap: { type: Number, default: null },
    restAdded: { type: Number, default: 0 },
    restShort: { type: Number, default: 0 },
    countedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notifyDayPlanSchema.index({ user: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('NotifyDayPlan', notifyDayPlanSchema);
