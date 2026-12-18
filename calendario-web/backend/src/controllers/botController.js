// Rotas do robô (chat do app). Todas atrás do porteiro de login: o espaço do
// casal vem do banco (middleware/auth.js), nunca do corpo do pedido.
const { receive } = require('../services/bot/receive');
const { undo } = require('../services/bot/undo');
const { listConversation, reviewAction } = require('../services/bot/conversation');
const { readUsage } = require('../services/bot/usage');
const { todayKeyInTimezone } = require('../utils/dayKey');

// POST /api/bot/message { text, clientId, replyTo? }
async function postMessage(req, res) {
  const { text, clientId, replyTo } = req.body || {};
  const result = await receive({
    source: 'app',
    team: req.userTeam,
    authorId: req.userId,
    text,
    clientId,
    replyTo: replyTo || null,
  });
  res.json(result);
}

// GET /api/bot/conversation?before=<id da mensagem>&limit=30
async function getConversation(req, res) {
  const { before, limit } = req.query;
  res.json(await listConversation({ team: req.userTeam, before: before || null, limit }));
}

// POST /api/bot/undo/:messageId { confirm? }
async function postUndo(req, res) {
  const out = await undo({
    team: req.userTeam,
    userId: req.userId,
    messageId: req.params.messageId,
    confirm: Boolean(req.body && req.body.confirm),
  });
  if (out.status === 'notFound') return res.status(404).json({ message: 'Mensagem não encontrada' });
  return res.json(out);
}

// POST /api/bot/review/:actionId — a pessoa confirma um item "confira".
async function postReview(req, res) {
  const action = await reviewAction({ team: req.userTeam, actionId: req.params.actionId, userId: req.userId });
  if (!action) return res.status(404).json({ message: 'Ação não encontrada' });
  return res.json(action);
}

// GET /api/bot/usage?month=AAAA-MM (padrão: o mês de hoje em São Paulo)
async function getUsage(req, res) {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : todayKeyInTimezone().slice(0, 7);
  res.json(await readUsage({ team: req.userTeam, month }));
}

module.exports = { postMessage, getConversation, postUndo, postReview, getUsage };
