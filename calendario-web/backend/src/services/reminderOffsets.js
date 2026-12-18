// Conversão única da contagem regressiva (avisos-essenciais, Missão 14c): os
// compromissos com exatamente o padrão antigo [5, 3, 1] ganham o 10. Quem
// escolheu outra lista fica como está. Rodar de novo não muda nada.
const Event = require('../models/Event');

const OLD_DEFAULT = [5, 3, 1];

async function convertReminderOffsets() {
  const res = await Event.updateMany(
    { reminderOffsets: OLD_DEFAULT },
    { $set: { reminderOffsets: Event.DEFAULT_REMINDER_OFFSETS } }
  );
  return res.modifiedCount;
}

module.exports = { convertReminderOffsets };
