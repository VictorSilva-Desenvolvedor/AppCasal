const mongoose = require('mongoose');

// A conexão do espaço do casal com o Google Drive (contexto-no-drive). Uma por
// espaço: a pasta "AppCasal — robô" fica no Drive de quem conectou (o dono,
// Victor). Separada do GoogleLink da agenda: quem só usa a agenda nunca dá
// acesso ao Drive, e desconectar um não mexe no outro. Os tokens são
// guardados cifrados (services/google/crypto.js) e nunca saem para as telas.
const STATUSES = ['disconnected', 'connected', 'needs-reconnect'];

const driveLinkSchema = new mongoose.Schema(
  {
    team: { type: String, required: true, unique: true },
    // Quem conectou: só essa pessoa desconecta ou troca a conta.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: STATUSES, default: 'disconnected' },
    email: { type: String, default: '' },
    googleSub: { type: String, default: '' },
    // Cifrados (iv:tag:texto, em base64).
    accessToken: { type: String, default: '' },
    refreshToken: { type: String, default: '' },
    accessExpiresAt: { type: Date, default: null },
    // A pasta, a subpasta `conversas` e os arquivos já criados (nome -> id).
    folderId: { type: String, default: '' },
    conversationsFolderId: { type: String, default: '' },
    files: { type: Map, of: String, default: () => new Map() },
    // Até onde as conversas já foram enviadas (updatedAt das mensagens).
    sentUntil: { type: Date, default: null },
    readmeWrittenAt: { type: Date, default: null },
    contextWrittenAt: { type: Date, default: null },
    lastSentAt: { type: Date, default: null },
    connectedAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
    lastErrorAt: { type: Date, default: null },
    failures: { type: Number, default: 0 },
  },
  { timestamps: true }
);

driveLinkSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.accessToken;
  delete obj.refreshToken;
  delete obj.googleSub;
  return obj;
};

driveLinkSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('DriveLink', driveLinkSchema);
