// A memória do robô (robo-autonomo) para a tela de Configurações: listar e
// apagar uma anotação. E os itens de revisão (aprender com os erros): as
// mensagens que falharam, foram desfeitas ou corrigidas. Nada aqui chama a IA.
const mongoose = require('mongoose');
const BotMemory = require('../../models/BotMemory');
const BotMessage = require('../../models/BotMessage');

function noteView(n) {
  return { id: String(n._id), text: n.text, createdAt: n.createdAt };
}

async function listMemory({ team }) {
  const notes = await BotMemory.find({ team }).sort({ createdAt: -1 }).lean();
  return { notes: notes.map(noteView) };
}

// Apaga uma anotação do casal. De outro casal (ou inexistente): false.
async function deleteMemory({ team, id }) {
  if (!mongoose.isValidObjectId(id)) return false;
  const out = await BotMemory.deleteOne({ _id: id, team });
  return out.deletedCount === 1;
}

const LEARN_PAGE = 50;

// Os itens de revisão, do mais novo para o mais velho: o texto, o que o robô
// respondeu, o tipo (falhou, desfeita, corrigida) e, na corrigida, a
// mensagem que corrigiu.
async function listLearning({ team, limit = LEARN_PAGE }) {
  const size = Math.min(Math.max(Number(limit) || LEARN_PAGE, 1), 200);
  const items = await BotMessage.find({ team, 'learn.kind': { $in: ['failed', 'undone', 'corrected'] } })
    .sort({ createdAt: -1 })
    .limit(size)
    .lean();
  const byIds = items.map((m) => m.learn && m.learn.by).filter(Boolean);
  const fixes = new Map((await BotMessage.find({ _id: { $in: byIds }, team }).select('text').lean()).map((m) => [String(m._id), m.text]));
  return {
    items: items.map((m) => ({
      id: String(m._id),
      source: m.source,
      text: m.text,
      reply: m.reply,
      outcome: m.outcome,
      reason: m.reason,
      kind: m.learn.kind,
      at: m.learn.at || m.createdAt,
      correctedBy: m.learn.by ? fixes.get(String(m.learn.by)) || null : null,
      createdAt: m.createdAt,
    })),
  };
}

module.exports = { listMemory, deleteMemory, listLearning };
