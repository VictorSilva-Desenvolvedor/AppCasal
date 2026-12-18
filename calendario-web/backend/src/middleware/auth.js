const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { SESSION_INVALID } = require('../services/sessionToken');

function reject(res, message) {
  return res.status(401).json({ message, code: SESSION_INVALID });
}

async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return reject(res, 'Token não informado');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return reject(res, 'Token inválido ou expirado');
  }

  // O token sozinho não basta: um usuário apagado continuaria com acesso até
  // o token expirar, criando registros com autor órfão. O time vem do
  // banco, não do payload, pra que mudar o time de alguém valha na hora.
  const user = await User.findById(payload.id, 'team');
  if (!user) {
    return reject(res, 'Usuário não encontrado');
  }

  req.userId = String(user._id);
  req.userTeam = user.team;
  next();
}

module.exports = auth;
