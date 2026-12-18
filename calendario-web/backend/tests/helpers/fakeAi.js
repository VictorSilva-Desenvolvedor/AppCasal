// IA de mentira para os testes do robô: nenhum teste chama a IA de verdade.
// `useFakeAi()` troca o `interpret` por uma função que, sem instrução do
// teste, falha alto. O teste diz o que a IA "entendeu" com `aiReturns` (uma
// resposta fixa ou uma função do contexto).
const interpretModule = require('../../src/services/bot/interpret');

const MODEL = 'gemini-3.5-flash-lite';
const USAGE = { inputTokens: 3000, outputTokens: 200 };

function aiResult(partial = {}) {
  return {
    decision: 'do',
    actions: [],
    question: null,
    missing: [],
    reply: null,
    provider: 'gemini',
    model: MODEL,
    usage: USAGE,
    ms: 10,
    raw: '{}',
    fallbackUsed: false,
    attempts: [{ model: MODEL, usage: USAGE, ms: 10, error: null }],
    ...partial,
  };
}

let spy = null;

function useFakeAi() {
  beforeEach(() => {
    spy = jest.spyOn(interpretModule, 'interpret').mockImplementation(async () => {
      throw new Error('IA chamada sem resposta de mentira no teste');
    });
    jest.spyOn(interpretModule, 'defaultProvider').mockReturnValue('gemini');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
}

// `result`: objeto parcial ou função ({ message, context }) => objeto parcial.
function aiReturns(result) {
  spy.mockImplementation(async (args) => aiResult(typeof result === 'function' ? result(args) : result));
  return spy;
}

function aiFails(error) {
  spy.mockImplementation(async () => {
    throw error;
  });
  return spy;
}

function aiSpy() {
  return spy;
}

function action(type, fields = {}) {
  return { type, confidence: 'high', ...fields };
}

module.exports = { useFakeAi, aiReturns, aiFails, aiSpy, aiResult, action, MODEL };
