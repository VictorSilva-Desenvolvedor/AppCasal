// Pedaços dos textos fixos dos avisos (avisos-essenciais). O título é montado
// pelo código a partir dos fatos do banco; a segunda linha por IA é de
// `texto-por-ia`, e estes textos são a reserva dela.
const { dayOfWeekFromKey, daysBetweenKeys } = require('../../utils/dayKey');

const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

// "1 tarefa", "3 tarefas".
function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

// "A", "A e B", "A, B e C"; mais que isso: "A, B e mais 2".
function joinList(items, max = 3) {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length <= max) return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
  return `${items.slice(0, max - 1).join(', ')} e mais ${items.length - (max - 1)}`;
}

// "15:00" -> "15h"; "09:30" -> "9h30".
function hourLabel(time) {
  const [h, m] = time.split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}

// "2026-12-18" -> "Sexta-feira, 18/12".
function weekdayDate(dayKey) {
  return `${WEEKDAYS[dayOfWeekFromKey(dayKey)]}, ${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
}

// Minutos até algo: "1 minuto", "40 minutos"; de 55 em diante, "1 hora".
function inLabel(minutes) {
  if (minutes >= 55 && minutes <= 65) return '1 hora';
  if (minutes > 65) return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
  return plural(Math.max(1, minutes), 'minuto', 'minutos');
}

// 1840 -> "R$ 1.840,00".
function money(value) {
  const [int, cents] = Math.abs(Number(value) || 0).toFixed(2).split('.');
  return `${value < 0 ? '-' : ''}R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`;
}

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const WEEKDAY_SHORT = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// "2026-12-24" -> "quinta".
function weekdayName(dayKey) {
  return WEEKDAY_SHORT[dayOfWeekFromKey(dayKey)];
}

// Rodízio do texto fixo de reserva (texto-por-ia): uma das variações por dia,
// contando os dias desde uma data fixa. Dias seguidos nunca caem na mesma.
function rotate(dayKey, options) {
  if (options.length <= 1) return options[0];
  const n = daysBetweenKeys('2026-01-01', dayKey);
  return options[((n % options.length) + options.length) % options.length];
}

module.exports = { plural, joinList, hourLabel, weekdayDate, inLabel, money, MONTHS, weekdayName, rotate };
