const mongoose = require('mongoose');

// A rotina conectada (habito-tarefa): "psicólogo toda quarta às 15h" guardado
// uma vez só. Escreve no compromisso, no hábito e na tarefa, que apontam para
// ela pelo campo `routine`. O "feito" verdadeiro é a marcação do hábito.
//
// A semana da rotina vai de segunda a domingo (utils/dayKey.js, mondayStartKey).
// Semana pulada não conta nem quebra a sequência; fica aqui, pela segunda-feira
// dela. O compromisso recebe as datas puladas em Event.skippedDates.
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

const routineSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    // De quem é a rotina: uma pessoa só (pedido "dos dois" vira duas rotinas).
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    daysOfWeek: {
      type: [Number],
      validate: {
        validator: (arr) => arr.length > 0 && arr.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
        message: 'Escolha ao menos um dia da semana (0 a 6)',
      },
    },
    time: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário deve estar no formato HH:MM'],
    },
    // Primeiro dia que vale (São Paulo). Semanas antes dele não entram na conta.
    startDay: { type: String, required: true, match: DAY_KEY },
    // Segundas-feiras (AAAA-MM-DD) das semanas puladas.
    skippedWeeks: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.every((d) => DAY_KEY.test(d)),
        message: 'skippedWeeks deve conter apenas datas AAAA-MM-DD',
      },
    },
    // O compromisso atual e os que a rotina já encerrou ao mudar de dia ou hora
    // (apagar a rotina apaga todos).
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    pastEvents: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', default: null },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'TaskItem', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Apagada: compromisso e tarefa saíram, o hábito ficou arquivado.
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

routineSchema.index({ team: 1, archived: 1 });

module.exports = mongoose.model('Routine', routineSchema);
