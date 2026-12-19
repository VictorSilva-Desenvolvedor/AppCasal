// UC1–UC4: `interpret` devolve a mesma forma com qualquer fornecedor. A rede do
// Gemini e a biblioteca da Anthropic são trocadas por respostas de mentira.
const mockCreate = jest.fn();
const mockAnthropicCtor = jest.fn();
jest.mock('@anthropic-ai/sdk', () => {
  const ctor = jest.fn().mockImplementation((opts) => {
    mockAnthropicCtor(opts);
    return { messages: { create: mockCreate } };
  });
  return { __esModule: true, default: ctor, Anthropic: ctor };
});

const { interpret } = require('../../../../src/services/bot/interpret');
const { JSON_SCHEMA } = require('../../../../src/services/bot/responseFormat');
const scenario = require('../../../../evals/scenario');

const realFetch = global.fetch;
const saved = {};
const KEYS = ['GEMINI_API_KEY', 'ANTHROPIC_API_KEY', 'BOT_AI_PROVIDER', 'BOT_CLAUDE_MODEL', 'BOT_GEMINI_MODEL', 'BOT_GEMINI_FALLBACK_MODEL'];

const context = { ...scenario, sender: 'victor', pending: null };

const goodResult = {
  decision: 'do',
  actions: [
    {
      type: 'createEvent',
      confidence: 'high',
      title: 'Oftalmo',
      date: '2026-12-22',
      time: '09:00',
      recurrence: 'none',
      daysOfWeek: null,
      category: null,
      onlyFor: null,
      taskKind: null,
      period: null,
      owner: null,
      itemId: null,
      person: null,
      day: null,
      quantity: null,
      amount: null,
      description: null,
      paidBy: null,
      mediaType: null,
      emotion: null,
      intensity: null,
    },
  ],
  question: null,
  missing: [],
  reply: null,
};

const expectedCommon = {
  decision: 'do',
  actions: [{ type: 'createEvent', confidence: 'high', title: 'Oftalmo', date: '2026-12-22', time: '09:00', recurrence: 'none' }],
  question: null,
  missing: [],
  reply: null,
};

function geminiReply(text, extra = {}) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text }] } }],
      usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 80 },
      modelVersion: 'gemini-x-001',
      ...extra,
    }),
    text: async () => '',
  };
}

function claudeReply(text, extra = {}) {
  return {
    id: 'msg_1',
    model: 'claude-haiku-4-5',
    stop_reason: 'end_turn',
    content: [{ type: 'text', text }],
    usage: { input_tokens: 1500, output_tokens: 90 },
    ...extra,
  };
}

beforeAll(() => {
  for (const k of KEYS) saved[k] = process.env[k];
});

beforeEach(() => {
  for (const k of KEYS) delete process.env[k];
  global.fetch = jest.fn();
  mockCreate.mockReset();
  mockAnthropicCtor.mockReset();
});

afterAll(() => {
  global.fetch = realFetch;
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe('Gemini', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'chave-gemini';
  });

  test('UC1: a resposta vira a forma comum, com tokens, tempo e fornecedor', async () => {
    global.fetch.mockResolvedValue(geminiReply(JSON.stringify(goodResult)));
    const out = await interpret({ message: 'oftalmo dia 22 às 9h', context, provider: 'gemini' });

    expect(out).toMatchObject(expectedCommon);
    expect(out.provider).toBe('gemini');
    expect(out.model).toBe('gemini-x-001');
    expect(out.usage).toEqual({ inputTokens: 1200, outputTokens: 80 });
    expect(typeof out.ms).toBe('number');
    expect(out.raw).toBe(JSON.stringify(goodResult));

    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.systemInstruction.parts[0].text).toMatch(/robô do app de calendário/);
    expect(body.contents[0].parts[0].text).toMatch(/oftalmo dia 22 às 9h/);
    expect(body.generationConfig.responseSchema.properties.decision.enum).toContain('ask');
  });

  test('o modelo do Gemini vem de BOT_GEMINI_MODEL', async () => {
    process.env.BOT_GEMINI_MODEL = 'gemini-fixo-002';
    global.fetch.mockResolvedValue(geminiReply(JSON.stringify(goodResult)));
    await interpret({ message: 'x', context, provider: 'gemini' });
    expect(global.fetch.mock.calls[0][0]).toContain('/models/gemini-fixo-002:generateContent');
  });

  test('BOT_AI_PROVIDER escolhe o fornecedor padrão', async () => {
    process.env.BOT_AI_PROVIDER = 'gemini';
    global.fetch.mockResolvedValue(geminiReply(JSON.stringify(goodResult)));
    const out = await interpret({ message: 'x', context });
    expect(out.provider).toBe('gemini');
  });

  test.each([
    ['texto que não é JSON', 'claro! vou marcar'],
    ['tipo desconhecido', JSON.stringify({ ...goodResult, actions: [{ ...goodResult.actions[0], type: 'createParty' }] })],
    ['hora fora do formato', JSON.stringify({ ...goodResult, actions: [{ ...goodResult.actions[0], time: '9h' }] })],
    ['data fora do formato', JSON.stringify({ ...goodResult, actions: [{ ...goodResult.actions[0], date: '22/12' }] })],
    ['decisão desconhecida', JSON.stringify({ ...goodResult, decision: 'maybe' })],
  ])('UC3: %s vira AI_BAD_RESPONSE, sem item inventado', async (_label, text) => {
    global.fetch.mockResolvedValue(geminiReply(text));
    const err = await interpret({ message: 'x', context, provider: 'gemini', fallback: false }).catch((e) => e);
    expect(err.code).toBe('AI_BAD_RESPONSE');
    expect(err.provider).toBe('gemini');
    expect(err.raw).toBe(text);
    expect(err.usage).toEqual({ inputTokens: 1200, outputTokens: 80 });
  });

  test('UC4: sem chave, AI_NOT_CONFIGURED e nenhuma chamada', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(interpret({ message: 'x', context, provider: 'gemini' })).rejects.toMatchObject({
      code: 'AI_NOT_CONFIGURED',
    });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('erro da rede passa adiante com o fornecedor e o tempo', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 429, text: async () => 'quota' });
    const err = await interpret({ message: 'x', context, provider: 'gemini' }).catch((e) => e);
    expect(err.message).toBe('Gemini respondeu 429: quota');
    expect(err.provider).toBe('gemini');
    expect(typeof err.ms).toBe('number');
  });
});

describe('Gemini: modelo padrão e reserva', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'chave-gemini';
  });

  const lowResult = {
    ...goodResult,
    actions: [{ ...goodResult.actions[0], confidence: 'low' }],
  };

  function modelOf(call) {
    return call[0].match(/models\/([^:]+):/)[1];
  }

  test('sem BOT_GEMINI_MODEL, usa o gemini-3.5-flash-lite', async () => {
    global.fetch.mockResolvedValue(geminiReply(JSON.stringify(goodResult)));
    await interpret({ message: 'x', context, provider: 'gemini' });
    expect(modelOf(global.fetch.mock.calls[0])).toBe('gemini-3.5-flash-lite');
  });

  test('503 (modelo sobrecarregado): tenta de novo no mesmo modelo, até 2 vezes', async () => {
    const busy = { ok: false, status: 503, text: async () => 'high demand' };
    global.fetch
      .mockResolvedValueOnce(busy)
      .mockResolvedValueOnce(busy)
      .mockResolvedValueOnce(geminiReply(JSON.stringify(goodResult)));
    const out = await interpret({ message: 'x', context, provider: 'gemini', fallback: false, retryDelaysMs: [0, 0] });
    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(out).toMatchObject(expectedCommon);
  });

  test('503 três vezes seguidas: o erro sai com o status', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 503, text: async () => 'high demand' });
    const err = await interpret({ message: 'x', context, provider: 'gemini', fallback: false, retryDelaysMs: [0, 0] }).catch((e) => e);
    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(err.status).toBe(503);
  });

  test('outros erros da rede não repetem', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 400, text: async () => 'bad' });
    await interpret({ message: 'x', context, provider: 'gemini', fallback: false, retryDelaysMs: [0, 0] }).catch(() => {});
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('resposta boa: sem reserva', async () => {
    global.fetch.mockResolvedValue(geminiReply(JSON.stringify(goodResult)));
    const out = await interpret({ message: 'x', context, provider: 'gemini', fallback: true });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(out.fallbackUsed).toBe(false);
  });

  test('resposta inválida: tenta de novo no modelo de reserva e soma tokens e tempo', async () => {
    global.fetch
      .mockResolvedValueOnce(geminiReply('não é json'))
      .mockResolvedValueOnce(geminiReply(JSON.stringify(goodResult), { modelVersion: 'gemini-3.8-flash' }));
    const out = await interpret({ message: 'x', context, provider: 'gemini', fallback: true });

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(modelOf(global.fetch.mock.calls[1])).toBe('gemini-3.8-flash');
    expect(out).toMatchObject(expectedCommon);
    expect(out).toMatchObject({ fallbackUsed: true, model: 'gemini-3.8-flash' });
    expect(out.usage).toEqual({ inputTokens: 2400, outputTokens: 160 });
    expect(out.attempts).toHaveLength(2);
    expect(out.attempts[0]).toMatchObject({ model: 'gemini-x-001', error: 'AI_BAD_RESPONSE' });
  });

  test('confiança baixa: tenta de novo no modelo de reserva', async () => {
    global.fetch
      .mockResolvedValueOnce(geminiReply(JSON.stringify(lowResult)))
      .mockResolvedValueOnce(geminiReply(JSON.stringify(goodResult), { modelVersion: 'gemini-3.8-flash' }));
    const out = await interpret({ message: 'x', context, provider: 'gemini', fallback: true });
    expect(out.fallbackUsed).toBe(true);
    expect(out.actions[0].confidence).toBe('high');
  });

  test('confiança baixa e a reserva falha: fica a primeira resposta', async () => {
    global.fetch
      .mockResolvedValueOnce(geminiReply(JSON.stringify(lowResult)))
      .mockResolvedValueOnce({ ok: false, status: 429, text: async () => 'cota' });
    const out = await interpret({ message: 'x', context, provider: 'gemini', fallback: true });
    expect(out.fallbackUsed).toBe(false);
    expect(out.actions[0].confidence).toBe('low');
    expect(out.attempts[1]).toMatchObject({ model: 'gemini-3.8-flash', error: 'Gemini respondeu 429: cota' });
  });

  test('inválida e a reserva também: o erro da primeira sai', async () => {
    global.fetch
      .mockResolvedValueOnce(geminiReply('não é json'))
      .mockResolvedValueOnce(geminiReply('também não'));
    const err = await interpret({ message: 'x', context, provider: 'gemini', fallback: true }).catch((e) => e);
    expect(err.code).toBe('AI_BAD_RESPONSE');
    expect(err.raw).toBe('não é json');
  });

  test('BOT_GEMINI_FALLBACK_MODEL=off desliga a reserva', async () => {
    process.env.BOT_GEMINI_FALLBACK_MODEL = 'off';
    global.fetch.mockResolvedValue(geminiReply('não é json'));
    await expect(interpret({ message: 'x', context, provider: 'gemini', fallback: true })).rejects.toMatchObject({
      code: 'AI_BAD_RESPONSE',
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('a reserva está ligada por padrão, e não vale para o Claude', async () => {
    global.fetch
      .mockResolvedValueOnce(geminiReply('não é json'))
      .mockResolvedValueOnce(geminiReply(JSON.stringify(goodResult)));
    const out = await interpret({ message: 'x', context, provider: 'gemini' });
    expect(out.fallbackUsed).toBe(true);
  });
});

describe('Claude Haiku', () => {
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = 'chave-anthropic';
  });

  test('UC2: a resposta vira a mesma forma comum', async () => {
    mockCreate.mockResolvedValue(claudeReply(JSON.stringify(goodResult)));
    const out = await interpret({ message: 'oftalmo dia 22 às 9h', context, provider: 'claude' });

    expect(out).toMatchObject(expectedCommon);
    expect(out.provider).toBe('claude');
    expect(out.model).toBe('claude-haiku-4-5');
    expect(out.usage).toEqual({ inputTokens: 1500, outputTokens: 90 });
    expect(typeof out.ms).toBe('number');

    expect(mockAnthropicCtor).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'chave-anthropic' }));
    const [params, options] = mockCreate.mock.calls[0];
    expect(params.model).toBe('claude-haiku-4-5');
    expect(params.system).toMatch(/robô do app de calendário/);
    expect(params.messages).toEqual([{ role: 'user', content: expect.stringContaining('oftalmo dia 22 às 9h') }]);
    expect(params.output_config).toEqual({ format: { type: 'json_schema', schema: JSON_SCHEMA } });
    expect(params.max_tokens).toBeGreaterThan(0);
    expect(params).not.toHaveProperty('temperature');
    expect(options.signal).toBeDefined();
  });

  test('o modelo vem de BOT_CLAUDE_MODEL', async () => {
    process.env.BOT_CLAUDE_MODEL = 'claude-outro';
    mockCreate.mockResolvedValue(claudeReply(JSON.stringify(goodResult), { model: 'claude-outro' }));
    const out = await interpret({ message: 'x', context, provider: 'claude' });
    expect(mockCreate.mock.calls[0][0].model).toBe('claude-outro');
    expect(out.model).toBe('claude-outro');
  });

  test.each([
    ['texto que não é JSON', claudeReply('Claro! Vou marcar.')],
    ['tipo desconhecido', claudeReply(JSON.stringify({ ...goodResult, actions: [{ ...goodResult.actions[0], type: 'x' }] }))],
    ['hora fora do formato', claudeReply(JSON.stringify({ ...goodResult, actions: [{ ...goodResult.actions[0], time: '25:00' }] }))],
    ['resposta cortada', claudeReply('{"decision":"do","act', { stop_reason: 'max_tokens' })],
    ['recusa', claudeReply('', { stop_reason: 'refusal', content: [] })],
  ])('UC3: %s vira AI_BAD_RESPONSE', async (_label, reply) => {
    mockCreate.mockResolvedValue(reply);
    const err = await interpret({ message: 'x', context, provider: 'claude' }).catch((e) => e);
    expect(err.code).toBe('AI_BAD_RESPONSE');
    expect(err.provider).toBe('claude');
    expect(err.usage).toEqual({ inputTokens: 1500, outputTokens: 90 });
  });

  test('UC4: sem chave, AI_NOT_CONFIGURED e nenhuma chamada', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    await expect(interpret({ message: 'x', context, provider: 'claude' })).rejects.toMatchObject({
      code: 'AI_NOT_CONFIGURED',
    });
    expect(mockCreate).not.toHaveBeenCalled();
  });
});

describe('conferência contra o contexto', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'chave-gemini';
  });

  const blank = goodResult.actions[0];
  function withAction(fields) {
    return JSON.stringify({ ...goodResult, actions: [{ ...blank, title: null, date: null, time: null, recurrence: null, ...fields }] });
  }

  test.each([
    ['tarefa marcada como hábito', { type: 'checkinHabit', itemId: 'T4', person: 'victor', day: '2026-12-17' }],
    ['hábito que não existe', { type: 'checkinHabit', itemId: 'H9', person: 'victor', day: '2026-12-17' }],
    ['hábito em dia futuro', { type: 'checkinHabit', itemId: 'H1', person: 'victor', day: '2026-12-18' }],
    ['concluir um hábito como tarefa', { type: 'completeTask', itemId: 'H1' }],
    ['apagar compromisso que não existe', { type: 'deleteEvent', itemId: 'C9' }],
    ['pessoa de fora do casal', { type: 'checkinHabit', itemId: 'H1', person: 'ana', day: '2026-12-17' }],
    ['responder pergunta que não existe', { type: 'answerPending', itemId: 'Q1' }],
  ])('%s vira AI_BAD_RESPONSE', async (_label, fields) => {
    global.fetch.mockResolvedValue(geminiReply(withAction(fields)));
    const err = await interpret({ message: 'x', context, provider: 'gemini', fallback: false }).catch((e) => e);
    expect(err.code).toBe('AI_BAD_RESPONSE');
  });

  test('item, pessoa e dia válidos passam', async () => {
    global.fetch.mockResolvedValue(geminiReply(withAction({ type: 'checkinHabit', itemId: 'H2', person: 'maria', day: '2026-12-16', quantity: 2 })));
    const out = await interpret({ message: 'x', context, provider: 'gemini', fallback: false });
    expect(out.actions[0]).toMatchObject({ itemId: 'H2', person: 'maria' });
  });

  test('resposta à pergunta em aberto da própria pessoa passa', async () => {
    const pending = { id: 'Q1', from: 'victor', question: '?', draft: { type: 'createEvent', title: 'X' } };
    global.fetch.mockResolvedValue(geminiReply(withAction({ type: 'answerPending', itemId: 'Q1' })));
    const out = await interpret({ message: 'sim', context: { ...context, pending }, provider: 'gemini', fallback: false });
    expect(out.actions[0].type).toBe('answerPending');
  });
});

describe('dono do hábito ou da rotina nova pelo jeito de falar', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'chave-gemini';
  });

  const blank = goodResult.actions[0];
  function withAction(fields) {
    return JSON.stringify({ ...goodResult, actions: [{ ...blank, title: null, date: null, time: null, recurrence: null, ...fields }] });
  }
  const habit = { type: 'createHabit', title: 'Beber água', owner: 'casal' };
  const routine = { type: 'createRoutine', title: 'Academia', time: '07:00', daysOfWeek: [1, 3, 5], owner: 'casal' };

  async function ownerOf(message, sender, fields) {
    global.fetch.mockResolvedValue(geminiReply(withAction(fields)));
    const out = await interpret({ message, context: { ...context, sender }, provider: 'gemini', fallback: false });
    return out.actions[0].owner;
  }

  test.each([
    ['quero beber 2 litros de agua todo dia', 'maria', habit],
    ['vou começar a meditar todo dia', 'victor', { ...habit, title: 'Meditar' }],
    ['preciso ler 10 páginas por dia', 'maria', { ...habit, title: 'Ler' }],
    ['quero ir na academia seg, qua e sex às 7h', 'maria', routine],
  ])('"%s" (de %s): fica com quem mandou, mesmo que a IA diga casal', async (message, sender, fields) => {
    expect(await ownerOf(message, sender, fields)).toBe(sender);
  });

  test.each([
    ['a gente quer beber 2 litros de agua todo dia', 'maria', habit],
    ['eu e a Clara queremos beber 2 litros de agua todo dia', 'victor', habit],
    ['nós queremos meditar todo dia', 'victor', { ...habit, title: 'Meditar' }],
    ['nós dois vamos na academia seg/qua/sex às 7h', 'maria', routine],
    ['quero que eu e o Paulo bebamos 2 litros de agua', 'maria', habit],
  ])('"%s" (de %s): continua do casal', async (message, sender, fields) => {
    expect(await ownerOf(message, sender, fields)).toBe('casal');
  });

  test('dono de uma pessoa dito pela IA não muda', async () => {
    expect(await ownerOf('quero beber 2 litros de agua todo dia', 'maria', { ...habit, owner: 'victor' })).toBe('victor');
  });
});

test('fornecedor desconhecido', async () => {
  await expect(interpret({ message: 'x', context, provider: 'outro' })).rejects.toMatchObject({
    code: 'AI_UNKNOWN_PROVIDER',
  });
});
