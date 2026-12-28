// O laço do robô autônomo (robo-autonomo): a IA pensa em passos. Em cada
// passo ela vê o contexto (dados, conversa, mensagem marcada, memória) e os
// resultados das consultas que já pediu, e devolve uma de duas coisas:
// - "lookup": quer consultar mais (ferramentas de leitura) antes de decidir;
// - a decisão final (do, ask, ignore, refuse ou chat), no formato de sempre.
//
// Limite de chamadas à IA por mensagem: MAX_CALLS (cada tentativa conta,
// inclusive a do modelo de reserva). No último passo a IA é avisada de que
// não pode mais consultar; se consultar assim mesmo, o laço para sem agir.
//
// Função pura: quem chama dá `interpretFn` (a IA) e `runLookup` (as
// ferramentas, ligadas ao banco ou ao cenário das frases de teste).
const MAX_CALLS = 6;
// Consultas por passo (uma resposta pedindo dez vira as quatro primeiras).
const MAX_LOOKUPS_PER_STEP = 4;

function keyOf(lookup) {
  return JSON.stringify(Object.keys(lookup).sort().map((k) => [k, lookup[k]]));
}

// "do" sem ação nenhuma e com resposta escrita é conversa ("chat"): a IA às
// vezes responde assim depois de consultar.
function normalizeFinal(ai) {
  if (ai.decision === 'do' && !(ai.actions || []).length && ai.reply) return { ...ai, decision: 'chat' };
  return ai;
}

async function runAgent({ message, context, interpretFn, runLookup, maxCalls = MAX_CALLS, onCall = async () => {}, timeoutMs }) {
  const results = [];
  const seen = new Set();
  let calls = 0;
  for (let step = 1; ; step += 1) {
    const lastStep = calls + 1 >= maxCalls;
    context.agent = { ...(context.agent || {}), step, maxCalls, lastStep, results };
    const ai = await interpretFn({ message, context, ...(timeoutMs ? { timeoutMs } : {}) });
    calls += (ai.attempts && ai.attempts.length) || 1;
    await onCall(ai);
    if (ai.decision !== 'lookup') return { ai: normalizeFinal(ai), calls, lookups: results, steps: step };

    const fresh = (ai.lookups || []).filter((l) => !seen.has(keyOf(l))).slice(0, MAX_LOOKUPS_PER_STEP);
    if (calls >= maxCalls || !fresh.length) {
      // Sem chamada sobrando, ou pediu de novo só o que já tinha: para sem agir.
      return { ai: { ...ai, decision: 'ignore', actions: [], reply: null }, calls, lookups: results, steps: step, exhausted: true };
    }
    for (const lookup of fresh) {
      seen.add(keyOf(lookup));
      results.push({ lookup, text: await runLookup(lookup) });
    }
  }
}

module.exports = { runAgent, MAX_CALLS, MAX_LOOKUPS_PER_STEP };
