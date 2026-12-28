// `undo`: desfaz tudo o que uma mensagem fez, da última ação para a primeira,
// por qualquer um dos dois do casal. Se alguma ação passou do prazo do
// desfazer direto (3 dias), nada muda sem `confirm`: a resposta traz a lista
// do que vai mudar. Nada aqui chama a IA.
const mongoose = require('mongoose');
const BotMessage = require('../../models/BotMessage');
const BotAction = require('../../models/BotAction');
const { makeActor } = require('../actions/actor');
const { undoAction, previewUndo, UNDO_DIRECT_MS } = require('../actions/undoAction');
const { announce } = require('./conversation');
const replies = require('./replies');

// Devolve { status, changes, refusals }: status 'undone', 'needsConfirmation',
// 'refused' ou 'notFound' (mensagem que não existe ou de outro casal).
// `quiet` (robo-autonomo): o robô desfaz para corrigir, e a resposta dele já
// conta o que mudou; não fala de novo na conversa. `correctedBy`: a mensagem
// que corrigiu (a desfeita vira item de revisão "corrigida", não "desfeita").
async function undo({ team, userId, messageId, confirm = false, quiet = false, correctedBy = null, now = new Date() }) {
  const msg = mongoose.isValidObjectId(messageId) ? await BotMessage.findOne({ _id: messageId, team }) : null;
  if (!msg) return { status: 'notFound', changes: [], refusals: [] };

  const actions = await BotAction.find({ team, message: msg._id }).sort({ createdAt: -1, _id: -1 });
  if (!actions.length) return { status: 'refused', changes: [], refusals: ['Esta mensagem não fez nada para desfazer'] };
  const open = actions.filter((a) => !a.undoneAt);
  if (!open.length) return { status: 'refused', changes: [], refusals: ['Esta mensagem já foi desfeita'] };

  const actor = makeActor({ userId, team, source: 'app' });
  const changes = [];
  const refusals = [];

  const old = open.some((a) => now.getTime() - a.createdAt.getTime() > UNDO_DIRECT_MS);
  if (old && !confirm) {
    for (const a of open) {
      const preview = await previewUndo(a._id, { actor });
      if (preview.status === 'refused') refusals.push(preview.reason);
      else changes.push(...preview.changes);
    }
    return { status: 'needsConfirmation', changes, refusals };
  }

  let undone = 0;
  for (const a of open) {
    const out = await undoAction(a._id, { actor, confirm: true, now });
    if (out.status === 'undone') {
      undone += 1;
      changes.push(...out.changes);
    } else {
      refusals.push(out.reason);
    }
  }

  if (undone) {
    msg.undoneAt = now;
    msg.undoneBy = userId;
    // Aprender com os erros (robo-autonomo): a mensagem desfeita vai para a revisão.
    msg.learn = correctedBy ? { kind: 'corrected', at: now, by: correctedBy } : { kind: 'undone', at: now };
    await msg.save();
    if (!quiet) await announce({ team, text: replies.undone(changes.length ? changes : ['nada mudou']) });
  }
  return { status: undone ? 'undone' : 'refused', changes, refusals };
}

module.exports = { undo };
