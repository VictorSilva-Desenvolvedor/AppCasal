// npm run eval:bot — roda as frases de teste nos fornecedores de IA e monta o
// placar. Chama IA de verdade e custa dinheiro: não faz parte do `npm test`.
//
// NUNCA abre o banco: o contexto vem do cenário fixo (evals/scenario.js). Não
// carregue nada de src/config/db.js nem modelos do mongoose daqui (há teste).
//
// Opções:
//   --providers gemini,claude   fornecedores (padrão: os dois; sem chave, pula)
//   --rounds 3                  rodadas por frase
//   --group A|P|all             grupo de frases (padrão: all)
//   --only 1,5,16               só essas frases
//   --write                     grava o placar em docs/tasks/frases-de-teste/placar.md
//   --notices                   mede também o lote de textos de aviso (texto-por-ia)
//   --gemini-delay 4500         espera entre chamadas ao Gemini, em ms (limite por minuto)
//   --claude-delay 0            espera entre chamadas ao Claude, em ms
//   --fallback                  liga a reserva do Gemini (segunda tentativa no
//                               modelo de reserva); desligada por padrão, para
//                               medir o modelo principal sozinho
//   --agent                     roda as frases pelo laço do robô autônomo
//                               (robo-autonomo), como no app: instruções do
//                               modo agente, consultas liberadas, conversa vazia
//   --conversations             roda as frases de conversa (evals/conversations.js)
//                               em vez das frases; --only aceita os ids (real-1,…)
// As respostas brutas de cada chamada ficam em evals/results/ (fora do git).
const path = require('path');
const fs = require('fs');
const { scoreRun } = require('./scorer');

const RETRY_LIMIT = 2;
const DEFAULT_RETRY_WAIT_MS = 60000;

function parseArgs(argv) {
  const opts = {
    providers: ['gemini', 'claude'],
    rounds: 3,
    group: 'all',
    only: null,
    write: false,
    notices: false,
    fallback: false,
    agent: false,
    conversations: false,
    onlyIds: null,
    delayMs: { gemini: 4500, claude: 0 },
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => argv[(i += 1)];
    if (arg === '--providers') opts.providers = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg === '--rounds') opts.rounds = Number(next());
    else if (arg === '--group') opts.group = next();
    else if (arg === '--only') {
      const list = next().split(',').map((x) => x.trim()).filter(Boolean);
      opts.only = list.map(Number).filter(Number.isFinite);
      opts.onlyIds = list;
    } else if (arg === '--agent') opts.agent = true;
    else if (arg === '--conversations') opts.conversations = true;
    else if (arg === '--write') opts.write = true;
    else if (arg === '--notices') opts.notices = true;
    else if (arg === '--fallback') opts.fallback = true;
    else if (arg === '--gemini-delay') opts.delayMs.gemini = Number(next());
    else if (arg === '--claude-delay') opts.delayMs.claude = Number(next());
    else throw new Error(`Opção desconhecida: ${arg}`);
  }
  return opts;
}

function selectPhrases(phrases, { group = 'all', only = null } = {}) {
  return phrases.filter((p) => (group === 'all' || p.group === group) && (!only || only.includes(p.n)));
}

function contextFor(phrase, scenario) {
  return { ...scenario, sender: phrase.from, pending: phrase.pending || null };
}

// Robô autônomo (--agent): a frase passa pelo laço, como no chat do app, sem
// conversa antes. No app, conversa solta ganha resposta ("chat") em vez do
// silêncio: para a nota, "chat" vale como "ignore" (nada gravado).
function agentInterpret(interpretFn) {
  const { runAgent } = require('../src/services/bot/agent');
  const { makeToolRunner } = require('../src/services/bot/tools');
  const data = require('./scenarioData');
  return async ({ message, context, provider, fallback }) => {
    const ctx = { ...context, audience: 'app', conversation: [], burst: [], quoted: null, memory: [] };
    const runLookup = makeToolRunner({
      context: ctx,
      audience: 'app',
      loadRows: async (tool) => (tool === 'tasks' ? ctx.tasks.map((t) => ({ ...t, completed: false })) : data[tool] || []),
    });
    const loop = await runAgent({
      message,
      context: ctx,
      runLookup,
      interpretFn: (args) => interpretFn({ ...args, provider, fallback }),
    });
    const ai = loop.ai;
    return { ...ai, decision: ai.decision === 'chat' ? 'ignore' : ai.decision, agentDecision: ai.decision, calls: loop.calls, lookups: loop.lookups.map((l) => l.lookup) };
  };
}

// Mesma resposta = mesma decisão e mesmas ações (sem a confiança, em qualquer ordem).
function signatureOf(result) {
  if (!result) return null;
  const actions = (result.actions || [])
    .map(({ confidence, ...rest }) => JSON.stringify(Object.keys(rest).sort().reduce((o, k) => ({ ...o, [k]: rest[k] }), {})))
    .sort();
  return JSON.stringify({ decision: result.decision, actions });
}

function isTimeout(err) {
  return err && (err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout/i.test(err.message || ''));
}

function isRateLimit(err) {
  return err && (err.status === 429 || /\b429\b/.test(err.message || ''));
}

// 503 que sobrou das novas tentativas do próprio fornecedor: espera menos.
function isOverloaded(err) {
  return err && (err.status === 503 || /\b503\b/.test(err.message || ''));
}

async function runEval({
  phrases,
  scenario,
  providers,
  rounds = 3,
  interpretFn,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  delayMs = {},
  retryWaitMs = DEFAULT_RETRY_WAIT_MS,
  overloadWaitMs = 10000,
  fallback = false,
  onProgress = () => {},
}) {
  const runs = [];
  for (const provider of providers) {
    for (let round = 1; round <= rounds; round += 1) {
      for (const phrase of phrases) {
        let result = null;
        let error = null;
        for (let attempt = 0; attempt <= RETRY_LIMIT; attempt += 1) {
          try {
            result = await interpretFn({ message: phrase.text, context: contextFor(phrase, scenario), provider, fallback });
            error = null;
            break;
          } catch (err) {
            error = err;
            if (attempt === RETRY_LIMIT) break;
            if (isRateLimit(err)) await sleep(retryWaitMs);
            else if (isOverloaded(err)) await sleep(overloadWaitMs);
            else break;
          }
        }
        const run = {
          provider,
          model: result?.model || error?.model || null,
          n: phrase.n,
          group: phrase.group,
          round,
          ms: result?.ms ?? error?.ms ?? null,
          usage: result?.usage || error?.usage || null,
          timedOut: Boolean(error && isTimeout(error)),
          signature: signatureOf(result),
          fallbackUsed: Boolean(result?.fallbackUsed),
          result,
          raw: result?.raw ?? error?.raw ?? null,
          error: error ? { message: error.message, code: error.code || null } : null,
          score: scoreRun(phrase, result, error),
        };
        runs.push(run);
        onProgress(run);
        if (delayMs[provider]) await sleep(delayMs[provider]);
      }
    }
  }
  return runs;
}

const KEY_OF = { gemini: 'GEMINI_API_KEY', claude: 'ANTHROPIC_API_KEY' };

// Tudo o que o comando carrega para rodar. Separado para o teste "sem banco"
// conferir exatamente esta lista.
function loadDeps() {
  const interpretModule = require('../src/services/bot/interpret');
  require('../src/services/bot/providers/gemini');
  require('../src/services/bot/providers/claude');
  return {
    phrasesAll: require('./phrases'),
    scenario: require('./scenario'),
    prices: require('../src/services/bot/prices'),
    interpret: interpretModule.interpret,
    ...require('./scoreboard'),
    ...require('./notices'),
    conversationsAll: require('./conversations'),
    ...require('./conversationRun'),
  };
}

async function main(argv) {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  const opts = parseArgs(argv);
  const {
    phrasesAll,
    scenario,
    prices,
    interpret,
    summarizeProvider,
    chooseProvider,
    renderScoreboard,
    measureNotices,
    renderNotices,
    conversationsAll,
    runConversations,
    summarizeConversations,
    renderConversations,
  } = loadDeps();

  const notes = [];
  const providers = opts.providers.filter((p) => {
    if (process.env[KEY_OF[p]]) return true;
    const msg = `${p}: sem ${KEY_OF[p]} no .env, ficou de fora`;
    console.warn(msg);
    notes.push(msg);
    return false;
  });
  if (!providers.length) {
    console.error('Nenhum fornecedor com chave. Nada rodou.');
    process.exitCode = 1;
    return;
  }

  if (opts.conversations) {
    const conversations = conversationsAll.filter((c) => !opts.onlyIds || opts.onlyIds.includes(c.id) || opts.onlyIds.includes(c.family));
    console.log(`${conversations.length} conversas × ${opts.rounds} rodadas × ${providers.join(', ')} (até 6 chamadas cada)`);
    let count = 0;
    let calls = 0;
    const runs = await runConversations({
      conversations,
      providers,
      rounds: opts.rounds,
      interpretFn: interpret,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      delayMs: opts.delayMs,
      onProgress: (r) => {
        count += 1;
        calls += r.calls;
        const mark = r.error ? 'falhou' : r.score.fullOk ? 'certo' : r.score.grave ? 'GRAVE' : 'errado';
        console.log(`[${count}] ${r.provider} r${r.round} ${r.id}: ${mark} (${r.result ? r.result.decision : 'erro'}, ${r.calls} chamada(s), total ${calls})`);
      },
    });
    const resultsDir = path.join(__dirname, 'results');
    fs.mkdirSync(resultsDir, { recursive: true });
    const rawFile = path.join(resultsDir, `conversas-${Date.now()}.json`);
    fs.writeFileSync(rawFile, JSON.stringify(runs, null, 2));
    console.log(`Respostas brutas: ${rawFile}`);
    console.log(`\n${renderConversations(summarizeConversations(runs), runs)}`);
    return;
  }

  const phrases = selectPhrases(phrasesAll, opts);
  const total = phrases.length * opts.rounds * providers.length;
  console.log(`${phrases.length} frases × ${opts.rounds} rodadas × ${providers.join(', ')} = ${total} chamadas`);

  let done = 0;
  const runs = await runEval({
    phrases,
    scenario,
    providers,
    rounds: opts.rounds,
    interpretFn: opts.agent ? agentInterpret(interpret) : interpret,
    delayMs: opts.delayMs,
    fallback: opts.fallback,
    onProgress: (r) => {
      done += 1;
      const mark = r.score.failed ? 'falhou' : r.score.fullOk ? 'certo' : r.score.grave ? 'GRAVE' : 'errado';
      console.log(`[${done}/${total}] ${r.provider} r${r.round} frase ${r.n}: ${mark}`);
    },
  });

  const date = new Date().toISOString().slice(0, 10);
  const resultsDir = path.join(__dirname, 'results');
  fs.mkdirSync(resultsDir, { recursive: true });
  const rawFile = path.join(resultsDir, `${date}-${opts.group}-${Date.now()}.json`);
  fs.writeFileSync(rawFile, JSON.stringify(runs, null, 2));
  console.log(`Respostas brutas: ${rawFile}`);

  const summaries = providers.map((p) => summarizeProvider(runs.filter((r) => r.provider === p), phrases, prices));
  const choice = chooseProvider(summaries);
  let md = renderScoreboard({ date, rounds: opts.rounds, prices, summaries, choice, phrases, notes });

  if (opts.notices) {
    md += `\n${renderNotices(await measureNotices({ providers, prices, delayMs: opts.delayMs }))}`;
  }

  if (opts.write) {
    const out = path.join(__dirname, '..', '..', '..', 'docs', 'tasks', 'frases-de-teste', 'placar.md');
    fs.writeFileSync(out, md);
    console.log(`Placar gravado em ${out}`);
  } else {
    console.log(`\n${md}`);
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = { runEval, parseArgs, selectPhrases, contextFor, signatureOf, loadDeps, agentInterpret };
