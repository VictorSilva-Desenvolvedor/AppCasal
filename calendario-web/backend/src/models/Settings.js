const mongoose = require('mongoose');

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
    hidePastEventsByDefault: { type: Boolean, default: false },
    financeDefaultScope: { type: String, enum: ['self', 'partner'], default: 'self' },
    activityLogLimit: { type: Number, enum: [50, 100, 200, 500], default: 200 },
    hideFinanceValues: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
