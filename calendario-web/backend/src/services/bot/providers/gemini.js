// Fornecedor Gemini do `interpret`: usa a chamada única de aiService.js, com o
// formato de resposta traduzido para o responseSchema do Gemini.
const { callGemini } = require('../../aiService');
const { GEMINI_SCHEMA } = require('../responseFormat');

// Versão fixa, escolhida pelo usuário em 18/12/2026 (nada de apelido "latest",
// que muda sozinho). Trocável por BOT_GEMINI_MODEL.
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
// Reserva: segunda tentativa quando a resposta vem inválida ou com confiança
// baixa. "off" desliga.
const DEFAULT_GEMINI_FALLBACK_MODEL = 'gemini-3.8-flash';

function geminiModel() {
  return process.env.BOT_GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
}

function geminiFallbackModel() {
  const value = process.env.BOT_GEMINI_FALLBACK_MODEL || DEFAULT_GEMINI_FALLBACK_MODEL;
  return value === 'off' ? null : value;
}

// `geminiSchema` troca o formato (usado na medição dos textos de aviso);
// `model` troca o modelo (usado pela reserva).
// 503 ("modelo com muita demanda") é passageiro: tenta de novo no mesmo modelo,
// esperando `retryDelaysMs` entre as tentativas (medição de 18/12/2026: 15 das
// 16 falhas do 3.5 Flash-Lite foram 503).
const DEFAULT_RETRY_DELAYS_MS = [1500, 4000];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function complete({
  system,
  user,
  signal,
  geminiSchema = GEMINI_SCHEMA,
  model = geminiModel(),
  retryDelaysMs = DEFAULT_RETRY_DELAYS_MS,
}) {
  for (let i = 0; ; i += 1) {
    try {
      const out = await callGemini({ system, user, schema: geminiSchema, model, signal, parse: false });
      return { text: out.text, usage: out.usage, model: out.model };
    } catch (err) {
      if (err.status !== 503 || i >= retryDelaysMs.length || signal?.aborted) throw err;
      await wait(retryDelaysMs[i]);
    }
  }
}

module.exports = {
  name: 'gemini',
  complete,
  geminiModel,
  fallbackModel: geminiFallbackModel,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GEMINI_FALLBACK_MODEL,
};
