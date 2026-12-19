const EmotionEntry = require('../../models/EmotionEntry');
const { logActivity } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { timeKeyFromDate } = require('../../utils/dayKey');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');

// Título genérico: a emoção e a nota nunca entram em texto compartilhado (o
// aviso ao par diz a emoção e o motivo, montado pelo tipo E.humor).
const GENERIC_ITEM_TITLE = 'um registro de emoção';
const POPULATE = { path: 'user', select: 'name' };

// As faixas do registro, na ordem do dia. Mesma regra de `currentPeriod`
// (frontend, emocoesUtils.js): 00:00–04:59 madrugada · 05:00–11:59 manhã ·
// 12:00–17:59 tarde · 18:00–23:59 noite. A madrugada fica só dentro do app.
const PERIODS = ['madrugada', 'manha', 'tarde', 'noite'];
const QUIET_PERIOD = 'madrugada';

// A faixa de um instante, pela hora de São Paulo.
function periodAt(date = new Date()) {
  const hour = Number(timeKeyFromDate(date).slice(0, 2));
  if (hour < 5) return 'madrugada';
  if (hour < 12) return 'manha';
  if (hour < 18) return 'tarde';
  return 'noite';
}

// Registrar como a pessoa está. Mesmas regras da rota POST
// /api/emotion-entries: dia, faixa, emoção e intensidade obrigatórios; o
// registro é sempre de quem age; histórico com título genérico; avisa a fila e
// o par (E.humor, pela porta única), nunca na faixa da madrugada.
async function createEmotionEntry(actor, input = {}, { now = new Date() } = {}) {
  const { day, period, emotion, intensity, note, reasons, reasonOther } = input;

  if (!day || !period || !emotion || !intensity) {
    throw actionError(400, 'Dia, período, emoção e intensidade são obrigatórios');
  }

  const entry = await EmotionEntry.create({
    day,
    period,
    emotion,
    intensity,
    note: note || '',
    reasons: reasons || [],
    reasonOther: reasonOther || '',
    user: actor.userId,
    team: actor.team,
  });

  await logActivity({
    actor: actor.userId,
    action: 'created',
    module: 'emocao',
    item: entry,
    itemTitle: GENERIC_ITEM_TITLE,
    team: actor.team,
  });

  const botAction = await recordBotAction(actor, { kind: 'createEmotionEntry', itemType: 'EmotionEntry', item: entry });
  // A fila primeiro: `itemChanged` cancela os avisos pendentes do item, e o
  // aviso de humor que sai logo abaixo é justamente um aviso deste item.
  await announceItemChanged(actor, { itemType: 'EmotionEntry', itemId: entry._id, change: 'created' });

  if (entry.period !== QUIET_PERIOD) {
    await partnerDid(
      {
        actorId: actor.userId,
        kind: 'emotion',
        itemType: 'EmotionEntry',
        itemId: entry._id,
        key: `${entry._id}:${entry.emotion}`,
        tag: `E.humor:${entry._id}`,
        basis: { emotion: entry.emotion },
        link: `/app/emocoes?item=${entry._id}`,
      },
      { now }
    );
  }

  const populated = await entry.populate(POPULATE);
  return { entry: populated, botAction };
}

module.exports = { createEmotionEntry, periodAt, PERIODS, QUIET_PERIOD, GENERIC_ITEM_TITLE };
