const mongoose = require('mongoose');

// O que cada ação do robô criou ou mudou, com o valor de antes. É o que
// permite desfazer (services/actions/undoAction.js). Ações vindas do app não
// gravam este registro.
const KINDS = [
  'createEvent',
  'createTask',
  'completeTask',
  'checkinHabit',
  // Entrega 2 (acoes-restantes).
  'payVehiclePayment',
  'createFinanceEntry',
  'saveWatchlistItem',
  'updateEvent',
  'deleteEvent',
  'skipEventDate',
  'createRecurringBill',
  'payFinanceEntry',
  // Rotina conectada (habito-tarefa).
  'createRoutine',
  'skipRoutineWeek',
  'createHabit',
  // Registrar como a pessoa está (pedido do usuário, frase 41).
  'createEmotionEntry',
  // Corrigir, apagar, pausar e configurar (acoes-completas).
  'updateTask',
  'deleteTask',
  'updateHabit',
  'archiveHabit',
  'deleteHabit',
  'pauseItem',
  'updateFinanceEntry',
  'markWatched',
  'updateOdometer',
  'registerMaintenance',
  'updateNoticeSettings',
  'updateAppearance',
];
const ITEM_TYPES = [
  'Event',
  'TaskItem',
  'HabitCheckin',
  'VehiclePayment',
  'FinanceEntry',
  'WatchlistItem',
  'Routine',
  'Habit',
  'EmotionEntry',
  'Vehicle',
  'VehicleMaintenance',
  'Settings',
];

const botActionSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    // A mensagem do robô que originou a ação (registro BotMessage, criado em
    // cerebro-do-robo). Pode faltar enquanto o robô não existe.
    message: { type: mongoose.Schema.Types.ObjectId, default: null },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: KINDS, required: true },
    itemType: { type: String, enum: ITEM_TYPES, required: true },
    itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // Valor de antes, no que o desfazer precisa restaurar: nada ao criar; o
    // estado de concluída ao concluir; nada ao marcar hábito (registros antigos
    // ainda trazem a vez do tipo alternado, que saiu do app e é ignorada).
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    // Foto do item logo depois da ação. O desfazer compara com o item de agora
    // para saber se alguém já mexeu.
    after: { type: mongoose.Schema.Types.Mixed, default: null },
    undoneAt: { type: Date, default: null },
    undoneBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Marca "confira": o robô agiu com dúvida e pede que alguém confira.
    // Criada aqui; preenchida em cerebro-do-robo; contada em chat-inicio.
    needsReview: { type: Boolean, default: false },
    // Quem confirmou "confira" (POST /api/bot/review/:actionId) e quando.
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Quem respondeu "sim" à pergunta do robô, quando não foi quem pediu (o
    // par, respondendo ligado à pergunta). cerebro-do-robo.
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

botActionSchema.index({ team: 1, message: 1 });
botActionSchema.index({ team: 1, needsReview: 1 });

botActionSchema.statics.KINDS = KINDS;
botActionSchema.statics.ITEM_TYPES = ITEM_TYPES;

module.exports = mongoose.model('BotAction', botActionSchema);
