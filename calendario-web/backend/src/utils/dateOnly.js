// Dia de uma data "sem hora" (vencimento de conta, de parcela, de manutenção).
// Espelho de frontend/src/lib/dateOnly.js: essas datas são gravadas à
// meia-noite do horário universal, que em São Paulo vira 21h do dia anterior.
// O dia certo está nos dígitos da data, não no relógio.
//
// Exceção: a próxima manutenção recorrente é gravada com hora cheia
// (vehicleMaintenanceController, "conclusão + N dias"). Essa é um instante de
// verdade e é lida no horário de São Paulo.
const { dayKeyFromDate } = require('./dayKey');

function isUtcMidnight(date) {
  return date.getUTCHours() === 0 && date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0 && date.getUTCMilliseconds() === 0;
}

function dateOnlyKey(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (!isUtcMidnight(date)) return dayKeyFromDate(date);
  return date.toISOString().slice(0, 10);
}

module.exports = { dateOnlyKey };
