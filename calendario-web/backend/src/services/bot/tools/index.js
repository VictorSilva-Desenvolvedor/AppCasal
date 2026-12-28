// As ferramentas de leitura do robô autônomo (robo-autonomo): o que a IA pede
// em `lookups` vira um texto com os dados, que volta para ela no passo
// seguinte. Só leitura: a escrita continua só pelas ações (actionTable*.js).
//
// `makeToolRunner` liga as ferramentas a uma fonte de linhas: o banco
// (fetch.js, no robô de verdade) ou o cenário fixo (frases de teste). O item
// achado numa consulta (um lançamento antigo, um compromisso mais longe) ganha
// id curto e entra no contexto, para a IA poder corrigi-lo ou apagá-lo.
const { present } = require('./present');
const { normalizeName } = require('../validate');

// O nome ou apelido dito pela IA ("clara", "Maria Clara") vira o id curto.
function resolvePerson(value, couple = []) {
  if (!value) return null;
  const wanted = normalizeName(value);
  if (['eu', 'mim'].includes(wanted)) return null;
  for (const p of couple) {
    const names = [p.id, p.name, ...(p.aliases || [])].map(normalizeName);
    if (names.includes(wanted) || names.some((n) => n.split(' ')[0] === wanted)) return p.id;
  }
  return null;
}

function nextId(prefix, list) {
  const used = (list || []).map((i) => Number(String(i.id).slice(prefix.length))).filter(Number.isFinite);
  return `${prefix}${(used.length ? Math.max(...used) : 0) + 1}`;
}

// Põe no contexto (e na tradução `refs`, quando há banco) o item achado.
function registerFound(kind, row, { context, refs }) {
  if (kind === 'finance') {
    if (refs && row.dbId) {
      const known = Object.entries(refs.items).find(([, r]) => r.model === 'FinanceEntry' && r.id === row.dbId);
      if (known) return known[0];
    }
    context.expenses = context.expenses || [];
    const id = nextId('G', context.expenses);
    context.expenses.push({ id, label: row.description, date: row.day, paidBy: row.person || null, category: row.category || null, found: true });
    if (refs && row.dbId) refs.items[id] = { model: 'FinanceEntry', id: row.dbId, label: row.description };
    return id;
  }
  if (kind === 'events') {
    if (refs && row.dbId) {
      const known = Object.entries(refs.items).find(([, r]) => r.model === 'Event' && r.id === row.dbId && r.day === row.day);
      if (known) return known[0];
    }
    context.events = context.events || [];
    const id = nextId('C', context.events);
    context.events.push({ id, title: row.title, date: row.day, time: row.time || '', found: true });
    if (refs && row.dbId) {
      refs.items[id] = { model: 'Event', id: row.dbId, title: row.title, day: row.day, time: row.time || '', recurring: Boolean(row.recurring) };
    }
    return id;
  }
  return null;
}

// `loadRows(tool, filters, env)` → linhas; `context` (é estendido com os
// itens achados); `refs` (opcional); `audience`: 'app' | 'group';
// `hideValues`: valores de dinheiro escondidos (grupo com a opção ligada).
function makeToolRunner({ loadRows, context, refs = null, audience = 'app', hideValues = false }) {
  const people = Object.fromEntries((context.couple || []).map((p) => [p.id, p.name]));
  const today = String(context.now || '').slice(0, 10);
  return async function runLookup(lookup) {
    const filters = { ...lookup };
    delete filters.tool;
    if (filters.person) {
      const id = resolvePerson(filters.person, context.couple);
      if (id) filters.person = id;
      else delete filters.person;
    }
    const env = {
      today,
      sender: context.sender,
      people,
      audience,
      hideValues: audience === 'group' && hideValues,
      register: (kind, row) => registerFound(kind, row, { context, refs }),
    };
    try {
      const rows = await loadRows(lookup.tool, filters, env);
      return present(lookup.tool, rows, filters, env);
    } catch (err) {
      console.error(`[robô] consulta ${lookup.tool} falhou:`, err.message);
      return `Consulta ${lookup.tool}: não deu para ler agora.`;
    }
  };
}

// As ferramentas ligadas ao banco (o robô de verdade).
function dbToolRunner({ team, context, refs, audience, hideValues }) {
  const { fetchRows } = require('./fetch');
  return makeToolRunner({
    context,
    refs,
    audience,
    hideValues,
    loadRows: (tool, filters, env) => fetchRows(tool, { team, refs, filters, env }),
  });
}

module.exports = { makeToolRunner, dbToolRunner, resolvePerson, registerFound };
