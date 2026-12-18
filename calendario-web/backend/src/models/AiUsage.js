const mongoose = require('mongoose');

// Contador do uso da IA por dia (dia de São Paulo), por espaço do casal, para
// que foi usada, fornecedor e modelo. Chamada que falhou também conta. O preço
// não é guardado: é calculado na leitura pela tabela de services/bot/prices.js.
// texto-por-ia soma no mesmo contador, com outro `purpose`.
const aiUsageSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    purpose: { type: String, required: true },
    provider: { type: String, required: true },
    model: { type: String, default: '' },
    calls: { type: Number, default: 0 },
    failures: { type: Number, default: 0 },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
  },
  { timestamps: true }
);

aiUsageSchema.index({ team: 1, day: 1, purpose: 1, provider: 1, model: 1 }, { unique: true });

module.exports = mongoose.model('AiUsage', aiUsageSchema);
