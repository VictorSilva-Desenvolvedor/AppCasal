const express = require('express');
const cors = require('cors');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const userRoutes = require('./routes/userRoutes');
const activityLogRoutes = require('./routes/activityLogRoutes');
const pushRoutes = require('./routes/pushRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const financeCategoryRoutes = require('./routes/financeCategoryRoutes');
const coupleRoutes = require('./routes/coupleRoutes');
const financeEntryRoutes = require('./routes/financeEntryRoutes');
const reimbursementRoutes = require('./routes/reimbursementRoutes');
const financeGoalRoutes = require('./routes/financeGoalRoutes');
const financeMonthRoutes = require('./routes/financeMonthRoutes');
const financeImportRoutes = require('./routes/financeImportRoutes');
const emotionEntryRoutes = require('./routes/emotionEntryRoutes');
const habitRoutes = require('./routes/habitRoutes');
const habitCheckinRoutes = require('./routes/habitCheckinRoutes');
const watchlistItemRoutes = require('./routes/watchlistItemRoutes');
const watchlistRatingRoutes = require('./routes/watchlistRatingRoutes');
const taskItemRoutes = require('./routes/taskItemRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const vehicleMaintenanceRoutes = require('./routes/vehicleMaintenanceRoutes');
const vehiclePaymentRoutes = require('./routes/vehiclePaymentRoutes');
const botRoutes = require('./routes/botRoutes');
const todayRoutes = require('./routes/todayRoutes');
const routineRoutes = require('./routes/routineRoutes');
const { isFcmReady } = require('./services/fcmService');
const { currentClockStatus } = require('./services/clock');
const { queueStatus } = require('./services/notify/queue');

const app = express();

app.use(cors());
// Os avisos da Evolution (whatsapp-na-vps) entram antes de tudo, com leitor e
// tratamento de erro próprios: sem login, e nada do corpo vai para o registro
// (nem num JSON malformado).
app.use('/api/bot/whatsapp', require('./routes/whatsappWebhookRoutes'));
app.use(express.json());

// Conecta (ou reaproveita a conexão já aberta) antes de cada requisição —
// necessário em ambiente serverless, onde não há um bootstrap único que
// roda antes do processo aceitar requisições.
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/couple', coupleRoutes);
app.use('/api/finance-categories', financeCategoryRoutes);
app.use('/api/finance-entries', financeEntryRoutes);
app.use('/api/reimbursements', reimbursementRoutes);
app.use('/api/finance-goals', financeGoalRoutes);
app.use('/api/finance-months', financeMonthRoutes);
app.use('/api/finance-import', financeImportRoutes);
app.use('/api/emotion-entries', emotionEntryRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/habit-checkins', habitCheckinRoutes);
app.use('/api/watchlist-items', watchlistItemRoutes);
app.use('/api/watchlist-ratings', watchlistRatingRoutes);
app.use('/api/task-items', taskItemRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/vehicle-maintenances', vehicleMaintenanceRoutes);
app.use('/api/vehicle-payments', vehiclePaymentRoutes);
app.use('/api/bot', botRoutes);
app.use('/api/today', todayRoutes);
app.use('/api/checklist', require('./routes/checklistRoutes'));
app.use('/api/routines', routineRoutes);
app.use('/api/google', require('./routes/googleRoutes'));
app.use('/api/whatsapp', require('./routes/whatsappRoutes'));

app.get('/api/health', async (req, res) => {
  let notifyQueue = null;
  // A rota de saúde não pode ficar presa se o banco não responder.
  try {
    notifyQueue = await Promise.race([
      queueStatus(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000).unref()),
    ]);
  } catch (err) {
    notifyQueue = { error: 'indisponível' };
  }
  // A última passada do motor dos avisos (medir-avisos), ou null.
  const notifyTuning = require('./services/notify/tuning').passStatus();
  // O WhatsApp do robô (whatsapp-na-vps), ou null se desligado.
  let whatsapp = null;
  try {
    whatsapp = await Promise.race([
      require('./controllers/whatsappController').healthSummary(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000).unref()),
    ]);
  } catch (err) {
    whatsapp = { error: 'indisponível' };
  }
  res.json({ ok: true, fcm: isFcmReady(), clock: currentClockStatus(), notifyQueue, notifyTuning, whatsapp });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Registro duplicado' });
  }

  // Erros de conexão/autenticação com o MongoDB (ex.: credencial do Atlas
  // rotacionada, IP não liberado no Network Access) vazam a mensagem crua do
  // driver (ex.: "bad auth : Authentication failed.") — isso não deve chegar
  // ao usuário disfarçado de erro de login.
  if (
    err.name === 'MongoServerError' ||
    err.name === 'MongooseServerSelectionError' ||
    err.message?.includes('MONGO_URI')
  ) {
    return res.status(503).json({ message: 'Não foi possível conectar ao servidor. Tente novamente em instantes.' });
  }

  res.status(err.status || 500).json({ message: err.message || 'Erro interno do servidor' });
});

module.exports = app;
