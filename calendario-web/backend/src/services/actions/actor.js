// Quem age numa ação: a pessoa, o espaço do casal, a origem ('app' ou 'bot') e,
// quando vem do robô, a mensagem que originou a ação.
const SOURCES = ['app', 'bot'];

function makeActor({ userId, team, source = 'app', botMessage = null }) {
  if (!SOURCES.includes(source)) throw new Error(`Origem de ação inválida: ${source}`);
  return { userId: String(userId), team, source, botMessage };
}

// O que as rotas do app usam: o porteiro (middleware/auth.js) já pôs a pessoa
// e o espaço no pedido.
function appActor(req) {
  return makeActor({ userId: req.userId, team: req.userTeam, source: 'app' });
}

function isBot(actor) {
  return actor.source === 'bot';
}

module.exports = { makeActor, appActor, isBot, SOURCES };
