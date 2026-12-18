const mongoose = require('mongoose');

// A pergunta em aberto de uma pessoa (uma por pessoa). Nomes dos campos
// combinados com catalogo-completo (costuras.md):
// - draft: o rascunho da ação que o robô ia fazer (forma da ação do `interpret`)
// - missing: o que falta ('dia', 'recurrence'…)
// - guess: o palpite gravado com "confira" se ninguém responder (null = sem
//   palpite seguro: vencida, não grava nada e avisa)
// - expiresAt: até quando a pergunta vale (1 hora; ver services/bot/pending.js)
const botPendingSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    message: { type: mongoose.Schema.Types.ObjectId, ref: 'BotMessage', required: true },
    draft: { type: mongoose.Schema.Types.Mixed, default: null },
    missing: { type: [String], default: [] },
    question: { type: String, required: true },
    guess: { type: mongoose.Schema.Types.Mixed, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

botPendingSchema.index({ team: 1, expiresAt: 1 });

module.exports = mongoose.model('BotPending', botPendingSchema);
