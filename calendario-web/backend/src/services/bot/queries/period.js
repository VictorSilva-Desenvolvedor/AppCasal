// O período de cada consulta (consultas-do-robo), calculado pelo código a
// partir do dia de São Paulo (`today`, um dayKey). A IA só diz a palavra
// (`range`); as datas saem daqui.
//
// "Esta semana" = de hoje até domingo. "Semana que vem" = segunda a domingo
// seguintes. "Este mês" = de hoje ao fim do mês; nos gastos, do dia 1.
// Devolve { from, to } (dayKeys); null quando o assunto não tem período.
const { addDaysToKey, dayOfWeekFromKey } = require('../../../utils/dayKey');

function monthEnd(dayKey) {
  const [y, m] = dayKey.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${dayKey.slice(0, 7)}-${String(last).padStart(2, '0')}`;
}

function monthStart(dayKey) {
  return `${dayKey.slice(0, 7)}-01`;
}

function sundayOf(dayKey) {
  const dow = dayOfWeekFromKey(dayKey);
  return addDaysToKey(dayKey, dow === 0 ? 0 : 7 - dow);
}

function fixed(range, today, date) {
  switch (range) {
    case 'today':
      return { from: today, to: today };
    case 'tomorrow': {
      const d = addDaysToKey(today, 1);
      return { from: d, to: d };
    }
    case 'day':
      return date ? { from: date, to: date } : null;
    case 'this_week':
      // No domingo a semana só teria hoje: vale até o domingo seguinte (27/12/2026).
      return { from: today, to: sundayOf(today) === today ? addDaysToKey(today, 7) : sundayOf(today) };
    case 'next_week': {
      const monday = addDaysToKey(sundayOf(today), 1);
      return { from: monday, to: addDaysToKey(monday, 6) };
    }
    case 'this_month':
      return { from: today, to: monthEnd(today) };
    case 'next_month': {
      const first = addDaysToKey(monthEnd(today), 1);
      return { from: first, to: monthEnd(first) };
    }
    default:
      return null;
  }
}

const NONE = { from: null, to: null };

function rangeToDays({ range, date, today, subject }) {
  if (subject === 'tasks' || subject === 'watchlist' || subject === 'other') return NONE;
  if (subject === 'spending') {
    const base = fixed(range, today, date) || { from: today, to: today };
    // Gastos são do mês inteiro em que cai o período.
    return { from: monthStart(base.from), to: monthEnd(base.from) };
  }
  if (subject === 'bills') {
    // Contas: as atrasadas sempre; até o fim do período (30 dias sem dizer).
    const span = fixed(range, today, date);
    return { from: null, to: span ? span.to : addDaysToKey(today, 30) };
  }
  if (subject === 'habits') return fixed(range, today, date) || { from: today, to: today };
  return fixed(range, today, date) || { from: today, to: addDaysToKey(today, 6) };
}

module.exports = { rangeToDays, monthStart, monthEnd };
