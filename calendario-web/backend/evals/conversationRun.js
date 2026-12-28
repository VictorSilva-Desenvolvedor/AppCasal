// As frases de conversa (evals/conversations.js) pelo laço do robô autônomo:
// monta o contexto (cenário fixo + conversa simulada + memória), liga as
// ferramentas de leitura aos dados fixos (evals/scenarioData.js) e roda o
// laço (services/bot/agent.js) com a IA. NUNCA abre o banco.
const scenario = require('./scenario');
const data = require('./scenarioData');
const { scoreRun } = require('./scorer');
const { runAgent } = require('../src/services/bot/agent');
const { makeToolRunner } = require('../src/services/bot/tools');

const BURST_GAP_MIN = 3;

function minutesOf(at) {
  const [, time] = String(at || 'hoje 00:00').split(' ');
  const [h, m] = (time || '00:00').split(':').map(Number);
  return h * 60 + m;
}

// A conversa simulada na forma de conversationContext.js (M1…, A1…).
function conversationOf(convo) {
  let actionCount = 0;
  const now = minutesOf(`hoje ${scenario.now.slice(11)}`);
  const list = (convo.history || []).map((h, i) => ({
    id: `M${i + 1}`,
    who: h.who,
    at: h.at || 'hoje 09:00',
    source: convo.where === 'group' ? 'whatsapp' : 'app',
    text: h.text,
    reply: h.reply || null,
    question: h.question || null,
    questionOpen: Boolean(h.questionOpen),
    outcome: h.outcome || (h.who === 'robo' ? 'done' : 'done'),
    undone: false,
    actions: (h.actions || []).map((a) => {
      actionCount += 1;
      return { id: `A${actionCount}`, kind: a.kind, title: a.title, item: a.item || null, undone: Boolean(a.undone), review: Boolean(a.review) };
    }),
  }));
  const burst = [];
  let next = now;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const m = list[i];
    if (m.who === 'robo') continue;
    if (m.who !== convo.from || next - minutesOf(m.at) > BURST_GAP_MIN) break;
    burst.unshift(m.id);
    next = minutesOf(m.at);
  }
  const quoted = Number.isInteger(convo.quoted) ? { ...list[convo.quoted], part: convo.quotedPart || null } : null;
  return { conversation: list, burst, quoted };
}

function contextFor(convo) {
  const extra = convo.context || {};
  const { conversation, burst, quoted } = conversationOf(convo);
  return {
    ...scenario,
    tasks: [...scenario.tasks, ...(extra.tasks || [])],
    events: [...scenario.events, ...(extra.events || [])],
    expenses: [...(extra.expenses || []), ...scenario.expenses],
    sender: convo.from,
    pending: convo.pending || null,
    audience: convo.where === 'group' ? 'group' : 'app',
    conversation,
    burst,
    quoted,
    memory: (convo.memory || []).map((text, i) => ({ id: `N${i + 1}`, text })),
  };
}

function rowsFor(tool, context) {
  if (tool === 'tasks') return context.tasks.map((t) => ({ ...t, owner: t.owner, completed: false }));
  return data[tool] || [];
}

// Nota de uma conversa: a melhor das alternativas. Além da decisão e das
// ações (scorer.js), confere a resposta escrita (`reply`), a memória
// (`remember`) e a ferramenta usada (`lookup`).
function scoreConversation(convo, result, error, lookups = []) {
  const options = Array.isArray(convo.expect) ? convo.expect : [convo.expect];
  let best = null;
  for (const exp of options) {
    const base = scoreRun({ expect: { ...exp, actions: exp.actions || [] } }, result, error);
    const errors = [...base.errors];
    if (!base.failed && result) {
      if (exp.reply && !(result.reply && exp.reply.test(result.reply))) errors.push({ kind: 'reply', grave: false });
      if (exp.remember && !(result.remember && result.remember.length)) errors.push({ kind: 'remember', grave: false });
      if (exp.lookup && !lookups.some((l) => l.lookup.tool === exp.lookup)) errors.push({ kind: 'lookup', grave: false });
    }
    const score = { ...base, errors, fullOk: !base.failed && errors.length === 0, grave: errors.some((e) => e.grave), partial: Boolean(exp.partial) };
    if (!best || rank(score) > rank(best)) best = score;
  }
  return best;
}

function rank(s) {
  return (s.fullOk && !s.partial ? 4 : 0) + (s.fullOk ? 2 : 0) + (s.decisionOk ? 1 : 0) - (s.grave ? 10 : 0);
}

async function runConversation(convo, { interpretFn, provider, fallback = false }) {
  const context = contextFor(convo);
  const runLookup = makeToolRunner({
    context,
    audience: context.audience,
    hideValues: false,
    loadRows: async (tool) => rowsFor(tool, context),
  });
  const started = Date.now();
  const loop = await runAgent({
    message: convo.text,
    context,
    runLookup,
    interpretFn: ({ message, context: ctx }) => interpretFn({ message, context: ctx, provider, fallback }),
  });
  return { ...loop, ms: Date.now() - started };
}

async function runConversations({ conversations, providers, rounds = 2, interpretFn, sleep, delayMs = {}, onProgress = () => {} }) {
  const runs = [];
  for (const provider of providers) {
    for (let round = 1; round <= rounds; round += 1) {
      for (const convo of conversations) {
        let loop = null;
        let error = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            loop = await runConversation(convo, { interpretFn, provider });
            error = null;
            break;
          } catch (err) {
            error = err;
            const limited = err && (err.status === 429 || /\b429\b|\b503\b/.test(err.message || ''));
            if (!limited) break;
            await sleep(err.status === 429 || /\b429\b/.test(err.message || '') ? 60000 : 10000);
          }
        }
        const result = loop ? loop.ai : null;
        const run = {
          provider,
          id: convo.id,
          family: convo.family,
          real: Boolean(convo.real),
          round,
          calls: loop ? loop.calls : 1,
          lookups: loop ? loop.lookups.map((l) => l.lookup) : [],
          ms: loop ? loop.ms : null,
          result,
          error: error ? { message: error.message, code: error.code || null } : null,
          score: scoreConversation(convo, result, error, loop ? loop.lookups : []),
        };
        runs.push(run);
        onProgress(run);
        if (delayMs[provider]) await sleep(delayMs[provider] * run.calls);
      }
    }
  }
  return runs;
}

// O placar por família: acerto total, decisão certa, erros graves e chamadas.
function summarizeConversations(runs) {
  const families = new Map();
  for (const r of runs) {
    const f = families.get(r.family) || { family: r.family, runs: 0, full: 0, decision: 0, grave: 0, calls: 0 };
    f.runs += 1;
    if (r.score.fullOk) f.full += 1;
    if (r.score.decisionOk) f.decision += 1;
    if (r.score.grave) f.grave += 1;
    f.calls += r.calls;
    families.set(r.family, f);
  }
  const total = runs.length;
  const calls = runs.reduce((s, r) => s + r.calls, 0);
  return {
    families: [...families.values()],
    total,
    full: runs.filter((r) => r.score.fullOk).length,
    decision: runs.filter((r) => r.score.decisionOk).length,
    grave: runs.filter((r) => r.score.grave).length,
    callsPerMessage: total ? Math.round((calls / total) * 100) / 100 : 0,
  };
}

function renderConversations(summary, runs) {
  const lines = [
    '| Família | Acerto total | Decisão certa | Erros graves | Chamadas por mensagem |',
    '|---|---|---|---|---|',
    ...summary.families.map(
      (f) => `| ${f.family} | ${f.full}/${f.runs} | ${f.decision}/${f.runs} | ${f.grave} | ${(f.calls / f.runs).toFixed(2)} |`
    ),
    `| **Total** | **${summary.full}/${summary.total}** | ${summary.decision}/${summary.total} | ${summary.grave} | ${summary.callsPerMessage} |`,
    '',
    '| Frase | Rodada | Decisão | Nota | Consultas |',
    '|---|---|---|---|---|',
    ...runs.map(
      (r) =>
        `| ${r.id} | ${r.round} | ${r.result ? r.result.decision : 'erro'} | ${r.score.fullOk ? 'certo' : r.score.grave ? 'GRAVE' : 'errado'} | ${r.lookups.map((l) => l.tool).join(', ') || '-'} |`
    ),
  ];
  return lines.join('\n');
}

module.exports = { contextFor, conversationOf, scoreConversation, runConversation, runConversations, summarizeConversations, renderConversations };
