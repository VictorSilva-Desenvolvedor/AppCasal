const mongoose = require('mongoose');

// Registro curto da ligação do WhatsApp (whatsapp-na-vps): quedas (com a hora
// em que caiu e voltou), reinícios pedidos pelo servidor e o modo "só app".
// Nunca guarda conteúdo de mensagem. Apagado sozinho depois de 90 dias.
const KINDS = ['outage', 'restart', 'app-only-on', 'app-only-off'];

const whatsappLogSchema = new mongoose.Schema(
  {
    team: { type: String, required: true, index: true },
    kind: { type: String, enum: KINDS, required: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    // Motivo curto, sem dado de conversa: 'sem-sinal', 'desconectado',
    // 'evolution-fora', 'manual', 'restrito'...
    reason: { type: String, default: '' },
  },
  { timestamps: true }
);

whatsappLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

whatsappLogSchema.statics.KINDS = KINDS;

module.exports = mongoose.model('WhatsappLog', whatsappLogSchema);
