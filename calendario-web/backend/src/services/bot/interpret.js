// `interpret`: a chamada à IA do robô, igual para qualquer fornecedor. Recebe a
// mensagem e o contexto (forma em context.js) e devolve sempre a mesma forma:
// { decision, actions, question, missing, reply, provider, model, usage, ms, raw }.
// Erros saem com `code` (AI_NOT_CONFIGURED, AI_BAD_RESPONSE, AI_UNKNOWN_PROVIDER
// ou nenhum, se for da rede) e com provider, ms, e raw/usage quando houver.
const { buildPrompt } = require('./instructions');
const { parseResult, AGENT_GEMINI_SCHEMA, AGENT_JSON_SCHEMA } = require('./responseFormat');
const { checkAgainstContext } = require('./contextCheck');

const PROVIDERS = {
  gemini: () => require('./providers/gemini'),
  claude: () => require('./providers/claude'),
};

const DEFAULT_TIMEOUT_MS = 30000;

function defaultProvider() {
  return process.env.BOT_AI_PROVIDER || 'gemini';
}

// Uma tentativa num modelo: devolve { ok: resultado } ou { error }.
async function attempt(impl, provider, prompt, timeoutMs, model, retryDelaysMs, context, message) {
  const started = Date.now();
  // Robô autônomo (robo-autonomo): o contexto marcado `agent` usa o formato
  // com consultas, conversa e memória.
  const agent = Boolean(context && context.agent);
  let reply;
  try {
    reply = await impl.complete({
      ...prompt,
      ...(agent ? { geminiSchema: AGENT_GEMINI_SCHEMA, jsonSchema: AGENT_JSON_SCHEMA } : {}),
      signal: AbortSignal.timeout(timeoutMs),
      ...(model ? { model } : {}),
      ...(retryDelaysMs ? { retryDelaysMs } : {}),
    });
  } catch (err) {
    err.provider = provider;
    err.ms = Date.now() - started;
    if (err.raw === undefined) err.raw = null;
    if (!err.model && model) err.model = model;
    return { error: err };
  }
  const meta = { provider, model: reply.model, usage: reply.usage, ms: Date.now() - started, raw: reply.text };
  try {
    return { ok: { ...checkAgainstContext(parseResult(reply.text, { agent }), context, message), ...meta } };
  } catch (err) {
    Object.assign(err, meta);
    return { error: err };
  }
}

function needsFallback(outcome) {
  if (outcome.error) return outcome.error.code === 'AI_BAD_RESPONSE';
  return outcome.ok.actions.some((a) => a.confidence === 'low');
}

function addUsage(a, b) {
  if (!a || !b) return a || b || null;
  return {
    inputTokens: (a.inputTokens || 0) + (b.inputTokens || 0),
    outputTokens: (a.outputTokens || 0) + (b.outputTokens || 0),
  };
}

function describeAttempt(outcome) {
  const src = outcome.ok || outcome.error;
  return {
    model: src.model || null,
    usage: src.usage || null,
    ms: src.ms ?? null,
    error: outcome.error ? outcome.error.code || outcome.error.message : null,
  };
}

// `fallback` (padrão: ligado): só no Gemini, se o fornecedor tiver modelo de
// reserva. A resposta inválida ou com alguma ação de confiança baixa ganha uma
// segunda tentativa no modelo de reserva; tokens e tempo saem somados.
// `retryDelaysMs` troca as esperas da nova tentativa em 503 (testes).
async function interpret({
  message,
  context,
  provider = defaultProvider(),
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fallback = true,
  retryDelaysMs,
}) {
  const load = PROVIDERS[provider];
  if (!load) {
    const err = new Error(`Fornecedor de IA desconhecido: ${provider}`);
    err.code = 'AI_UNKNOWN_PROVIDER';
    throw err;
  }
  const impl = load();
  const prompt = buildPrompt(message, context);

  const first = await attempt(impl, provider, prompt, timeoutMs, undefined, retryDelaysMs, context, message);
  const reserveModel = fallback && impl.fallbackModel ? impl.fallbackModel() : null;

  if (!reserveModel || !needsFallback(first)) {
    if (first.error) throw first.error;
    return { ...first.ok, fallbackUsed: false, attempts: [describeAttempt(first)] };
  }

  const second = await attempt(impl, provider, prompt, timeoutMs, reserveModel, retryDelaysMs, context, message);
  const attempts = [describeAttempt(first), describeAttempt(second)];
  const firstSrc = first.ok || first.error;
  const secondSrc = second.ok || second.error;
  const usage = addUsage(firstSrc.usage, secondSrc.usage);
  const ms = (firstSrc.ms || 0) + (secondSrc.ms || 0);

  if (second.ok) return { ...second.ok, usage, ms, fallbackUsed: true, attempts };
  if (first.ok) return { ...first.ok, usage, ms, fallbackUsed: false, attempts };
  Object.assign(first.error, { usage, ms, attempts });
  throw first.error;
}

module.exports = { interpret, defaultProvider, PROVIDERS: Object.keys(PROVIDERS) };
