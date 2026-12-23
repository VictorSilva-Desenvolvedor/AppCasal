// O voto na enquete de tarefas (resumo-no-grupo) e na enquete que responde
// uma consulta (consultas-do-robo, 23/12/2026; tarefas e hábitos). A Evolution 2.3.8 abre o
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

// O alvo de uma opção: { kind, id } (tarefa ou hábito) ou null ("Ainda nenhuma").
function targetOf(option) {
  if (option.task) return { kind: 'task', id: String(option.task) };
  if (option.habit) return { kind: 'habit', id: String(option.habit) };
  return null;
}

const markId = (m) => String(m.task || m.habit);

// Hábito (enquete de consulta): marca pelo mesmo caminho da lista do app
// (checklist.markItem: check-in de hoje, sem alternar). Já feito: não marca.
async function setHabit(actor, habitId, done, now) {
  const { markItem } = require('../../checklist');
  try {
    const out = await markItem(actor, { kind: 'habit', id: habitId, done, now });
    return { ok: true, changed: out.changed };
  } catch (err) {
    console.error(`[whatsapp] voto não mudou o hábito (${err.status || err.code || 'erro'})`);
    return { ok: false, changed: false };
  }
}

async function handleVote({ team, msg, authorId, at = new Date() }) {
  if (!msg.pollId) return log('sem enquete');
  if (!Array.isArray(msg.selected)) return log('não aberto');
  const post = await GroupPost.findOne({ team, subject: { $in: ['tarefas', 'consulta'] }, messageId: msg.pollId, state: 'sent' });
  if (!post) return null;
  const dayKey = dayKeyFromDate(at);
  if (post.day !== dayKey) return log('enquete de outro dia');

  const byName = new Map((post.options || []).map((o) => [o.name, targetOf(o)]));
  // O hábito é de quem perguntou: o voto do par nele não vale (marcaria a
  // parte do par).
  const counts = (name) => {
    const target = byName.get(name);
    return target && (target.kind === 'task' || String(post.person) === authorId);
  };
  const chosen = [...new Set(msg.selected.filter((name) => byName.has(name)))];
  const votes = (post.votes || []).map((v) => ({ user: String(v.user), options: v.options, at: v.at }));
  const mine = votes.find((v) => v.user === authorId);
  const before = mine ? mine.options : [];
  const others = new Set(votes.filter((v) => v.user !== authorId).flatMap((v) => v.options));
  const marked = (post.marked || []).map((m) => ({ task: m.task ? String(m.task) : null, habit: m.habit ? String(m.habit) : null, by: String(m.by) }));

  const { makeActor } = require('../../actions/actor');
  const actor = makeActor({ userId: authorId, team, source: 'app' });

  for (const name of chosen) {
    if (!counts(name)) continue;
    const target = byName.get(name);
    if (marked.some((m) => markId(m) === target.id)) continue;
    if (target.kind === 'task') {
      if (!(await isOpen(target.id, dayKey))) continue; // já feita (pelo app ou por outro caminho)
      if ((await setTask(actor, target.id, true)).changed) marked.push({ task: target.id, habit: null, by: authorId });
    } else if ((await setHabit(actor, target.id, true, at)).changed) {
      marked.push({ task: null, habit: target.id, by: authorId });
    }
  }
  for (const name of before) {
    if (chosen.includes(name) || others.has(name) || !counts(name)) continue;
    const target = byName.get(name);
    const index = marked.findIndex((m) => markId(m) === target.id);
    if (index < 0) continue; // não foi a enquete que marcou
    // Já reaberta por outro caminho: a marca da enquete sai do mesmo jeito.
    const out = target.kind === 'task' ? await setTask(actor, target.id, false) : await setHabit(actor, target.id, false, at);
    if (out.ok) marked.splice(index, 1);
  }

  const nextVotes = votes.filter((v) => v.user !== authorId);
  nextVotes.push({ user: authorId, options: chosen, at });
  await GroupPost.updateOne({ _id: post._id }, { votes: nextVotes, marked });
  return { chosen, marked };
}

module.exports = { handleVote };
