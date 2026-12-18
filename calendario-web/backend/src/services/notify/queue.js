// Fila de avisos: a única porta de saída (fila-de-avisos).
//
// - schedule: agendar um aviso (chave única: agendar duas vezes dá um só)
// - cancelForItem: cancelar os avisos pendentes de um item
// - itemChanged: um item mudou (chamada pelas ações, services/actions/announce.js)
// - planDay: montar os avisos do dia de uma pessoa
// - runTick: a rodada do relógio de minuto
//
// A fila não conhece os itens: pergunta ao tipo, no catalog.js.
const NotificationJob = require('../../models/NotificationJob');
const catalog = require('./catalog');

function requireType(code) {
  const def = catalog.getType(code);
  if (!def) throw new Error(`Tipo de aviso desconhecido: ${code}`);
  return def;
}

function defaultKey({ type, user, itemId, sendAt }) {
  return [type, String(user), itemId ? String(itemId) : '-', new Date(sendAt).toISOString()].join(':');
}

// Agenda um aviso. Com a mesma chave:
// - pendente: atualiza (hora, validade, base...)
// - cancelado: volta a pendente com os dados novos (é assim que o replanejamento
//   recria um aviso cancelado por "item mudou")
// - enviado, vencido ou respondido: fica como está (não reenvia)
async function schedule(params) {
  const def = requireType(params.type);
  const sendAt = new Date(params.sendAt);
  const key = params.key || defaultKey({ ...params, sendAt });
  const data = {
    team: params.team,
    user: params.user,
    type: def.code,
    itemType: params.itemType || null,
    itemId: params.itemId || null,
    basis: params.basis === undefined ? null : params.basis,
    day: params.day || null,
    sendAt,
    expiresAt: params.expiresAt ? new Date(params.expiresAt) : new Date(sendAt.getTime() + def.validityMs),
    tag: params.tag || (params.itemId ? `${def.code}:${params.itemId}` : def.code),
    soundGroup: def.soundGroup,
    priority: def.priority,
    link: params.link || '',
    notification: params.notification || null,
  };

  const updated = await NotificationJob.findOneAndUpdate(
    { key, status: { $in: ['pending', 'canceled'] } },
    { $set: { ...data, status: 'pending', reason: '' } },
    { returnDocument: 'after' }
  );
  if (updated) return updated;

  try {
    return await NotificationJob.create({ ...data, key });
  } catch (err) {
    if (err.code === 11000) return NotificationJob.findOne({ key });
    throw err;
  }
}

// Cancela os avisos pendentes de um item. Devolve quantos.
async function cancelForItem({ itemType, itemId, reason = 'canceled', user } = {}) {
  const filter = { itemType, itemId, status: 'pending' };
  if (user) filter.user = user;
  const res = await NotificationJob.updateMany(filter, { $set: { status: 'canceled', reason } });
  return res.modifiedCount;
}

// Recebe: { team, itemType ('Event' | 'TaskItem' | 'HabitCheckin'), itemId,
// change ('created' | 'updated' | 'deleted'), source ('app' | 'bot') }.
// Contrato em tests/integration/services/actions/itemChanged.test.js.
// eslint-disable-next-line no-unused-vars
async function itemChanged({ team, itemType, itemId, change, source }) {}

module.exports = { schedule, cancelForItem, itemChanged };
