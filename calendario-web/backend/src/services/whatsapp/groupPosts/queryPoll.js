// A enquete que responde uma consulta no grupo (consultas-do-robo,
// 23/12/2026): "me dê as tarefas de hoje" vira enquete de múltipla escolha;
// o voto marca como feito pelo mesmo caminho da enquete de tarefas
// (votes.js, handleVote). Um registro GroupPost por resposta ('consulta'),
// com a chave da mensagem do robô: a mesma mensagem não manda duas.
// Sai pelas travas de sendPollToGroup (grupo cadastrado, "só app" e o
// disjuntor). Não conta no teto das mensagens automáticas: é resposta.
const GroupPost = require('../../../models/GroupPost');
const { sendPollToGroup } = require('../sendToGroup');
const { checklistPoll } = require('./compose');

// Devolve { id } quando a enquete saiu; null quando não há item aberto (o
// robô responde em texto). Falha ao enviar: lança (quem chama manda o texto).
async function sendQueryPoll({ team, botMessageId, checklist, index = 0, now = new Date() }) {
  const poll = checklistPoll(checklist);
  if (!poll) return null;
  const key = `${team}:consulta:${botMessageId}:${index}`;
  let post;
  try {
    post = await GroupPost.create({
      team,
      subject: 'consulta',
      day: checklist.day,
      person: checklist.personId,
      key,
      state: 'sending',
      text: poll.name,
      options: poll.options,
      votes: [],
      marked: [],
    });
  } catch (err) {
    if (err.code === 11000) return null;
    throw err;
  }
  try {
    const out = await sendPollToGroup({ team, name: poll.name, values: poll.options.map((o) => o.name) });
    await GroupPost.updateOne({ _id: post._id }, { state: 'sent', sentAt: now, messageId: out.id || null });
    return { id: out.id || null };
  } catch (err) {
    await GroupPost.updateOne({ _id: post._id }, { state: 'failed', sentAt: now, reason: err.code || 'erro' });
    throw err;
  }
}

module.exports = { sendQueryPoll };
