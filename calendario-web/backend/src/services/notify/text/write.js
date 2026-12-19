// A chamada de escrita dos avisos (texto-por-ia), ao lado do `interpret` do
// robô e pelos mesmos arquivos de fornecedor (services/bot/providers). Nunca
// lança: erro, resposta inválida ou prazo estourado viram { ok: false } e o
// aviso sai com o texto fixo.
//
// Para poupar a cota gratuita (dividida com o robô), a escrita não usa o
// modelo de reserva nem a nova tentativa em 503: cada tentativa seria mais
// uma chamada.
const { GEMINI_WRITE_SCHEMA, JSON_WRITE_SCHEMA, parseWriteResponse } = require('./prompt');

const PROVIDERS = {
  gemini: () => require('../../bot/providers/gemini'),
  claude: () => require('../../bot/providers/claude'),
};

const DEFAULT_TIMEOUT_MS = 30000;

// NOTIFY_AI_PROVIDER, se o placar pedir uma IA diferente da do robô.
function notifyProvider(env = process.env) {
  return env.NOTIFY_AI_PROVIDER || env.BOT_AI_PROVIDER || 'gemini';
}

function errorCode(err) {
  if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) return 'timeout';
  return (err && (err.code || (err.status ? `http-${err.status}` : err.message))) || 'erro';
}

async function writeLines({ prompt, provider = notifyProvider(), timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const started = Date.now();
  const load = PROVIDERS[provider];
  if (!load) return { ok: false, error: 'AI_UNKNOWN_PROVIDER', provider, model: null, usage: null, ms: 0, lines: new Map() };
  const impl = load();
  let reply;
  try {
    reply = await impl.complete({
      ...prompt,
      geminiSchema: GEMINI_WRITE_SCHEMA,
      jsonSchema: JSON_WRITE_SCHEMA,
      retryDelaysMs: [],
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    return {
      ok: false,
      error: errorCode(err),
      provider,
      model: err.model || null,
      usage: err.usage || null,
      ms: Date.now() - started,
      lines: new Map(),
    };
  }
  const meta = { provider, model: reply.model, usage: reply.usage || null, ms: Date.now() - started };
  try {
    return { ok: true, ...meta, lines: parseWriteResponse(reply.text) };
  } catch (err) {
    return { ok: false, error: errorCode(err), ...meta, lines: new Map() };
  }
}

module.exports = { writeLines, notifyProvider, DEFAULT_TIMEOUT_MS };
