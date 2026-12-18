require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { convertReminderOffsets } = require('./services/reminderOffsets');

// Migração única (avisos-essenciais): compromissos com a contagem antiga
// [5, 3, 1] passam a [10, 5, 3, 1]. Rodar uma vez na VPS depois de publicar:
// `npm run migrate:offsets`. Rodar de novo não muda nada.
connectDB()
  .then(async () => {
    const changed = await convertReminderOffsets();
    console.log(`Contagem regressiva: ${changed} compromisso(s) passaram de [5, 3, 1] para [10, 5, 3, 1].`);
  })
  .catch((err) => {
    console.error('Falha na migração da contagem regressiva:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());
