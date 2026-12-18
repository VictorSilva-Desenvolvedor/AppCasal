// Fornecedor Claude Haiku do `interpret`, pela biblioteca oficial da Anthropic,
// com o formato de resposta em output_config.format (JSON Schema estrito).
const sdk = require('@anthropic-ai/sdk');
const { notConfigured } = require('../../aiService');
const { JSON_SCHEMA, badResponse } = require('../responseFormat');

const Anthropic = sdk.default || sdk;

const DEFAULT_CLAUDE_MODEL = 'claude-haiku-4-5';
// A resposta tem poucas centenas de tokens; folga para várias ações.
const MAX_TOKENS = 2048;

function claudeModel() {
  return process.env.BOT_CLAUDE_MODEL || DEFAULT_CLAUDE_MODEL;
}

// `jsonSchema` troca o formato (usado na medição dos textos de aviso).
async function complete({ system, user, signal, jsonSchema = JSON_SCHEMA }) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw notConfigured('ANTHROPIC_API_KEY');

  const client = new Anthropic({ apiKey });
  const response = await client.messages.create(
    {
      model: claudeModel(),
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: 'user', content: user }],
      output_config: { format: { type: 'json_schema', schema: jsonSchema } },
    },
    { signal }
  );

  const usage = {
    inputTokens: response.usage?.input_tokens ?? null,
    outputTokens: response.usage?.output_tokens ?? null,
  };
  const text = (response.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
  const model = response.model || claudeModel();

  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
    const err = badResponse(`Claude parou com ${response.stop_reason}`);
    Object.assign(err, { usage, model, raw: text });
    throw err;
  }

  return { text, usage, model };
}

module.exports = { name: 'claude', complete, claudeModel, DEFAULT_CLAUDE_MODEL };
