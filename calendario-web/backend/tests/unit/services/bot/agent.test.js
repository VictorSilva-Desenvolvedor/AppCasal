// robo-autonomo: o laço da IA em passos, as ferramentas de leitura (parte
// pura), o formato com consultas e memória, e a conferência dos números.
const { runAgent, MAX_CALLS } = require('../../../../src/services/bot/agent');
const { makeToolRunner, resolvePerson } = require('../../../../src/services/bot/tools');
const { present, rangeOf } = require('../../../../src/services/bot/tools/present');
const { parseResult, AGENT_GEMINI_SCHEMA, AGENT_JSON_SCHEMA, GEMINI_SCHEMA } = require('../../../../src/services/bot/responseFormat');
const { unbackedNumbers } = require('../../../../src/services/bot/numbers');
const { buildPrompt, SYSTEM, AGENT_SYSTEM } = require('../../../../src/services/bot/instructions');
const scenario = require('../../../../evals/scenario');
const data = require('../../../../evals/scenarioData');
const conversations = require('../../../../evals/conversations');
const phrases = require('../../../../evals/phrases');

function ai(partial) {
  return { decision: 'do', actions: [], question: null, missing: [], reply: null, lookups: [], remember: [], attempts: [{}], ...partial };
}

function context(extra = {}) {
  return { ...scenario, sender: 'victor', pending: null, audience: 'app', conversation: [], burst: [], quoted: null, memory: [], ...extra };
}

describe('o laço (runAgent)', () => {
  test('sem consulta: uma chamada só', async () => {
    const interpretFn = jest.fn(async () => ai({ decision: 'chat', reply: 'Oi!' }));
    const out = await runAgent({ message: 'oi', context: context(), interpretFn, runLookup: jest.fn() });
    expect(out.calls).toBe(1);
    expect(out.ai.reply).toBe('Oi!');
    expect(interpretFn).toHaveBeenCalledTimes(1);
  });

  test('consulta e depois decide, vendo o resultado no passo seguinte', async () => {
    const seen = [];
    const interpretFn = jest.fn(async ({ context: ctx }) => {
      seen.push(ctx.agent.results.map((r) => r.text));
      if (!ctx.agent.results.length) return ai({ decision: 'lookup', lookups: [{ tool: 'finance', person: 'maria' }] });
      return ai({ decision: 'chat', reply: 'Gastou R$ 95,10.' });
    });
    const runLookup = jest.fn(async () => 'Consulta finance: 1 item.');
    const out = await runAgent({ message: 'quanto?', context: context(), interpretFn, runLookup });
    expect(out.calls).toBe(2);
    expect(runLookup).toHaveBeenCalledWith({ tool: 'finance', person: 'maria' });
    expect(seen).toEqual([[], ['Consulta finance: 1 item.']]);
    expect(out.lookups).toHaveLength(1);
  });

  test('nunca passa de 6 chamadas; no último passo a IA é avisada', async () => {
    let n = 0;
    const lastFlags = [];
    const interpretFn = jest.fn(async ({ context: ctx }) => {
      n += 1;
      lastFlags.push(ctx.agent.lastStep);
      return ai({ decision: 'lookup', lookups: [{ tool: 'events', text: `x${n}` }] });
    });
    const out = await runAgent({ message: 'x', context: context(), interpretFn, runLookup: async () => 'ok' });
    expect(interpretFn).toHaveBeenCalledTimes(MAX_CALLS);
    expect(MAX_CALLS).toBe(6);
    expect(lastFlags[MAX_CALLS - 1]).toBe(true);
    expect(lastFlags.slice(0, MAX_CALLS - 1).every((f) => f === false)).toBe(true);
    expect(out).toMatchObject({ exhausted: true, calls: 6 });
    expect(out.ai.decision).toBe('ignore');
  });

  test('a tentativa na reserva conta como chamada', async () => {
    const interpretFn = jest.fn(async () => ai({ decision: 'lookup', lookups: [{ tool: 'tasks', text: String(Math.random()) }], attempts: [{}, {}] }));
    const out = await runAgent({ message: 'x', context: context(), interpretFn, runLookup: async () => 'ok' });
    expect(interpretFn).toHaveBeenCalledTimes(3);
    expect(out.calls).toBe(6);
  });

  test('pedir de novo só a mesma consulta para o laço sem agir', async () => {
    const interpretFn = jest.fn(async () => ai({ decision: 'lookup', lookups: [{ tool: 'tasks' }] }));
    const out = await runAgent({ message: 'x', context: context(), interpretFn, runLookup: async () => 'ok' });
    expect(interpretFn).toHaveBeenCalledTimes(2);
    expect(out.exhausted).toBe(true);
  });
});

describe('ferramentas de leitura (parte pura)', () => {
  const env = (extra = {}) => ({ today: '2026-12-17', sender: 'victor', people: { victor: 'Victor', maria: 'Maria' }, audience: 'app', hideValues: false, ...extra });

  test('finanças: filtro por pessoa e categoria, com totais saídos das linhas', () => {
    const text = present('finance', data.finance, { person: 'maria', category: 'mercado' }, env());
    expect(text).toContain('"Mercado" R$ 95,10');
    expect(text).toContain('"Padaria" R$ 21,50');
    expect(text).not.toContain('Uber');
    expect(text).toContain('gastos R$ 116,60');
    expect(text).not.toContain('Restaurante'); // novembro, fora do mês
  });

  test('finanças no grupo com valores escondidos: nenhum valor', () => {
    const text = present('finance', data.finance, {}, env({ audience: 'group', hideValues: true }));
    expect(text).not.toMatch(/R\$/);
    expect(text).toContain('valores ficam escondidos');
  });

  test('no grupo, tarefas e emoções do par ficam de fora', () => {
    const tasks = [
      { title: 'Minha', kind: 'unica', period: 'dia-todo', owner: 'victor' },
      { title: 'Dela', kind: 'unica', period: 'dia-todo', owner: 'maria' },
    ];
    const t = present('tasks', tasks, {}, env({ audience: 'group' }));
    expect(t).toContain('Minha');
    expect(t).not.toContain('Dela');
    const e = present('emotions', data.emotions, {}, env({ audience: 'group' }));
    expect(e).toContain('ansioso');
    expect(e).not.toContain('cansado');
    expect(present('emotions', data.emotions, {}, env())).toContain('cansado');
  });

  test('hábitos: do que mais faltou para o que menos', () => {
    const text = present('habits', data.habits, { person: 'victor' }, env());
    const lines = text.split('\n').filter((l) => l.startsWith('- '));
    expect(lines[0]).toContain('H3 "Academia"');
    expect(lines[0]).toContain('feito em 9 de 30');
  });

  test('período padrão de cada ferramenta e datas soltas', () => {
    expect(rangeOf('finance', {}, '2026-12-17')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(rangeOf('finance', { from: '2026-11-01' }, '2026-12-17')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(rangeOf('habits', {}, '2026-12-17')).toEqual({ from: '2026-11-18', to: '2026-12-17' });
  });

  test('o item achado ganha id curto e entra no contexto', async () => {
    const ctx = context();
    const run = makeToolRunner({ context: ctx, loadRows: async () => data.finance });
    const text = await run({ tool: 'finance', text: 'salario', kind: 'receita' });
    expect(text).toMatch(/G3 2026-12-05 ganho "Salário"/);
    expect(ctx.expenses.find((e) => e.id === 'G3')).toMatchObject({ label: 'Salário', found: true });
  });

  test('a pessoa pode vir pelo nome ou apelido', () => {
    expect(resolvePerson('Clara', scenario.couple)).toBe('maria');
    expect(resolvePerson('Victor Paulo', scenario.couple)).toBe('victor');
    expect(resolvePerson('fulano', scenario.couple)).toBeNull();
  });
});

describe('formato do modo agente', () => {
  test('aceita lookup, chat, undoMessage, review e remember; o formato antigo não', () => {
    const raw = JSON.stringify({
      decision: 'do',
      lookups: [],
      actions: [{ type: 'undoMessage', confidence: 'high', itemId: 'M1', review: null }, { type: 'createTask', confidence: 'high', title: 'X', review: true }],
      question: null,
      missing: [],
      reply: null,
      remember: ['"Palhaço" é o Victor'],
    });
    const out = parseResult(raw, { agent: true });
    expect(out.actions[0]).toEqual({ type: 'undoMessage', confidence: 'high', itemId: 'M1' });
    expect(out.actions[1].review).toBe(true);
    expect(out.remember).toEqual(['"Palhaço" é o Victor']);
    expect(() => parseResult(raw)).toThrow(/tipo de ação desconhecido/);
    expect(() => parseResult(JSON.stringify({ decision: 'chat', actions: [] }))).toThrow(/decisão desconhecida/);
  });

  test('lookup sem consulta é resposta fora do formato; filtro inválido some', () => {
    expect(() => parseResult(JSON.stringify({ decision: 'lookup', actions: [], lookups: [] }), { agent: true })).toThrow();
    const out = parseResult(JSON.stringify({ decision: 'lookup', lookups: [{ tool: 'finance', from: 'ontem', person: 'maria' }, { tool: 'nada' }] }), { agent: true });
    expect(out.lookups).toEqual([{ tool: 'finance', person: 'maria' }]);
  });

  test('os esquemas do modo agente têm consultas e memória; o antigo não muda', () => {
    expect(AGENT_GEMINI_SCHEMA.required).toEqual(['decision', 'lookups', 'actions', 'question', 'missing', 'reply', 'remember']);
    expect(AGENT_GEMINI_SCHEMA.properties.decision.enum).toEqual(expect.arrayContaining(['lookup', 'chat']));
    expect(AGENT_JSON_SCHEMA.properties.actions.items.properties.type.enum).toContain('undoMessage');
    expect(GEMINI_SCHEMA.properties.decision.enum).not.toContain('lookup');
  });

  test('o prompt do modo agente traz conversa, marcada, seguidas, memória e consultas', () => {
    const ctx = context({
      agent: { step: 2, maxCalls: 6, lastStep: false, results: [{ text: 'Consulta finance: 0 itens.' }] },
      conversation: [
        { id: 'M1', who: 'maria', at: 'hoje 09:50', text: 'freela 300', reply: 'Lancei Freela.', outcome: 'done', actions: [{ id: 'A1', kind: 'createFinanceEntry', title: 'Freela', item: 'G3' }] },
        { id: 'M2', who: 'victor', at: 'hoje 09:59', text: 'lança um gasto', outcome: 'not_understood', actions: [] },
      ],
      burst: ['M2'],
      quoted: { id: 'M1', who: 'maria', at: 'hoje 09:50', text: 'freela 300', part: 'bot', actions: [] },
      memory: [{ id: 'N1', text: '"Palhaço" é o Victor.' }],
    });
    const { system, user } = buildPrompt('era ganho', ctx);
    expect(system).toBe(AGENT_SYSTEM);
    expect(system).toContain('MODO AGENTE');
    expect(user).toContain('- M1 [hoje 09:50] Maria: "freela 300"');
    expect(user).toContain('ações: A1 createFinanceEntry "Freela" (G3)');
    expect(user).toContain('robô: não respondeu (não entendeu)');
    expect(user).toContain('Mensagens seguidas de Victor (leia junto com a atual): M2.');
    expect(user).toContain('Mensagem marcada (a resposta do robô a ela)');
    expect(user).toContain('- "Palhaço" é o Victor.');
    expect(user).toContain('Resultados das consultas:\nConsulta finance: 0 itens.');
    expect(user).toContain('Passo 2 de 6');
    expect(buildPrompt('x', { ...scenario, sender: 'victor', pending: null }).system).toBe(SYSTEM);
  });

  test('as instruções do modo agente não copiam nenhuma frase de teste nem de conversa', () => {
    const lower = AGENT_SYSTEM.toLowerCase();
    const texts = [...phrases.map((p) => p.text), ...conversations.map((c) => c.text)];
    for (const text of texts) {
      // Uma palavra só ("padaria", "Osh") pode aparecer em qualquer instrução.
      if (text.length < 6 || !/\s/.test(text.trim())) continue;
      expect({ text, copied: lower.includes(text.toLowerCase()) }).toEqual({ text, copied: false });
    }
  });
});

describe('números da resposta escrita', () => {
  test('número que está nos dados passa, em qualquer jeito de escrever', () => {
    expect(unbackedNumbers('A Clara gastou R$ 116,60 com mercado.', ['gastos R$ 116,60'])).toEqual([]);
    expect(unbackedNumbers('Foram 2450 reais.', ['valor 2.450,00'])).toEqual([]);
    expect(unbackedNumbers('Dia 17/12, às 10h.', [])).toEqual([]);
  });

  test('número inventado é apontado', () => {
    expect(unbackedNumbers('Gastou R$ 300,00.', ['gastos R$ 116,60'])).toEqual(['300,00']);
    expect(unbackedNumbers('Uns 1.200 no mês.', ['nada'])).toEqual(['1.200']);
  });

  test('a diferença ou a soma de dois valores dos dados passa (comparação)', () => {
    const sources = ['Saldo: R$ 1.150,00', 'Saldo: R$ 500,00'];
    expect(unbackedNumbers('O saldo de janeiro é R$ 650,00 maior.', sources)).toEqual([]);
    expect(unbackedNumbers('Juntos dão R$ 1.650,00.', sources)).toEqual([]);
    expect(unbackedNumbers('A diferença é R$ 640,00.', sources)).toEqual(['640,00']);
  });
});
