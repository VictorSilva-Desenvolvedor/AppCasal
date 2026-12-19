const mongoose = require('mongoose');

// Preferências de aviso (ajustes-de-avisos). Os valores aceitos moram em
// services/notify/preferences.js; aqui só a forma. `savedAt` nulo quer dizer
// "a pessoa nunca salvou a página Avisos": vale a tradução das chaves antigas.
const FAMILY_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const familyFlags = Object.fromEntries(FAMILY_LETTERS.map((l) => [l, { type: Boolean, default: true }]));
const familySound = Object.fromEntries(
  FAMILY_LETTERS.map((l) => [l, { type: String, enum: ['app', 'on', 'off'], default: 'app' }])
);
const notifySchema = new mongoose.Schema(
  {
    level: { type: String, enum: ['essencial', 'medio', 'completo'], default: 'completo' },
    tone: { type: String, enum: ['direto', 'carinhoso', 'brincalhao'], default: 'carinhoso' },
    families: { type: new mongoose.Schema(familyFlags, { _id: false }), default: () => ({}) },
    mutedTypes: { type: [String], default: [] },
    sound: { type: new mongoose.Schema(familySound, { _id: false }), default: () => ({}) },
    // O compromisso de hora marcada avisa dentro do silêncio da noite.
    timedBreaksQuiet: { type: Boolean, default: true },
    // "Ajustar sozinho" (medir-avisos).
    autoTune: { type: Boolean, default: true },
    savedAt: { type: Date, default: null },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    colorTheme: {
      type: String,
      enum: ['indigo', 'rose', 'blue', 'green', 'orange', 'red', 'teal', 'amber', 'miku', 'black-green'],
      default: 'indigo',
    },
    background: { type: String, default: '' },
    sidebarCollapsed: { type: Boolean, default: false },
    notificationChannel: { type: String, enum: ['whatsapp', 'push', 'both'], default: 'both' },
    remindersMuted: { type: Boolean, default: false },
    notifyOnInvite: { type: Boolean, default: true },
    habitRemindersMuted: { type: Boolean, default: false },
    notifyOnHabitNudge: { type: Boolean, default: true },
    notifyOnPartnerActivity: { type: Boolean, default: true },
    // Silêncio à noite e pausa (fila-de-avisos). Hora "HH:MM" de São Paulo;
    // o início vale inclusive e o fim, exclusive. A tela é de ajustes-de-avisos.
    quietStart: { type: String, default: '22:00', match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    quietEnd: { type: String, default: '04:30', match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    pausedUntil: { type: Date, default: null },
    // Silêncio à noite ligado ou não (ajustes-de-avisos).
    quietEnabled: { type: Boolean, default: true },
    notify: { type: notifySchema, default: () => ({}) },
    hidePastEventsByDefault: { type: Boolean, default: false },
    financeDefaultScope: { type: String, enum: ['self', 'partner'], default: 'self' },
    activityLogLimit: { type: Number, enum: [50, 100, 200, 500], default: 200 },
    hideFinanceValues: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
