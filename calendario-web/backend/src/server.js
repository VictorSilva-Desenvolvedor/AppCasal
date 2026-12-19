require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const app = require('./app');
const { createClock, isClockEnabled, recoverMissedWork, setCurrentClock } = require('./services/clock');

const PORT = process.env.PORT || 3000;

// Ao receber a ordem de parar (reinício do serviço, publicação nova): deixa
// de aceitar chamadas, espera a rodada do relógio em andamento e fecha a
// ligação com o banco.
function setupShutdown(server, clock) {
  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Recebido ${signal}: desligando com ordem...`);
    const force = setTimeout(() => process.exit(1), 25000);
    force.unref();
    try {
      await new Promise((resolve) => server.close(resolve));
      if (clock) await clock.stop();
      await mongoose.connection.close();
      process.exit(0);
    } catch (err) {
      console.error('Falha no desligamento:', err.message);
      process.exit(1);
    }
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

connectDB()
  .then(() => {
    const server = app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));

    let clock = null;
    if (isClockEnabled()) {
      // Recupera o que pode ter sido perdido com o processo fora do ar na
      // hora dos despertadores (publicação, reinício, queda).
      recoverMissedWork();
      clock = createClock();
      clock.start();
      setCurrentClock(clock);
      console.log('Relógio ligado (CLOCK_ENABLED=true).');
    } else {
      console.log('Relógio desligado: nenhum lembrete é enviado por este processo. Ligue com CLOCK_ENABLED=true.');
    }

    // As mensagens do grupo do WhatsApp entram no motor do robô (robo-no-grupo).
    require('./services/whatsapp/groupInbox').start();

    setupShutdown(server, clock);
  })
  .catch((err) => {
    console.error('Falha ao conectar no MongoDB:', err.message);
    process.exit(1);
  });
