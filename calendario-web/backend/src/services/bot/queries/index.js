// `answerQuery` (consultas-do-robo): recebe a consulta já conferida, busca no
// banco e devolve a frase pronta. Sem IA, sem gravar nada.
//
// Para acrescentar um assunto: a palavra em QUERY_SUBJECTS (actionTypes.js),
// um arquivo nesta pasta com a forma
//   ({ team, askerId, personId, from, to, audience, today, now }) → { items, ... }
// e a frase em replies.answer.
const replies = require('../replies');
const { rangeToDays } = require('./period');
const { queryEvents } = require('./events');
const { queryTasks } = require('./tasks');
const { queryBills } = require('./bills');
const { querySpending } = require('./spending');
const { queryHabits } = require('./habits');
const { queryWatchlist } = require('./watchlist');

// Os assuntos prontos, na ordem em que a ajuda os cita.
const SUBJECTS = {
  events: { label: 'compromissos', run: queryEvents },
  tasks: { label: 'tarefas', run: queryTasks },
  bills: { label: 'contas e parcelas', run: queryBills },
  spending: { label: 'gastos do mês', run: querySpending },
  habits: { label: 'hábitos', run: queryHabits },
  watchlist: { label: 'a lista de filmes e séries', run: queryWatchlist },
};

function readySubjects() {
  return Object.values(SUBJECTS).map((s) => s.label);
}

// A lista marcável da resposta (23/12/2026): tarefas abertas e hábitos do
// dia vêm com os ids, para o app montar caixinhas e o grupo, a enquete.
// `text`: a resposta inteira (o app troca pela lista); `title`: a primeira
// linha dela. Sem item (ou lista bloqueada): null.
function checklistFor(subject, data, { text, today }) {
  const { taskItem, habitItem } = require('../../checklist');
  const title = text.split('\n')[0];
  if (subject === 'tasks' && !data.blocked && data.items.length) {
    return {
      list: 'tasks',
      title,
      text,
      day: today,
      personId: String(data.personId),
      items: data.items.map((t) => taskItem({ _id: t.id, title: t.title, kind: t.kind, completed: false })),
    };
  }
  if (subject === 'habits' && data.items.length) {
    return {
      list: 'habits',
      title: title.replace(/: \d+ de \d+ feitos\.$/, ':'),
      text,
      day: data.day,
      personId: String(data.personId),
      items: data.items.map((h) => habitItem(h.habit, h.done, { day: data.day, today })),
    };
  }
  return null;
}

// `action`: a ação `query` conferida (validate.js). `audience`: { where:
// 'app' } ou { where: 'group', askerId }. Devolve { text, checklist }.
async function answerQuery({ action, team, askerId, today, audience, now = new Date() }) {
  const subject = SUBJECTS[action.subject];
  if (!subject) return { text: replies.answer.other(readySubjects()), checklist: null };
  const { from, to } = rangeToDays({ range: action.range, date: action.date, today, subject: action.subject });
  const personId = (action.ids && action.ids.personUserId) || String(askerId);
  const personSaid = Boolean(action.ids && action.ids.personUserId);
  const data = await subject.run({ team, askerId: String(askerId), personId, personSaid, from, to, audience, today, now });
  const text = replies.answer[action.subject]({ ...data, range: action.range, from, to, today, audience, personId, askerId: String(askerId) });
  return { text, checklist: checklistFor(action.subject, { personId, ...data }, { text, today }) };
}

module.exports = { answerQuery, readySubjects, SUBJECTS };
