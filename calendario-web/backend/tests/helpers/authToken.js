const { issueToken } = require('../../src/services/sessionToken');

// Os testes usam o mesmo emissor do app, para valer a mesma validade.
function tokenFor(user) {
  return issueToken(user);
}

module.exports = { tokenFor };
