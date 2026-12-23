const mongoose = require('mongoose');

// Uma mensagem automática ao grupo do casal (resumo-no-grupo). Não passa pela
// fila de avisos, que é por pessoa: o resumo do grupo sairia em dobro. Um
// registro por assunto e por dia (e por pessoa, na enquete de tarefas), com
// chave única: duas rodadas ou dois servidores não mandam duas vezes.
//
// Estados: 'sending' (marcado antes de enviar; se o servidor cair no meio,
// não reenvia), 'sent', 'skipped' (passou do teto do dia), 'expired' (venceu
// sem poder sair), 'failed' (a Evolution recusou), 'empty' (nada a dizer).
const STATES = ['sending', 'sent', 'skipped', 'expired', 'failed', 'empty'];
// 'consulta': a enquete que responde "quais minhas tarefas?" no grupo
// (consultas-do-robo, 23/12/2026); uma por resposta do robô.
const SUBJECTS = ['manha', 'tarefas', 'cobranca', 'semanal', 'consulta'];

const optionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    // null: a opção "Ainda nenhuma" (enquete de uma tarefa só).
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'TaskItem', default: null },
    // Enquete de consulta de hábitos: o hábito da opção (no lugar da tarefa).
    habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', default: null },
  },
  { _id: false }
);

const voteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // A escolha inteira desta pessoa no último voto lido (nomes das opções).
    options: { type: [String], default: [] },
    at: { type: Date, default: null },
  },
  { _id: false }
);

const markSchema = new mongoose.Schema(
  {
    // Um dos dois: a tarefa ou o hábito que a enquete marcou.
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'TaskItem', default: null },
    habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', default: null },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: false }
);

const groupPostSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    subject: { type: String, enum: SUBJECTS, required: true },
    day: { type: String, required: true }, // YYYY-MM-DD, São Paulo
    // Enquete de tarefas: de quem são as tarefas.
    person: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    key: { type: String, required: true, unique: true },
    state: { type: String, enum: STATES, required: true },
    reason: { type: String, default: '' },
    text: { type: String, default: '' },
    sentAt: { type: Date, default: null },
    // Identificador da mensagem (ou da enquete) no WhatsApp.
    messageId: { type: String, default: null },
    // Enquete: opção -> tarefa, os votos de cada pessoa e o que a enquete marcou.
    options: { type: [optionSchema], default: undefined },
    votes: { type: [voteSchema], default: undefined },
    marked: { type: [markSchema], default: undefined },
  },
  { timestamps: true }
);

groupPostSchema.index({ team: 1, day: 1 });
groupPostSchema.index({ team: 1, messageId: 1 });
groupPostSchema.statics.STATES = STATES;
groupPostSchema.statics.SUBJECTS = SUBJECTS;

module.exports = mongoose.model('GroupPost', groupPostSchema);
