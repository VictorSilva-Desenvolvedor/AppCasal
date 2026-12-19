const mongoose = require('mongoose');

// Um compromisso enviado à agenda de uma pessoa (agenda-google). Fica à parte
// do compromisso porque o app apaga o compromisso de verdade: este registro
// sobrevive e diz qual evento tirar do Google. É também a fila de reenvio.
// O compromisso dos dois tem dois registros, um por pessoa; o identificador no
// Google é o mesmo nas duas agendas (cada agenda tem os seus).
const googleEventLinkSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    event: { type: mongoose.Schema.Types.ObjectId, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    googleId: { type: String, default() { return String(this.event); } },
    // A impressão do conteúdo enviado por último (null = ainda não foi).
    sentHash: { type: String, default: null },
    sentAt: { type: Date, default: null },
    // O que falta fazer: nada, enviar o conteúdo atual ou tirar do Google.
    pending: { type: String, enum: [null, 'upsert', 'delete'], default: null },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
  },
  { timestamps: true }
);

googleEventLinkSchema.index({ event: 1, user: 1 }, { unique: true });
googleEventLinkSchema.index({ user: 1, pending: 1, nextAttemptAt: 1 });

module.exports = mongoose.model('GoogleEventLink', googleEventLinkSchema);
