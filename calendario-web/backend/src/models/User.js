const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    photo: { type: String, default: '' },
    whatsappNumber: { type: String, default: '', trim: true },
    includeInHabits: { type: Boolean, default: true },
    // Fala no feminino ("Calma", "Amada") nas respostas do robô e nos avisos.
    // Pedido do usuário de 27/12/2026; marcado à mão na conta da Maria.
    feminine: { type: Boolean, default: false },
    // Isola dados entre o casal principal e a equipe de teste — não tem
    // relação com includeInHabits (que só controla pareamento de hábitos).
    team: { type: String, default: 'principal' },
    // "Visto por último" (medir-avisos): a última vez que o app estava na tela
    // da pessoa. Atualizado no máximo uma vez por minuto pelo porteiro.
    lastSeenAt: { type: Date, default: null },
    // Outros nomes pelos quais a pessoa é chamada nas mensagens ("Paulo",
    // "Clara"). Vão no contexto do robô (cerebro-do-robo). Sem tela por ora.
    aliases: { type: [String], default: [] },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.password;
  // Número de medição: não sai para as telas (nem para o par).
  delete obj.lastSeenAt;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
