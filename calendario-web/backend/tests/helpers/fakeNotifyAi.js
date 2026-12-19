// IA de mentira para a escrita dos avisos (texto-por-ia): nenhum teste chama
// a IA de verdade. `useFakeNotifyAi()` liga a IA dos avisos (com uma chave de
// mentira) e troca `writeLines` por uma função que, sem instrução do teste,
// falha alto. `notifyAiWrites(fn)`: fn(notices, prompt) -> { [id]: [opções] }.
const writeModule = require('../../src/services/notify/text/write');
const guard = require('../../src/services/notify/text/guard');

const MODEL = 'gemini-3.5-flash-lite';
const USAGE = { inputTokens: 1200, outputTokens: 150 };

let spy = null;
const saved = {};

function useFakeNotifyAi() {
  beforeEach(() => {
    saved.enabled = process.env.NOTIFY_AI_ENABLED;
    saved.key = process.env.GEMINI_API_KEY;
    process.env.NOTIFY_AI_ENABLED = 'true';
    process.env.GEMINI_API_KEY = 'chave-de-mentira';
    guard.resetFailures();
    spy = jest.spyOn(writeModule, 'writeLines').mockImplementation(async () => {
      throw new Error('IA dos avisos chamada sem resposta de mentira no teste');
    });
  });
  afterEach(() => {
    process.env.NOTIFY_AI_ENABLED = saved.enabled;
    if (saved.key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = saved.key;
    jest.restoreAllMocks();
  });
}

function noticesOf(prompt) {
  return JSON.parse(prompt.user).notices;
}

function notifyAiWrites(fn) {
  spy.mockImplementation(async ({ prompt }) => {
    const out = fn(noticesOf(prompt), prompt) || {};
    return { ok: true, provider: 'gemini', model: MODEL, usage: USAGE, ms: 5, lines: new Map(Object.entries(out)) };
  });
  return spy;
}

function notifyAiFails(error = 'timeout') {
  spy.mockImplementation(async () => ({ ok: false, error, provider: 'gemini', model: MODEL, usage: null, ms: 5, lines: new Map() }));
  return spy;
}

module.exports = { useFakeNotifyAi, notifyAiWrites, notifyAiFails, noticesOf, MODEL, USAGE };
