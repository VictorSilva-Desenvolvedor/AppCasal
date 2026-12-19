// Estado dos aparelhos de uma pessoa (medir-avisos): as notificações estão
// liberadas? Algum grupo de som foi calado no Android? Quem lê é a medição
// (grupo calado sai da conta), o motor (app bloqueado: o motor para) e a
// página Avisos.
const DeviceToken = require('../../models/DeviceToken');
const { SOUND_GROUPS } = require('./soundGroups');

const PERMISSIONS = ['granted', 'denied', 'prompt'];

function stateError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// O app relata o estado de um aparelho da pessoa.
async function reportDeviceState({ userId, token, permission, mutedGroups = [], now = new Date() }) {
  if (!token || typeof token !== 'string') throw stateError(400, 'BAD_STATE', 'token é obrigatório');
  if (!PERMISSIONS.includes(permission)) throw stateError(400, 'BAD_STATE', 'permissão desconhecida');
  if (!Array.isArray(mutedGroups) || mutedGroups.some((g) => !Object.prototype.hasOwnProperty.call(SOUND_GROUPS, g))) {
    throw stateError(400, 'BAD_STATE', 'grupo de som desconhecido');
  }
  const res = await DeviceToken.updateOne(
    { token, user: userId },
    { $set: { notifyPermission: permission, mutedGroups: [...new Set(mutedGroups)].sort(), stateAt: now } }
  );
  if (res.matchedCount === 0) throw stateError(404, 'UNKNOWN_DEVICE', 'Aparelho não registrado.');
  return { ok: true };
}

// A leitura por pessoa. `blocked`: todo aparelho que relatou está com as
// notificações bloqueadas (e há pelo menos um). `mutedGroups`: grupos calados
// em algum aparelho liberado.
async function deviceStateFor(userId) {
  const devices = await DeviceToken.find({ user: userId, stateAt: { $ne: null } }).lean();
  if (!devices.length) return { blocked: false, mutedGroups: [], reportedAt: null };
  const open = devices.filter((d) => d.notifyPermission !== 'denied');
  const muted = new Set(open.flatMap((d) => d.mutedGroups || []));
  const reportedAt = new Date(Math.max(...devices.map((d) => new Date(d.stateAt).getTime())));
  return { blocked: open.length === 0, mutedGroups: [...muted].sort(), reportedAt };
}

module.exports = { PERMISSIONS, reportDeviceState, deviceStateFor };
