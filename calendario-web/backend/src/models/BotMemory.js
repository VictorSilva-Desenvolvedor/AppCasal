const mongoose = require('mongoose');

// A memória do robô (robo-autonomo): o que ele aprendeu sozinho sobre o casal
// ("palhaço" é apelido de alguém; a Clara chama o salário de "Ganhos"). A IA
// anota pelo campo `remember` da resposta; as anotações voltam no contexto de
// cada mensagem e aparecem em Configurações, onde dá para apagar uma a uma.
const botMemorySchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 200 },
    // A mensagem da conversa em que o robô aprendeu (BotMessage).
    sourceMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'BotMessage', default: null },
    // Quem escreveu a mensagem de onde veio a anotação.
    learnedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

botMemorySchema.index({ team: 1, createdAt: 1 });

module.exports = mongoose.model('BotMemory', botMemorySchema);
