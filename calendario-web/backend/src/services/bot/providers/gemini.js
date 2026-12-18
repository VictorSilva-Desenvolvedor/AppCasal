// Fornecedor Gemini do `interpret`: usa a chamada única de aiService.js, com o
// formato de resposta traduzido para o responseSchema do Gemini.
const { callGemini, GEMINI_MODEL } = require('../../aiService');
const { GEMINI_SCHEMA } = require('../responseFormat');

// O apelido "gemini-flash-latest" muda de versão sozinho. Na avaliação, fixe
// a versão em BOT_GEMINI_MODEL; o placar anota a versão que o Gemini informou.
function geminiModel() {
  return process.env.BOT_GEMINI_MODEL || GEMINI_MODEL;
}

// `geminiSchema` troca o formato (usado na medição dos textos de aviso).
async function complete({ system, user, signal, geminiSchema = GEMINI_SCHEMA }) {
  const out = await callGemini({ system, user, schema: geminiSchema, model: geminiModel(), signal, parse: false });
  return { text: out.text, usage: out.usage, model: out.model };
}

module.exports = { name: 'gemini', complete, geminiModel };
