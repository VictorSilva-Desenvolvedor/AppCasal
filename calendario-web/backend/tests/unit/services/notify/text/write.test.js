// A chamada de escrita (texto-por-ia, UC7): as respostas do Gemini e do
// Claude viram a mesma forma; resposta inválida ou fora do prazo vira "sem
// linha", sem erro para quem chamou. Nenhuma chamada de verdade: a rede é
// trocada por uma resposta de mentira.
const gemini = require('../../../../../src/services/bot/providers/gemini');
const claude = require('../../../../../src/services/bot/providers/claude');
const { writeLines, notifyProvider } = require('../../../../../src/services/notify/text/write');

const prompt = { system: 's', user: 'u' };
const good = JSON.stringify({ items: [{ id: 'n1', options: ['Linha um', 'Linha dois'] }] });

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.NOTIFY_AI_PROVIDER;
});

test.each([
  ['gemini', gemini, 'gemini-3.5-flash-lite'],
  ['claude', claude, 'claude-haiku-4-5'],
])('%s devolve a mesma forma', async (provider, impl, model) => {
  const spy = jest.spyOn(impl, 'complete').mockResolvedValue({ text: good, usage: { inputTokens: 900, outputTokens: 60 }, model });
  const out = await writeLines({ prompt, provider });
  expect(out).toMatchObject({ ok: true, provider, model, usage: { inputTokens: 900, outputTokens: 60 } });
  expect(out.lines.get('n1')).toEqual(['Linha um', 'Linha dois']);
  expect(typeof out.ms).toBe('number');
  // Formato próprio da escrita, sem a segunda tentativa em 503 (cada uma gasta cota).
  const args = spy.mock.calls[0][0];
  expect(args.geminiSchema.properties.items).toBeTruthy();
  expect(args.jsonSchema.properties.items).toBeTruthy();
  expect(args.retryDelaysMs).toEqual([]);
});

test('resposta inválida vira "sem linha", com o motivo', async () => {
  jest.spyOn(gemini, 'complete').mockResolvedValue({ text: 'oi', usage: { inputTokens: 10, outputTokens: 1 }, model: 'm' });
  const out = await writeLines({ prompt, provider: 'gemini' });
  expect(out).toMatchObject({ ok: false, error: 'AI_BAD_RESPONSE', usage: { inputTokens: 10, outputTokens: 1 } });
  expect(out.lines.size).toBe(0);
});

test('fora do prazo vira "sem linha"', async () => {
  jest.spyOn(gemini, 'complete').mockImplementation(
    ({ signal }) =>
      new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'TimeoutError' })));
      })
  );
  const out = await writeLines({ prompt, provider: 'gemini', timeoutMs: 50 });
  expect(out).toMatchObject({ ok: false, error: 'timeout' });
});

test('sem chave ou fornecedor desconhecido também não lança', async () => {
  jest.spyOn(gemini, 'complete').mockRejectedValue(Object.assign(new Error('sem chave'), { code: 'AI_NOT_CONFIGURED' }));
  expect(await writeLines({ prompt, provider: 'gemini' })).toMatchObject({ ok: false, error: 'AI_NOT_CONFIGURED' });
  expect(await writeLines({ prompt, provider: 'outro' })).toMatchObject({ ok: false, error: 'AI_UNKNOWN_PROVIDER' });
});

test('o fornecedor dos avisos: NOTIFY_AI_PROVIDER, senão o do robô', () => {
  expect(notifyProvider({ BOT_AI_PROVIDER: 'claude' })).toBe('claude');
  expect(notifyProvider({ NOTIFY_AI_PROVIDER: 'gemini', BOT_AI_PROVIDER: 'claude' })).toBe('gemini');
  expect(notifyProvider({})).toBe('gemini');
});
