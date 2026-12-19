// Marcas de medição de cada aviso (medir-avisos). Cada marca é gravada uma
// vez só: repetir (relato atrasado ou em dobro) não muda a hora da primeira.
const NotificationJob = require('../../models/NotificationJob');

// Código da marca -> campo no NotificationJob.
const FIELDS = {
  shown: 'shownAt',
  opened: 'openedAt',
  dismissed: 'dismissedAt',
  doneAfter: 'doneAfterAt',
  appOpened: 'appOpenedAt',
};
// As marcas que o aparelho relata pela rota.
const DEVICE_EVENTS = ['shown', 'opened', 'dismissed'];
const SOURCES = ['android', 'web'];

// Grava a marca se ainda estiver vazia. `filter` limita (ex.: { user }).
// Devolve true se gravou.
async function mark(jobId, code, at = new Date(), from = null, filter = {}) {
  const field = FIELDS[code];
  if (!field) throw new Error(`marca desconhecida: ${code}`);
  const set = { [field]: at };
  if (from && SOURCES.includes(from)) set.reportedFrom = from;
  const res = await NotificationJob.updateOne({ ...filter, _id: jobId, [field]: null }, { $set: set });
  return res.modifiedCount === 1;
}

module.exports = { FIELDS, DEVICE_EVENTS, SOURCES, mark };
