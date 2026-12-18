const mongoose = require('mongoose');
const User = require('../../models/User');
const { actionError } = require('./errors');

// Confere o "é só de fulano": vazio vira null (dos dois); senão tem de ser uma
// pessoa do mesmo espaço do casal.
async function resolveOnlyFor(onlyFor, team) {
  if (onlyFor === undefined || onlyFor === null || onlyFor === '') return null;
  if (!mongoose.isValidObjectId(onlyFor)) {
    throw actionError(400, 'Usuário inválido para essa equipe');
  }
  const person = await User.findById(onlyFor, 'team');
  if (!person || String(person.team) !== team) {
    throw actionError(400, 'Usuário inválido para essa equipe');
  }
  return person._id;
}

module.exports = { resolveOnlyFor };
