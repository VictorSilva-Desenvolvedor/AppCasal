const mongoose = require('mongoose');

// Uma linha da conversa do casal com o robô. A mensagem de uma pessoa guarda
// também a resposta do robô e o desfecho; a fala iniciada pelo robô
// (`announce`, sem mensagem antes) tem role 'bot' e não tem autor.
//
// Desfechos: 'processing' (em andamento), 'done' (fez), 'asked' (perguntou),
// 'refused' (entendeu, mas não faz; explica em texto), 'not_understood' e
// 'error'. Os dois últimos ficam com o X na tela (no app, o "não entendi" de
// uma pergunta leva a frase de ajuda). 'answered' (consultas-do-robo):
// respondeu uma consulta, sem mudar nada.
const ROLES = ['person', 'bot'];
const SOURCES = ['app', 'whatsapp', 'system'];
const OUTCOMES = ['processing', 'done', 'asked', 'refused', 'not_understood', 'error', 'answered'];

const botMessageSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    role: { type: String, enum: ROLES, default: 'person' },
    source: { type: String, enum: SOURCES, default: 'app' },
    // Identificador dado pela origem (no app, gerado pela tela a cada envio e
    // reenviado igual em caso de falha de rede). Único por origem e espaço.
    clientId: { type: String, default: null },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    text: { type: String, default: '' },
    // A pergunta do robô a que esta mensagem responde (BotPending ou a
    // mensagem que perguntou), quando vem ligada a ela.
    replyTo: { type: mongoose.Schema.Types.ObjectId, default: null },
    outcome: { type: String, enum: OUTCOMES, default: 'processing' },
    // Motivo guardado do X (erro ou não entendeu), para a tela oferecer
    // "tentar de novo" só no erro.
    reason: { type: String, default: null },
    reply: { type: String, default: null },
    question: { type: String, default: null },
    pending: { type: mongoose.Schema.Types.ObjectId, ref: 'BotPending', default: null },
    // O que `receive` devolveu, para a mesma mensagem repetida receber igual.
    result: { type: mongoose.Schema.Types.Mixed, default: null },
    // Grupo do WhatsApp (robo-no-grupo): os identificadores das linhas que o
    // robô mandou em resposta (a pergunta citada leva de volta a esta
    // mensagem), e as marcas "apagada no grupo", "editada" e "de áudio".
    groupReplyIds: { type: [String], default: undefined },
    deletedInGroupAt: { type: Date, default: null },
    editedAt: { type: Date, default: null },
    fromAudio: { type: Boolean, default: false },
    undoneAt: { type: Date, default: null },
    undoneBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

botMessageSchema.index(
  { team: 1, source: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } }
);
botMessageSchema.index({ team: 1, createdAt: -1 });
botMessageSchema.index({ team: 1, groupReplyIds: 1 }, { partialFilterExpression: { groupReplyIds: { $type: 'string' } } });

botMessageSchema.statics.ROLES = ROLES;
botMessageSchema.statics.SOURCES = SOURCES;
botMessageSchema.statics.OUTCOMES = OUTCOMES;

module.exports = mongoose.model('BotMessage', botMessageSchema);
