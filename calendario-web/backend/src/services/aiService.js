const GEMINI_MODEL = 'gemini-flash-latest';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

const SYSTEM_INSTRUCTION_SYNOPSIS =
  'Você resume descrições de jogos, originalmente em inglês, para um resumo simples e natural em português do Brasil. ' +
  'Use no máximo 200 caracteres. Não invente informação que não esteja no texto original.';

function notConfigured(keyName) {
  const err = new Error(`${keyName} não configurada`);
  err.code = 'AI_NOT_CONFIGURED';
  return err;
}

// A chamada única ao Gemini, com resposta estruturada. Devolve o objeto lido,
// os tokens informados pelo próprio Gemini e o modelo usado. Usada pela função
// abaixo e pelo fornecedor Gemini do `interpret` (services/bot/).
// Com `parse: false`, devolve só o texto, sem ler o JSON (o `interpret` confere
// a resposta por conta própria).
async function callGemini({ system, user, schema, model = GEMINI_MODEL, signal, parse = true }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw notConfigured('GEMINI_API_KEY');

  const response = await fetch(`${GEMINI_BASE_URL}/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ parts: [{ text: user }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    }),
    signal,
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    const err = new Error(`Gemini respondeu ${response.status}: ${errorBody}`);
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Resposta da IA veio vazia');
  }

  return {
    json: parse ? JSON.parse(text) : undefined,
    text,
    usage: {
      inputTokens: data.usageMetadata?.promptTokenCount ?? null,
      outputTokens: data.usageMetadata?.candidatesTokenCount ?? null,
    },
    model: data.modelVersion || model,
  };
}

async function summarizeGameSynopsis(rawText) {
  const { json: draft } = await callGemini({
    system: SYSTEM_INSTRUCTION_SYNOPSIS,
    user: `Descrição original: "${rawText}"`,
    schema: {
      type: 'OBJECT',
      properties: {
        synopsis: { type: 'STRING' },
      },
      required: ['synopsis'],
    },
  });

  if (!draft.synopsis) {
    throw new Error('Resposta da IA sem sinopse');
  }

  return draft.synopsis;
}

// Transcrição de áudio (robo-no-grupo): o áudio vai inline no generateContent
// do Gemini e volta como texto puro. O arquivo só passa pela memória.
const TRANSCRIBE_PROMPT =
  'Transcreva este áudio em português do Brasil, palavra por palavra, sem comentar nem resumir. ' +
  'Se não houver fala, responda com uma linha vazia.';

async function transcribeAudio({ base64, mimetype, model, signal }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw notConfigured('GEMINI_API_KEY');
  const response = await fetch(`${GEMINI_BASE_URL}/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ inline_data: { mime_type: mimetype, data: base64 } }, { text: TRANSCRIBE_PROMPT }] }],
    }),
    signal,
  });
  if (!response.ok) {
    const err = new Error(`Gemini respondeu ${response.status}`);
    err.status = response.status;
    throw err;
  }
  const data = await response.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  return {
    text,
    usage: {
      inputTokens: data.usageMetadata?.promptTokenCount ?? null,
      outputTokens: data.usageMetadata?.candidatesTokenCount ?? null,
    },
    model: data.modelVersion || model,
  };
}

module.exports = { summarizeGameSynopsis, callGemini, transcribeAudio, notConfigured, GEMINI_MODEL };
