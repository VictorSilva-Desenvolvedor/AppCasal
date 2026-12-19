// O voto na enquete de tarefas (resumo-no-grupo). A Evolution 2.3.8 abre o
// voto com a enquete guardada no banco dela (até 24 h) e manda a escolha
// INTEIRA da pessoa a cada aviso, com os nomes das opções. Aqui:
// - o que entrou na escolha e ainda está aberto é marcado como feito, pela
//   mesma ação do app e do robô (completeTask), em nome de quem votou;
// - o que saiu (inclusive com a lista vazia) é desmarcado, mas só se foi esta
//   enquete que marcou e ninguém mais deixou a opção escolhida. Tarefa
//   concluída pelo app nunca é desmarcada por voto.
// Sem `getPollVote` na 2.3.8, não há placar para conferir a lista vazia; ver
// docs/tasks/resumo-no-grupo/pesquisa.md. Enquete de outro dia não marca
// nada. Nada é escrito no grupo por causa de um voto.
const GroupPost = require('../../../models/GroupPost');
const { dayKeyFromDate } = require('../../../utils/dayKey');

function log(reason) {
  console.warn(`[whatsapp] voto ignorado (${reason})`);
}

async function setTask(actor, taskId, completed) {
  const { completeTask } = require('../../actions/completeTask');
  try {
    const out = await completeTask(actor, { taskId: String(taskId), completed });
    return { ok: true, changed: out.changed };
  } catch (err) {
    console.error(`[whatsapp] voto não mudou a tarefa (${err.status || err.code || 'erro'})`);
    return { ok: false, changed: false };
  }
}

async function isOpen(taskId, dayKey) {
  const TaskItem = require('../../../models/TaskItem');
  const { withRoutineState } = require('../../routineState');
  const item = await TaskItem.findById(taskId);
  if (!item) return false;
  const [state] = await withRoutineState([item], dayKey);
  return !state.completed;
}

async function handleVote({ team, msg, authorId, at = new Date() }) {
  if (!msg.pollId) return log('sem enquete');
  if (!Array.isArray(msg.selected)) return log('não aberto');
  const post = await GroupPost.findOne({ team, subject: 'tarefas', messageId: msg.pollId, state: 'sent' });
  if (!post) return null;
  const dayKey = dayKeyFromDate(at);
  if (post.day !== dayKey) return log('enquete de outro dia');

  const byName = new Map((post.options || []).map((o) => [o.name, o.task ? String(o.task) : null]));
  const chosen = [...new Set(msg.selected.filter((name) => byName.has(name)))];
  const votes = (post.votes || []).map((v) => ({ user: String(v.user), options: v.options, at: v.at }));
  const mine = votes.find((v) => v.user === authorId);
  const before = mine ? mine.options : [];
  const others = new Set(votes.filter((v) => v.user !== authorId).flatMap((v) => v.options));
  const marked = (post.marked || []).map((m) => ({ task: String(m.task), by: String(m.by) }));

  const { makeActor } = require('../../actions/actor');
  const actor = makeActor({ userId: authorId, team, source: 'app' });

  for (const name of chosen) {
    const task = byName.get(name);
    if (!task || marked.some((m) => m.task === task)) continue;
    if (!(await isOpen(task, dayKey))) continue; // já feita (pelo app ou por outro caminho)
    if ((await setTask(actor, task, true)).changed) marked.push({ task, by: authorId });
  }
  for (const name of before) {
    if (chosen.includes(name) || others.has(name)) continue;
    const task = byName.get(name);
    const index = marked.findIndex((m) => m.task === task);
    if (!task || index < 0) continue; // não foi a enquete que marcou
    // Já reaberta por outro caminho: a marca da enquete sai do mesmo jeito.
    if ((await setTask(actor, task, false)).ok) marked.splice(index, 1);
  }

  const nextVotes = votes.filter((v) => v.user !== authorId);
  nextVotes.push({ user: authorId, options: chosen, at });
  await GroupPost.updateOne({ _id: post._id }, { votes: nextVotes, marked });
  return { chosen, marked };
}

module.exports = { handleVote };
