const mongoose = require('mongoose');

const deviceTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    token: { type: String, required: true, unique: true },
    platform: { type: String, default: 'android' },
    // Versão do app instalado (versionCode do Android). 2 ou maior monta o
    // aviso sozinho e mostra botões: recebe "só dados" (botoes-no-aviso).
    // Vazio = app antigo, que só entende "aviso pronto".
    appVersion: { type: Number, default: null },
    // Estado relatado pelo app a cada abertura (medir-avisos): se as
    // notificações estão liberadas e os grupos de som (canais) que a pessoa
    // calou no Android. Vazio = não relatou: "não sei".
    notifyPermission: { type: String, enum: ['granted', 'denied', 'prompt', null], default: null },
    mutedGroups: { type: [String], default: [] },
    stateAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DeviceToken', deviceTokenSchema);
