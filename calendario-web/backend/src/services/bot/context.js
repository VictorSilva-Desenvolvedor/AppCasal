// A forma do contexto que acompanha cada mensagem no `interpret`. O cenário
// fixo das frases de teste (evals/scenario.js) usa esta forma; a tarefa
// cerebro-do-robo monta a mesma a partir do banco, trocando os IDs do banco
// por IDs curtos (H1, T1, C1, P1, Q1…) e guardando a tradução.
//
// {
//   now: 'AAAA-MM-DDTHH:MM',            // relógio de São Paulo
//   sender: 'victor',                    // id de quem mandou
//   couple: [{ id, name, aliases? }],    // aliases: outros nomes ("Paulo")
//   habits: [{ id, name, owner, mode, pausedUntil? }], // owner null = do casal; mode 'check' | 'quantity'
//   tasks: [{ id, title, kind, period, owner, pausedUntil? }], // pausedUntil: pausado hoje, até esse dia
//   events: [{ id, title, date, time }], // compromissos próximos
//   vehicles: [{ id, name, odometer, payments: [{ id, label, dueDate, amount }] }], // km e parcelas pendentes
//   watchlist: [{ id, title, mediaType }], // o que falta ver (W1…)
//   bills: [{ id, label, dueDate }],      // contas em aberto (B1…), sem valor
//   expenses: [{ id, label, date, paidBy, category }], // últimos gastos (G1 = o mais novo), sem valor
//   financeCategories: ['Mercado', …],    // nomes das categorias de despesa
//   pending: null | { id, from, question, draft }, // pergunta em aberto
// }
const { dayKeyFromDate, timeKeyFromDate } = require('../../utils/dayKey');

// "Agora" na forma do contexto, a partir de um instante.
function nowFromDate(date = new Date()) {
  return `${dayKeyFromDate(date)}T${timeKeyFromDate(date)}`;
}

function personName(context, id) {
  return context.couple.find((p) => p.id === id)?.name || id;
}

module.exports = { nowFromDate, personName };
