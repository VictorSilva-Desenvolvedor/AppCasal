const mongoose = require('mongoose');

// A ligação do WhatsApp do robô (whatsapp-na-vps). Uma por espaço do casal:
// o número do dono, ligado à Evolution na VPS, e o grupo do casal.
//
// Duas medidas separadas (a lição do app-familia): `state` é o que a Evolution
// informa; `lastSignalAt` é a hora do último aviso que ela mandou, de qualquer
// conversa. "Conectado" sem sinal há muito tempo, de dia, é "sem sinal".
const STATES = ['disconnected', 'connecting', 'connected'];

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'partner'], required: true },
    // As formas com que o WhatsApp entrega esta pessoa: o número
    // (`...@s.whatsapp.net`) e o identificador anônimo (`...@lid`).
    jids: { type: [String], default: [] },
    name: { type: String, default: '' },
  },
  { _id: false }
);

const whatsappLinkSchema = new mongoose.Schema(
  {
    team: { type: String, required: true, unique: true },
    // Dono do número (quem pareia). Só ele recebe o QR code.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    state: { type: String, enum: STATES, default: 'disconnected' },
    stateSince: { type: Date, default: null },
    // Último motivo de queda que a Evolution mandou (401 = desconectado no
    // celular; 403 = proibido; 402 e 406 também não reconectam).
    lastStatusReason: { type: Number, default: null },
    // O número conectado (só dígitos), quando a Evolution entrega.
    phone: { type: String, default: '' },
    lastSignalAt: { type: Date, default: null },
    lastRestartAt: { type: Date, default: null },
    // Queda em andamento: desde quando, e se o aviso "sem sinal" já saiu.
    outageStartedAt: { type: Date, default: null },
    outageNotifiedAt: { type: Date, default: null },
    // Modo "só app": automático (o número caiu de vez) ou forçado à mão.
    appOnlyAuto: { type: Boolean, default: false },
    appOnlyForced: { type: Boolean, default: false },
    appOnlySince: { type: Date, default: null },
    // O grupo do casal, escolhido na lista dos grupos do número.
    groupJid: { type: String, default: '' },
    groupName: { type: String, default: '' },
    // Quando o grupo foi cadastrado (robo-no-grupo): mensagem de antes disso
    // não é tratada.
    groupSince: { type: Date, default: null },
    // O nome do robô, depois do 🤖 nas linhas do grupo (robo-no-grupo).
    robotName: { type: String, default: '', maxlength: 20 },
    members: { type: [memberSchema], default: [] },
    // As mensagens automáticas no grupo (resumo-no-grupo): ligadas e o horário
    // do resumo da manhã (as enquetes de tarefas saem logo depois). Começam
    // desligadas: o dono liga no cartão depois da conferência no grupo real.
    groupPosts: {
      enabled: { type: Boolean, default: false },
      morningTime: { type: String, default: '07:00' },
    },
    // Identificadores das últimas mensagens que o robô mandou (para ele não
    // ler a si mesmo, em robo-no-grupo).
    sentIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

whatsappLinkSchema.statics.STATES = STATES;

module.exports = mongoose.model('WhatsappLink', whatsappLinkSchema);
