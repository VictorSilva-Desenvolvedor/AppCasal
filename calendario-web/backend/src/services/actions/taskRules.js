const KINDS = ['diaria', 'semanal', 'mensal', 'unica'];
const PERIODS = ['manha', 'tarde', 'noite', 'dia-todo'];

// Período só organiza as diárias; nos outros tipos o campo é sempre 'dia-todo'
// pra não abrir uma dimensão que a tela não mostra.
function normalizePeriod(period, kind) {
  if (kind !== 'diaria') return 'dia-todo';
  return PERIODS.includes(period) ? period : 'dia-todo';
}

const TASK_POPULATE = [
  { path: 'belongsTo', select: 'name' },
  { path: 'createdBy', select: 'name' },
];

module.exports = { KINDS, PERIODS, normalizePeriod, TASK_POPULATE };
