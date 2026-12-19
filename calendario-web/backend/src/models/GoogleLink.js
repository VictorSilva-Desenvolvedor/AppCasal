const mongoose = require('mongoose');

// A conexão de uma pessoa com o Google Agenda (agenda-google). Uma por pessoa:
// cada um conecta a própria conta e o app escreve na agenda "AppCasal" dela.
// O e-mail mora aqui, não em User. Os tokens são guardados cifrados
// (services/google/crypto.js) e nunca saem para as telas.
const STATUSES = ['disconnected', 'connected', 'needs-reconnect'];

const googleLinkSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    status: { type: String, enum: STATUSES, default: 'disconnected' },
    email: { type: String, default: '' },
    // Identificador estável da conta Google (`sub` do id_token).
    googleSub: { type: String, default: '' },
    // Cifrados (iv:tag:texto, em base64).
    accessToken: { type: String, default: '' },
    refreshToken: { type: String, default: '' },
    accessExpiresAt: { type: Date, default: null },
    // A agenda "AppCasal" criada na conta da pessoa.
    calendarId: { type: String, default: '' },
    connectedAt: { type: Date, default: null },
    lastSyncAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
    // Quando avisamos "reconecte" (um aviso por queda).
    reconnectNotifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

googleLinkSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.accessToken;
  delete obj.refreshToken;
  delete obj.googleSub;
  return obj;
};

googleLinkSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('GoogleLink', googleLinkSchema);
