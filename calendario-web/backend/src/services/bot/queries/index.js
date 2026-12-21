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

// `action`: a ação `query` conferida (validate.js). `audience`: { where:
// 'app' } ou { where: 'group', askerId }.
async function answerQuery({ action, team, askerId, today, audience, now = new Date() }) {
  const subject = SUBJECTS[action.subject];
  if (!subject) return replies.answer.other(readySubjects());
  const { from, to } = rangeToDays({ range: action.range, date: action.date, today, subject: action.subject });
  const personId = (action.ids && action.ids.personUserId) || String(askerId);
  const data = await subject.run({ team, askerId: String(askerId), personId, from, to, audience, today, now });
  return replies.answer[action.subject]({ ...data, range: action.range, from, to, today, audience, personId, askerId: String(askerId) });
}

module.exports = { answerQuery, readySubjects, SUBJECTS };
