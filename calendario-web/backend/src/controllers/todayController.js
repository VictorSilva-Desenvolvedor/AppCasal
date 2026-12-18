// GET /api/today: a faixa "hoje" da tela inicial. O espaço do casal vem do
// porteiro de login, nunca do pedido.
const { getToday } = require('../services/today');

async function show(req, res) {
  res.json(await getToday({ team: req.userTeam, userId: req.userId }));
}

module.exports = { show };
