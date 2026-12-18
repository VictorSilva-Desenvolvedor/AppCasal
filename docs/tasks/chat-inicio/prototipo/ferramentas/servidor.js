// Servidor descartável do protótipo da tela inicial (chat-inicio, Missão 7).
// Banco em memória (mongodb-memory-server) com o casal de exemplo Victor e
// Maria; nunca o banco do .env. A IA não é chamada: a conversa é gravada
// direto no banco. Rodar da raiz do repositório:
//
//   node docs/tasks/chat-inicio/prototipo/ferramentas/servidor.js [porta]
//
// Contas: Victor / Maria / Sozinho (conta sem par, equipe à parte), senha "prototipo".
const path = require('path');

const backend = path.resolve(__dirname, '../../../../../calendario-web/backend');
const req = (p) => require(path.join(backend, p));
const { MongoMemoryServer } = req('node_modules/mongodb-memory-server');

async function main() {
  const mongod = await MongoMemoryServer.create();
  // Antes do dotenv: valores já definidos não são trocados pelo .env.
  Object.assign(process.env, {
    MONGO_URI: mongod.getUri('prototipo'),
    PORT: process.argv[2] || '3101',
    CLOCK_ENABLED: 'false',
    GEMINI_API_KEY: '',
    FCM_SERVICE_ACCOUNT_JSON: '',
    VAPID_PRIVATE_KEY: '',
    VAPID_PUBLIC_KEY: '',
    CLOUDINARY_API_KEY: '',
    TMDB_API_KEY: '',
    RAWG_API_KEY: '',
  });
  process.chdir(backend);
  req('src/server.js');

  const mongoose = req('node_modules/mongoose');
  await new Promise((resolve) => (mongoose.connection.readyState === 1 ? resolve() : mongoose.connection.once('open', resolve)));
  await seed();
  console.log(`Protótipo: banco em memória pronto, porta ${process.env.PORT}`);

  const stop = async () => {
    await mongoose.connection.close().catch(() => {});
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

async function seed() {
  const User = req('src/models/User');
  const Habit = req('src/models/Habit');
  const HabitCheckin = req('src/models/HabitCheckin');
  const TaskItem = req('src/models/TaskItem');
  const Event = req('src/models/Event');
  const BotMessage = req('src/models/BotMessage');
  const BotAction = req('src/models/BotAction');
  const BotPending = req('src/models/BotPending');
  const { todayKeyInTimezone, addDaysToKey } = req('src/utils/dayKey');

  const team = 'principal';
  const day = todayKeyInTimezone();
  const victor = await User.create({ name: 'Victor', password: 'prototipo', team });
  const maria = await User.create({ name: 'Maria', password: 'prototipo', team });
  await User.create({ name: 'Sozinho', password: 'prototipo', team: 'sozinho' });

  const academia = await Habit.create({ name: 'Academia', emoji: '🏋️', type: 'casal', createdBy: victor._id, team });
  const agua = await Habit.create({
    name: 'Beber água',
    emoji: '💧',
    type: 'individual',
    owner: maria._id,
    goalType: 'quantitativo',
    targetValue: 8,
    unit: 'copos',
    createdBy: maria._id,
    team,
  });
  await Habit.create({ name: 'Ler 10 páginas', emoji: '📖', type: 'individual', owner: victor._id, createdBy: victor._id, team });
  await HabitCheckin.create({ habit: academia._id, user: maria._id, day, team });
  await HabitCheckin.create({ habit: agua._id, user: maria._id, day, value: 3, team });

  const task = (o) => TaskItem.create({ kind: 'diaria', createdBy: victor._id, lastResetKey: day, team, ...o });
  const lixo = await task({ title: 'Levar o lixo', belongsTo: victor._id, completed: true, completedBy: victor._id, completedAt: new Date() });
  await task({ title: 'Regar as plantas', belongsTo: victor._id, period: 'manha' });
  await task({ title: 'Comprar ração', kind: 'unica', belongsTo: victor._id, lastResetKey: null });
  await task({ title: 'Lavar a louça', belongsTo: maria._id, period: 'noite', createdBy: maria._id });

  const ev = (o) => Event.create({ date: day, creator: victor._id, team, ...o });
  await ev({ title: 'Psicólogo', time: '08:30', onlyFor: victor._id });
  const dentista = await ev({ title: 'Dentista', time: '14:00' });
  await ev({ title: 'Jantar com a mãe', time: '20:00', onlyFor: maria._id });

  // A conversa: fez, não entendeu, perguntou, palpite "confira" e erro.
  const at = (min) => new Date(Date.now() - min * 60000);
  const msg = async (o, min) => {
    const m = await BotMessage.create({ team, role: 'person', source: 'app', clientId: `seed-${min}`, ...o });
    await BotMessage.collection.updateOne({ _id: m._id }, { $set: { createdAt: at(min), updatedAt: at(min) } });
    return m;
  };
  const m1 = await msg({ author: victor._id, text: 'levei o lixo', outcome: 'done', reply: 'Marquei Levar o lixo como feita.' }, 95);
  await BotAction.create({ team, message: m1._id, requestedBy: victor._id, kind: 'completeTask', itemType: 'TaskItem', itemId: lixo._id });
  await msg({ author: maria._id, text: 'kkkk', outcome: 'not_understood' }, 80);
  const m3 = await msg({ author: maria._id, text: 'dentista hoje às 14h', outcome: 'done', reply: 'Marquei Dentista para hoje às 14h.' }, 70);
  await BotAction.create({ team, message: m3._id, requestedBy: maria._id, kind: 'createEvent', itemType: 'Event', itemId: dentista._id });
  const palpite = await BotMessage.create({ team, role: 'bot', source: 'system', text: 'Ninguém respondeu, então anotei Comprar ração para o Victor. Confira.', outcome: 'done' });
  await BotMessage.collection.updateOne({ _id: palpite._id }, { $set: { createdAt: at(40) } });
  await BotAction.create({ team, message: palpite._id, requestedBy: maria._id, kind: 'createTask', itemType: 'TaskItem', itemId: lixo._id, needsReview: true });
  await msg({ author: victor._id, text: 'paguei a luz', outcome: 'error', reason: 'ai_timeout' }, 20);
  const m6 = await msg(
    { author: victor._id, text: `aniversário da Ana dia ${addDaysToKey(day, 1).slice(8)}`, outcome: 'asked', question: 'É todo ano?' },
    5
  );
  const pending = await BotPending.create({
    team,
    user: victor._id,
    message: m6._id,
    draft: {},
    missing: ['repeat'],
    question: 'É todo ano?',
    expiresAt: new Date(Date.now() + 55 * 60000),
  });
  await BotMessage.updateOne({ _id: m6._id }, { pending: pending._id });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
