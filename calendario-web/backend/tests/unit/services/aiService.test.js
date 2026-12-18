// UC7: fotografia do comportamento das duas funções de IA de hoje. A rede é
// trocada por uma resposta de mentira; nenhuma IA de verdade é chamada.
const { generateTaskDraft, summarizeGameSynopsis } = require('../../../src/services/aiService');

const realFetch = global.fetch;
const originalKey = process.env.GEMINI_API_KEY;

function geminiReply(obj, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }),
    text: async () => 'corpo do erro',
  };
}

beforeEach(() => {
  process.env.GEMINI_API_KEY = 'chave-de-teste';
  global.fetch = jest.fn();
});

afterAll(() => {
  global.fetch = realFetch;
  if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalKey;
});

describe('generateTaskDraft', () => {
  test('devolve título e descrição da resposta', async () => {
    global.fetch.mockResolvedValue(geminiReply({ title: 'T', description: 'D', extra: 1 }));
    await expect(generateTaskDraft('ideia')).resolves.toEqual({ title: 'T', description: 'D' });

    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=chave-de-teste'
    );
    expect(options.method).toBe('POST');
    const body = JSON.parse(options.body);
    expect(body.contents[0].parts[0].text).toBe('Ideia do usuário: "ideia"');
    expect(body.systemInstruction.parts[0].text).toMatch(/kanban/);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.generationConfig.responseSchema.required).toEqual(['title', 'description']);
  });

  test('sem chave: AI_NOT_CONFIGURED e nenhuma chamada', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(generateTaskDraft('x')).rejects.toMatchObject({ code: 'AI_NOT_CONFIGURED' });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('resposta não ok vira erro com o status e o corpo', async () => {
    global.fetch.mockResolvedValue(geminiReply({}, { ok: false, status: 429 }));
    await expect(generateTaskDraft('x')).rejects.toThrow('Gemini respondeu 429: corpo do erro');
  });

  test('resposta vazia', async () => {
    global.fetch.mockResolvedValue({ ok: true, json: async () => ({ candidates: [] }) });
    await expect(generateTaskDraft('x')).rejects.toThrow('Resposta da IA veio vazia');
  });

  test('faltando campo', async () => {
    global.fetch.mockResolvedValue(geminiReply({ title: 'T' }));
    await expect(generateTaskDraft('x')).rejects.toThrow('Resposta da IA sem título ou descrição');
  });
});

describe('summarizeGameSynopsis', () => {
  test('devolve a sinopse', async () => {
    global.fetch.mockResolvedValue(geminiReply({ synopsis: 'Resumo' }));
    await expect(summarizeGameSynopsis('desc')).resolves.toBe('Resumo');
    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.contents[0].parts[0].text).toBe('Descrição original: "desc"');
    expect(body.systemInstruction.parts[0].text).toMatch(/200 caracteres/);
    expect(body.generationConfig.responseSchema.required).toEqual(['synopsis']);
  });

  test('sem chave: AI_NOT_CONFIGURED', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(summarizeGameSynopsis('x')).rejects.toMatchObject({ code: 'AI_NOT_CONFIGURED' });
  });

  test('resposta não ok', async () => {
    global.fetch.mockResolvedValue(geminiReply({}, { ok: false, status: 500 }));
    await expect(summarizeGameSynopsis('x')).rejects.toThrow('Gemini respondeu 500: corpo do erro');
  });

  test('resposta vazia', async () => {
    global.fetch.mockResolvedValue({ ok: true, json: async () => ({}) });
    await expect(summarizeGameSynopsis('x')).rejects.toThrow('Resposta da IA veio vazia');
  });

  test('sem sinopse', async () => {
    global.fetch.mockResolvedValue(geminiReply({ other: 1 }));
    await expect(summarizeGameSynopsis('x')).rejects.toThrow('Resposta da IA sem sinopse');
  });
});
