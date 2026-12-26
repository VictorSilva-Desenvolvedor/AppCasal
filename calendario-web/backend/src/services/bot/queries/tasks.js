// Consulta de tarefas (consultas-do-robo): as abertas agora na lista de uma
// pessoa (quem perguntou, ou quem a pergunta citou). Diária já feita hoje
// está concluída e não aparece. Tarefa de rotina fica de fora: o "feita"
// dela vem do hábito da rotina (habito-tarefa), não do item.
// No grupo, só a lista de quem perguntou.
const TaskItem = require('../../../models/TaskItem');
const User = require('../../../models/User');
const { notPausedOn } = require('../../../utils/pause');
const { todayKeyInTimezone } = require('../../../utils/dayKey');

const KIND_ORDER = { unica: 0, diaria: 1, semanal: 2, mensal: 3 };

// A pausada hoje (acoes-completas) fica de fora.
async function queryTasks({ team, askerId, personId, audience, today = todayKeyInTimezone() }) {
  const self = String(personId) === String(askerId);
  const owner = self ? null : await User.findOne({ _id: personId, team }).select('name');
  const ownerName = owner ? owner.name : null;
  if (!self && audience && audience.where === 'group') return { items: [], ownerName, blocked: true };
  const tasks = await TaskItem.find({ team, belongsTo: personId, completed: false, routine: null, ...notPausedOn(today) }).sort({ period: 1, order: 1, createdAt: 1 });
  const items = tasks
    .map((t) => ({ id: String(t._id), title: t.title, kind: t.kind, period: t.period || 'dia-todo' }))
    .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
  return { items, ownerName, blocked: false };
}

module.exports = { queryTasks };
