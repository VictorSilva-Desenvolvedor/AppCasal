const mongoose = require('mongoose');

// A resposta ao aviso "foi?" (habito-tarefa): por compromisso, dia (São Paulo)
// e pessoa. Responder de novo troca a resposta. É o que a faixa "hoje" e o
// resumo da semana podem ler depois.
const ANSWERS = ['fui', 'nao-fui'];

const eventAttendanceSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    answer: { type: String, enum: ANSWERS, required: true },
  },
  { timestamps: true }
);

eventAttendanceSchema.index({ event: 1, day: 1, user: 1 }, { unique: true });
eventAttendanceSchema.statics.ANSWERS = ANSWERS;

module.exports = mongoose.model('EventAttendance', eventAttendanceSchema);
