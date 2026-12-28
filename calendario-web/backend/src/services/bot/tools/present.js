// As ferramentas de leitura do robô autônomo (robo-autonomo), a parte pura:
// recebe as linhas já lidas (do banco, em fetch.js, ou do cenário das frases
// de teste) e devolve o texto que vai para a IA, com filtros, totais e as
// regras de privacidade do grupo. Nada aqui abre o banco nem grava.
//
// Filtros (todos opcionais, vindos da IA): person (id curto da pessoa),
// from/to (AAAA-MM-DD), text (palavras do nome), category, kind (tipo:
// "despesa"/"receita", "filme"/"serie", "pendente"/"visto", "diaria"…).
//
// `env`: { today, sender, people: { id: nome }, audience: 'app' | 'group',
// hideValues, register(kind, row) → id curto (G…, C…) ou null }.
const { addDaysToKey } = require('../../../utils/dayKey');

const MAX_LINES = 40;

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Todas as palavras do filtro (de 3 letras ou mais) aparecem no texto.
function matchesText(filter, ...fields) {
  if (!filter) return true;
  const hay = normalize(fields.filter(Boolean).join(' '));
  const words = normalize(filter)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  if (!words.length) return hay.includes(normalize(filter).trim());
  return words.every((w) => hay.includes(w));
}

function money(value) {
  const [int, cents] = Number(value).toFixed(2).split('.');
  return `R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`;
}

function monthStart(day) {
  return `${day.slice(0, 7)}-01`;
}

function monthEnd(day) {
  const [y, m] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${day.slice(0, 7)}-${String(last).padStart(2, '0')}`;
}

// O período de cada ferramenta quando a IA não diz.
function rangeOf(tool, filters, today) {
  const defaults = {
    finance: [monthStart(today), monthEnd(today)],
    events: [today, addDaysToKey(today, 30)],
    habits: [addDaysToKey(today, -29), today],
    emotions: [addDaysToKey(today, -13), today],
    bills: [null, addDaysToKey(today, 30)],
    vehicles: [null, null],
    messages: [null, null],
  };
  const [defFrom, defTo] = defaults[tool] || [null, null];
  let from = filters.from || defFrom;
  let to = filters.to || defTo;
  if (filters.from && !filters.to) {
    if (tool === 'finance') to = monthEnd(filters.from);
    else if (['habits', 'emotions', 'messages'].includes(tool)) to = today;
    else to = addDaysToKey(filters.from, 30);
  }
  if (filters.to && !filters.from && from && from > to) from = tool === 'finance' ? monthStart(filters.to) : addDaysToKey(filters.to, -30);
  if (from && to && from > to) [from, to] = [to, from];
  return { from, to };
}

function inRange(day, { from, to }) {
  if (!day) return true;
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

function nameOf(env, id) {
  if (!id) return 'do casal';
  return env.people[id] || id;
}

// No grupo, só o que é de quem perguntou ou dos dois (tarefas, hábitos e
// emoções do par ficam no app).
function visibleInGroup(env, owner) {
  return env.audience !== 'group' || !owner || owner === env.sender;
}

function header(tool, filters, range, count) {
  const parts = [];
  if (range.from || range.to) parts.push(`período ${range.from || 'início'} a ${range.to || 'fim'}`);
  for (const f of ['person', 'text', 'category', 'kind']) if (filters[f]) parts.push(`${f} ${filters[f]}`);
  return `Consulta ${tool}${parts.length ? ` (${parts.join(', ')})` : ''}: ${count} ${count === 1 ? 'item' : 'itens'}.`;
}

function cut(lines) {
  if (lines.length <= MAX_LINES) return lines;
  return [...lines.slice(0, MAX_LINES), `- … e mais ${lines.length - MAX_LINES} (refine o filtro)`];
}

const PERIOD_LABEL = { manha: 'manhã', tarde: 'tarde', noite: 'noite', 'dia-todo': 'dia todo', madrugada: 'madrugada' };

const TOOLS = {
  // rows: { id, title, kind, period, owner, completed, pausedUntil }
  tasks(rows, filters, env) {
    const list = rows.filter(
      (t) =>
        visibleInGroup(env, t.owner) &&
        (!filters.person || t.owner === filters.person || !t.owner) &&
        (!filters.kind || t.kind === filters.kind || t.period === filters.kind) &&
        matchesText(filters.text, t.title)
    );
    const hidden = env.audience === 'group' && rows.some((t) => t.owner && t.owner !== env.sender);
    const lines = list.map(
      (t) =>
        `- ${t.id ? `${t.id} ` : ''}"${t.title}" — ${t.kind}, ${PERIOD_LABEL[t.period] || t.period}, lista de ${nameOf(env, t.owner)}${t.completed ? ', feita hoje' : ', aberta'}${t.pausedUntil ? `, pausada até ${t.pausedUntil}` : ''}`
    );
    return [header('tasks', filters, {}, list.length), ...cut(lines), ...(hidden ? ['(No grupo, as tarefas do par não aparecem.)'] : [])];
  },

  // rows: { id, habit, owner, person, mode, expected, done, streak, lastDone }
  habits(rows, filters, env, range) {
    const list = rows.filter(
      (h) =>
        visibleInGroup(env, h.person) &&
        (!filters.person || h.person === filters.person) &&
        matchesText(filters.text, h.habit)
    );
    const lines = list
      .slice()
      .sort((a, b) => b.expected - b.done - (a.expected - a.done))
      .map(
        (h) =>
          `- ${h.id ? `${h.id} ` : ''}"${h.habit}" (${nameOf(env, h.owner)}) — ${nameOf(env, h.person)}: feito em ${h.done} de ${h.expected} dias esperados, faltou ${Math.max(h.expected - h.done, 0)}; sequência atual ${h.streak || 0}${h.lastDone ? `; última vez ${h.lastDone}` : ''}`
      );
    return [header('habits', filters, range, list.length), ...cut(lines), '(Ordem: do que mais faltou para o que menos faltou.)'];
  },

  // rows: { id, title, day, time, onlyFor }
  events(rows, filters, env, range) {
    const list = rows.filter(
      (e) =>
        inRange(e.day, range) &&
        visibleInGroup(env, e.onlyFor) &&
        (!filters.person || !e.onlyFor || e.onlyFor === filters.person) &&
        matchesText(filters.text, e.title)
    );
    const lines = list.map((e) => {
      const id = e.id || (env.register && env.register('events', e)) || null;
      return `- ${id ? `${id} ` : ''}${e.day}${e.time ? ` ${e.time}` : ' (dia todo)'} "${e.title}"${e.onlyFor ? ` — só de ${nameOf(env, e.onlyFor)}` : ''}`;
    });
    return [header('events', filters, range, list.length), ...cut(lines)];
  },

  // rows: { id, description, amount, paidAmount, day, type, person, category, nature }
  finance(rows, filters, env, range) {
    const kind = filters.kind && ['despesa', 'receita'].includes(normalize(filters.kind)) ? normalize(filters.kind) : null;
    const list = rows.filter(
      (f) =>
        inRange(f.day, range) &&
        (!kind || f.type === kind) &&
        (!filters.person || f.person === filters.person) &&
        (!filters.category || matchesText(filters.category, f.category)) &&
        matchesText(filters.text, f.description, f.category)
    );
    const hide = Boolean(env.hideValues);
    const value = (n) => (hide ? '(valor escondido no grupo)' : money(n));
    const lines = list
      .slice()
      .sort((a, b) => a.day.localeCompare(b.day))
      .map((f) => {
        const id = f.id || (env.register && env.register('finance', f)) || null;
        const paid = f.type === 'receita' ? (f.paidAmount >= f.amount ? 'recebido' : 'a receber') : f.paidAmount >= f.amount ? 'pago' : 'a pagar';
        return `- ${id ? `${id} ` : ''}${f.day} ${f.type === 'receita' ? 'ganho' : 'gasto'} "${f.description}" ${value(f.amount)} ${paid}${f.category ? `, ${f.category}` : ''}${f.person ? `, ${nameOf(env, f.person)}` : ''}`;
      });
    const out = [header('finance', filters, range, list.length), ...cut(lines)];
    if (list.length && !hide) {
      const sum = (arr, pick = (f) => f.amount) => Math.round(arr.reduce((s, f) => s + pick(f), 0) * 100) / 100;
      const spent = list.filter((f) => f.type === 'despesa');
      const income = list.filter((f) => f.type === 'receita');
      const totals = [
        `gastos ${money(sum(spent))} (já pagos ${money(sum(spent, (f) => Math.min(f.paidAmount || 0, f.amount)))})`,
        `ganhos ${money(sum(income))}`,
        `saldo ${money(sum(income) - sum(spent))}`,
      ];
      const byCategory = new Map();
      for (const f of spent) byCategory.set(f.category || 'sem categoria', (byCategory.get(f.category || 'sem categoria') || 0) + f.amount);
      const byPerson = new Map();
      for (const f of spent) byPerson.set(f.person, (byPerson.get(f.person) || 0) + f.amount);
      out.push(`Totais: ${totals.join('; ')}.`);
      if (byCategory.size) {
        out.push(
          `Gastos por categoria: ${[...byCategory.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([c, v]) => `${c} ${money(v)}`)
            .join('; ')}.`
        );
      }
      if (byPerson.size > 1 || (byPerson.size === 1 && !filters.person)) {
        out.push(`Gastos por pessoa: ${[...byPerson.entries()].map(([p, v]) => `${nameOf(env, p)} ${money(v)}`).join('; ')}.`);
      }
    }
    if (hide) out.push('(No grupo os valores ficam escondidos: responda sem valores.)');
    return out;
  },

  // rows: { description, day, amount, vehicle }
  bills(rows, filters, env, range) {
    const list = rows.filter((b) => (!range.to || b.day <= range.to) && matchesText(filters.text, b.description, b.vehicle));
    const hide = Boolean(env.hideValues);
    const lines = list.map(
      (b) =>
        `- ${b.day} "${b.description}"${b.vehicle ? ` (${b.vehicle})` : ''} ${hide ? '' : money(b.amount)}${b.day < env.today ? ' — atrasada' : ''}`.replace(/\s+—/, ' —')
    );
    const out = [header('bills', filters, range, list.length), ...cut(lines)];
    if (list.length && !hide) out.push(`Total em aberto: ${money(list.reduce((s, b) => s + b.amount, 0))}.`);
    if (hide) out.push('(No grupo os valores ficam escondidos: responda sem valores.)');
    return out;
  },

  // rows: { id, title, mediaType, status, rating }
  watchlist(rows, filters) {
    const kind = normalize(filters.kind || '');
    const list = rows.filter(
      (w) =>
        (!kind || w.mediaType === kind || (kind.startsWith('vist') ? w.status === 'visto' : kind.startsWith('pend') ? w.status !== 'visto' : true)) &&
        matchesText(filters.text, w.title)
    );
    const lines = list.map((w) => `- ${w.id ? `${w.id} ` : ''}"${w.title}" (${w.mediaType}) — ${w.status === 'visto' ? 'visto' : 'falta ver'}${w.rating ? `, nota ${w.rating}` : ''}`);
    return [header('watchlist', filters, {}, list.length), ...cut(lines)];
  },

  // rows: { vehicle, kind: 'veiculo' | 'manutencao' | 'parcela', title, day, status, amount, odometer }
  vehicles(rows, filters, env, range) {
    const list = rows.filter(
      (v) =>
        (v.kind === 'veiculo' || inRange(v.day, range)) &&
        (!filters.kind || v.kind === normalize(filters.kind)) &&
        matchesText(filters.text, v.vehicle, v.title)
    );
    const hide = Boolean(env.hideValues);
    const lines = list.map((v) => {
      if (v.kind === 'veiculo') return `- ${v.id ? `${v.id} ` : ''}${v.vehicle}: ${v.odometer || 0} km`;
      const amount = v.amount && !hide ? ` ${money(v.amount)}` : '';
      const km = v.odometer ? ` com ${v.odometer} km` : '';
      return `- ${v.vehicle} ${v.kind} "${v.title}" ${v.day || 'sem data'} ${v.status}${amount}${km}`;
    });
    return [header('vehicles', filters, range, list.length), ...cut(lines)];
  },

  // rows: { person, day, period, emotion, intensity, reasons }
  emotions(rows, filters, env, range) {
    const list = rows.filter(
      (e) =>
        inRange(e.day, range) &&
        visibleInGroup(env, e.person) &&
        (!filters.person || e.person === filters.person) &&
        matchesText(filters.text, e.emotion, ...(e.reasons || []))
    );
    const lines = list.map(
      (e) =>
        `- ${e.day} ${PERIOD_LABEL[e.period] || e.period} ${nameOf(env, e.person)}: ${e.emotion} (intensidade ${e.intensity})${e.reasons && e.reasons.length ? `, por ${e.reasons.join(', ')}` : ''}`
    );
    const hidden = env.audience === 'group' ? ['(No grupo, só as emoções de quem perguntou.)'] : [];
    return [header('emotions', filters, range, list.length), ...cut(lines), ...hidden];
  },

  // rows: { day, time, who, text, reply }: conversa mais antiga com o robô.
  messages(rows, filters, env, range) {
    const list = rows.filter(
      (m) => inRange(m.day, range) && (!filters.person || m.who === filters.person) && matchesText(filters.text, m.text, m.reply)
    );
    const lines = list.map((m) => `- ${m.day} ${m.time || ''} ${nameOf(env, m.who)}: "${m.text}"${m.reply ? ` → robô: "${m.reply}"` : ''}`);
    return [header('messages', filters, range, list.length), ...cut(lines)];
  },
};

// Texto de uma consulta pronta para a IA.
function present(tool, rows, filters = {}, env) {
  const fn = TOOLS[tool];
  if (!fn) return `Consulta ${tool}: ferramenta desconhecida.`;
  const range = rangeOf(tool, filters, env.today);
  return fn(rows || [], filters, env, range).join('\n');
}

module.exports = { present, rangeOf, matchesText, money, TOOLS: Object.keys(TOOLS) };
