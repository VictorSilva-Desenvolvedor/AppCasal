// A linha curta do robô no grupo (robo-no-grupo), montada a partir do que foi
// feito: nome, dia e hora. No máximo duas ações; o resto vira "e mais N".
// Função pura. A frase completa do motor continua indo para a conversa do app.
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function dayLabel(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

function timeLabel(time) {
  if (typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time)) return '';
  const [h, min] = time.split(':').map(Number);
  return min ? `${h}h${String(min).padStart(2, '0')}` : `${h}h`;
}

// item: { title, date, time }
function itemLine(item) {
  const title = String(item?.title || '').trim() || 'Feito';
  const day = dayLabel(item?.date);
  const time = timeLabel(item?.time);
  if (!day) return time ? `${title} às ${time}` : title;
  return time ? `${title}, ${day} às ${time}` : `${title}, ${day}`;
}

function shortLine(items) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return null;
  const shown = list.slice(0, 2).map(itemLine);
  const rest = list.length - shown.length;
  const head = shown.join(' e ');
  return rest > 0 ? `${shown.join('; ')} e mais ${rest}` : head;
}

module.exports = { shortLine, itemLine, dayLabel, timeLabel };
