// `interpret`: a chamada à IA do robô, igual para qualquer fornecedor. Recebe a
// mensagem e o contexto (forma em context.js) e devolve sempre a mesma forma:
// { decision, actions, question, missing, reply, provider, model, usage, ms, raw }.
// Erros saem com `code` (AI_NOT_CONFIGURED, AI_BAD_RESPONSE, AI_UNKNOWN_PROVIDER
// ou nenhum, se for da rede) e com provider, ms, e raw/usage quando houver.
const { buildPrompt } = require('./instructions');
const { parseResult } = require('./responseFormat');

const PROVIDERS = {
  gemini: () => require('./providers/gemini'),
  claude: () => require('./providers/claude'),
};

const DEFAULT_TIMEOUT_MS = 30000;

function defaultProvider() {
  return process.env.BOT_AI_PROVIDER || 'gemini';
}

async function interpret({ message, context, provider = defaultProvider(), timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const load = PROVIDERS[provider];
  if (!load) {
    const err = new Error(`Fornecedor de IA desconhecido: ${provider}`);
    err.code = 'AI_UNKNOWN_PROVIDER';
    throw err;
  }
  const impl = load();
  const { system, user } = buildPrompt(message, context);

  const started = Date.now();
  let reply;
  try {
    reply = await impl.complete({ system, user, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    err.provider = provider;
    err.ms = Date.now() - started;
    if (err.raw === undefined) err.raw = null;
    throw err;
  }
  const ms = Date.now() - started;

  const meta = { provider, model: reply.model, usage: reply.usage, ms, raw: reply.text };
  try {
    return { ...parseResult(reply.text), ...meta };
  } catch (err) {
    Object.assign(err, meta);
    throw err;
  }
}

module.exports = { interpret, defaultProvider, PROVIDERS: Object.keys(PROVIDERS) };
