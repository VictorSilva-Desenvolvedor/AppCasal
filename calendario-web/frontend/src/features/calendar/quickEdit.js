// Regras puras da edição simples por toque (calendario-enxuto): os três campos
// da frente, o que mudou, quando perguntar o alcance, a repetição em palavras e
// o compromisso que o endereço de um aviso manda abrir.
import { dateOnlyKey, formatDateOnly, parseDateOnly } from '../../lib/dateOnly.js';
import { normalizeRule } from '../../lib/recurrence.js';

const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// Título, dia e hora como aparecem na edição simples. `dayKey` é a vez tocada
// (num compromisso que se repete); sem ela, a data gravada.
export function quickFormFrom(event, dayKey) {
  return {
    title: event.title || '',
    date: dayKey || dateOnlyKey(event.date),
    time: event.time || '',
  };
}

// Só os campos que mudaram entre o que estava e o que está no formulário.
export function changedFields(original, form) {
  const changes = {};
  const title = (form.title || '').trim();
  if (title && title !== (original.title || '').trim()) changes.title = title;
  if (form.date && form.date !== original.date) changes.date = form.date;
  if ((form.time || '') !== (original.time || '')) changes.time = form.time || '';
  return changes;
}

export function repeats(event) {
  return normalizeRule(event).frequency !== 'none';
}

// "Só este dia" ou "este e os próximos"? Só num compromisso que se repete, e
// só para mudar o dia, a hora, ou para apagar. Título vale para a série toda.
export function needsScope(event, { remove = false, changes = {} } = {}) {
  if (!repeats(event)) return false;
  if (remove) return true;
  return 'date' in changes || 'time' in changes;
}

function listInWords(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

function weekdaysInWords(days) {
  return listInWords(days.map((d) => WEEKDAY_NAMES[d]));
}

function everyWeekday(days) {
  const first = days[0];
  const article = first === 0 || first === 6 ? 'todo' : 'toda';
  return `${article} ${weekdaysInWords(days)}`;
}

function onWeekday(days) {
  const first = days[0];
  return `${first === 0 || first === 6 ? 'no' : 'na'} ${weekdaysInWords(days)}`;
}

// A repetição escrita em palavras: "toda quarta", "todo mês no dia 10".
export function recurrenceInWords(event) {
  const rule = normalizeRule(event);
  if (rule.frequency === 'none') return '';
  const start = parseDateOnly(event.date);
  const n = rule.interval;
  let text;

  if (rule.frequency === 'daily') text = n > 1 ? `a cada ${n} dias` : 'todo dia';
  else if (rule.frequency === 'weekly') {
    const days = (rule.daysOfWeek.length ? [...new Set(rule.daysOfWeek)] : [start.getDay()]).sort((a, b) => a - b);
    text = n > 1 ? `a cada ${n} semanas, ${onWeekday(days)}` : everyWeekday(days);
  } else if (rule.frequency === 'monthly') {
    text = `${n > 1 ? `a cada ${n} meses` : 'todo mês'} no dia ${start.getDate()}`;
  } else text = n > 1 ? `a cada ${n} anos` : 'todo ano';

  if (rule.endDate) text += `, até ${formatDateOnly(event.recurrenceRule.endDate)}`;
  else if (rule.endCount) text += `, ${rule.endCount} vezes`;
  return text;
}

// O compromisso e a vez que o endereço de um aviso (`?item=&dia=`) manda abrir.
export function itemToOpen(events, link) {
  if (!link || (link.kind && link.kind !== 'event')) return null;
  const event = (events || []).find((e) => e._id === link.id);
  if (!event) return null;
  return { event, dayKey: link.day || dateOnlyKey(event.date) };
}
