const jwt = require('jsonwebtoken');

// Único lugar que emite o passe da sessão. Login, cadastro, entrar no espaço
// do parceiro e a renovação passam por aqui.
function issueToken(user) {
  return jwt.sign({ id: user._id, team: user.team }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

module.exports = { issueToken };
