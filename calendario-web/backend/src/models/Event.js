const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    name: { type: String, required: true },
    mimetype: { type: String, required: true },
  },
  { _id: false }
);

const recurrenceRuleSchema = new mongoose.Schema(
  {
    frequency: { type: String, enum: ['none', 'daily', 'weekly', 'monthly', 'yearly'], default: 'none' },
    interval: { type: Number, default: 1, min: 1 },
    daysOfWeek: {
      type: [Number],
      default: [],
      validate: {
        validator: (arr) => arr.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
        message: 'daysOfWeek deve conter apenas valores inteiros entre 0 (domingo) e 6 (sábado)',
      },
    },
    endDate: { type: Date, default: null },
    endCount: { type: Number, default: null, min: 1 },
  },
  { _id: false }
);

const CATEGORIES = ['trabalho', 'pessoal', 'saude', 'aniversario', 'financeiro', 'outro'];

// Contagem regressiva padrão: 10, 5, 3 e 1 dia (decisão do usuário, 17/12/2026).
// O "1 dia" é a véspera (A.vespera); os maiores, a contagem (A.contagem).
const DEFAULT_REMINDER_OFFSETS = [10, 5, 3, 1];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    date: { type: Date, required: true },
    // Horário opcional do compromisso ("HH:MM"); vazio = o dia todo.
    time: {
      type: String,
      default: '',
      match: [/^(|([01]\d|2[0-3]):[0-5]\d)$/, 'Horário deve estar no formato HH:MM'],
    },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    attachments: { type: [attachmentSchema], default: [] },
    recurring: { type: Boolean, default: false },
    recurrenceRule: { type: recurrenceRuleSchema, default: () => ({}) },
    category: { type: String, enum: CATEGORIES, default: null },
    color: { type: String, default: null },
    reminderOffsets: {
      type: [Number],
      default: () => [...DEFAULT_REMINDER_OFFSETS],
      validate: {
        validator: (arr) => arr.every((d) => Number.isInteger(d) && d >= 1 && d <= 90),
        message: 'reminderOffsets deve conter apenas inteiros entre 1 e 90 (dias)',
      },
    },
    hideWhenPast: { type: Boolean, default: false },
    // "É só de fulano": uma pessoa do casal. Vazio (null) quer dizer dos dois,
    // que é o normal. Não esconde o compromisso de ninguém no calendário; só
    // decide quem recebe os avisos dele (tarefa avisos-essenciais).
    onlyFor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Dias (AAAA-MM-DD) em que um compromisso que se repete NÃO acontece ("só
    // a próxima não tem"). A série continua igual nos outros dias. É a lista
    // que o Google Agenda vai ler (costuras.md). Criada em acoes-restantes.
    skippedDates: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
        message: 'skippedDates deve conter apenas datas AAAA-MM-DD',
      },
    },
    // O compromisso que se repete de onde este veio (calendario-enxuto): o
    // avulso de "só este dia" e a série nova de "este e os próximos" guardam a
    // série original. Vazio nos comuns.
    seriesOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    // A rotina que criou este compromisso (habito-tarefa). Dia, hora e nome
    // só mudam pela rotina.
    routine: { type: mongoose.Schema.Types.ObjectId, ref: 'Routine', default: null },
    team: { type: String, default: 'principal' },
  },
  { timestamps: true }
);

eventSchema.statics.CATEGORIES = CATEGORIES;
eventSchema.statics.DEFAULT_REMINDER_OFFSETS = DEFAULT_REMINDER_OFFSETS;

module.exports = mongoose.model('Event', eventSchema);
