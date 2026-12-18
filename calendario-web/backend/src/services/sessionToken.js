const jwt = require('jsonwebtoken');

// Único lugar que emite o passe da sessão. Login, cadastro, entrar no espaço
// do parceiro e a renovação passam por aqui.

// 90 dias sem abrir o app (decisão do usuário em 17/12/2026). A variável de
// ambiente serve para testar a renovação com uma validade curta.
const DEFAULT_EXPIRES_IN = '90d';

// Código fixo que só o porteiro manda ao recusar uma sessão. O app usa esse
// código, e não o texto, para diferenciar "sessão acabou" de "senha errada".
const SESSION_INVALID = 'SESSION_INVALID';

function issueToken(user) {
  const expiresIn = process.env.JWT_EXPIRES_IN || DEFAULT_EXPIRES_IN;
  return jwt.sign({ id: user._id, team: user.team }, process.env.JWT_SECRET, { expiresIn });
}

module.exports = { issueToken, SESSION_INVALID };
