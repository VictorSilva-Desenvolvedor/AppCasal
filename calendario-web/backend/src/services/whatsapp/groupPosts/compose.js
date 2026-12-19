// A montagem das mensagens automáticas ao grupo (resumo-no-grupo). Funções
// puras: o fato vem do banco, o texto é fixo, montado aqui. Só recebem o que é
// do casal (compromissos sem dono único e contas); hábitos e tarefas de cada
// um nunca entram no texto: as tarefas vão à parte, na enquete.
const { hourLabel, money, weekdayDate } = require('../../notify/wording');

// Limite da Evolution 2.3.8 (de 2 a 10 opções, sem repetir); o WhatsApp
// aceita 12. Ver docs/tasks/resumo-no-grupo/pesquisa.md.
const POLL_MAX_OPTIONS = 10;
const POLL_MIN_OPTIONS = 2;
const OPTION_MAX_LENGTH = 60;
// A segunda opção da enquete de uma tarefa só (a Evolution recusa uma opção).
const NONE_OPTION = 'Ainda nenhuma';

const ddmm = (dayKey) => `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;

function billLine(bill, dayKey, hideValues) {
  const when = bill.dueKey === dayKey ? 'vence hoje' : `venceu ${ddmm(bill.dueKey)}`;
  const value = hideValues ? '' : ` (${money(bill.amount)})`;
  return `• ${bill.name} ${when}${value}`;
}

// Compromissos sem repetir: com hora primeiro, em ordem; depois os do dia todo.
function sortEvents(events) {
  const seen = new Set();
  const unique = events.filter((e) => {
    const id = String(e.id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return unique.sort((a, b) => {
    if (!a.time !== !b.time) return a.time ? -1 : 1;
    return (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title);
  });
}

// O resumo da manhã do casal. Sem compromisso e sem conta: null.
function morningText({ dayKey, events = [], bills = [], hideValues = false }) {
  const list = sortEvents(events);
  if (list.length === 0 && bills.length === 0) return null;
  const lines = [`Hoje, ${weekdayDate(dayKey)}:`];
  for (const e of list) lines.push(`• ${e.time ? `${hourLabel(e.time)} ` : ''}${e.title}`);
  if (bills.length) {
    lines.push('Contas:');
    for (const b of bills) lines.push(billLine(b, dayKey, hideValues));
    lines.push('Para dar baixa, respondam aqui.');
  }
  return lines.join('\n');
}

// A cobrança do fim da tarde: contas do casal que vencem hoje e seguem abertas.
function chargeText({ bills = [], hideValues = false }) {
  if (bills.length === 0) return null;
  const names = bills.map((b) => `${b.name}${hideValues ? '' : ` (${money(b.amount)})`}`);
  return `Ainda em aberto hoje: ${names.join(', ')}. Se já pagaram, respondam aqui.`;
}

function optionName(title) {
  const clean = String(title || '').replace(/\s+/g, ' ').trim() || 'Tarefa';
  return clean.length > OPTION_MAX_LENGTH ? `${clean.slice(0, OPTION_MAX_LENGTH - 3)}...` : clean;
}

// A enquete de tarefas de uma pessoa: cada opção é o título de uma tarefa
// aberta (títulos iguais ganham número). Sem tarefa: null.
function pollFor({ personName, tasks }) {
  if (!tasks.length) return null;
  const shown = tasks.slice(0, POLL_MAX_OPTIONS);
  const used = new Set();
  const options = shown.map((t) => {
    const base = optionName(t.title);
    let name = base;
    for (let n = 2; used.has(name); n += 1) name = `${base} (${n})`;
    used.add(name);
    return { name, task: String(t._id) };
  });
  if (options.length < POLL_MIN_OPTIONS) {
    let none = NONE_OPTION;
    for (let n = 2; used.has(none); n += 1) none = `${NONE_OPTION} (${n})`;
    options.push({ name: none, task: null });
  }
  const more = tasks.length - shown.length;
  return { name: `Tarefas de hoje: ${personName}${more > 0 ? ` (+${more} no app)` : ''}`, options };
}

module.exports = { morningText, chargeText, pollFor, POLL_MAX_OPTIONS, NONE_OPTION };
