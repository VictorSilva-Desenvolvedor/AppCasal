// Instruções e formato da resposta da escrita (texto-por-ia, UC6): mudam com
// o tom; momento delicado pedido em brincalhão sai carinhoso.
const { buildWritePrompt, parseWriteResponse, toneFor, TONES, DEFAULT_TONE, GEMINI_WRITE_SCHEMA, JSON_WRITE_SCHEMA } = require('../../../../../src/services/notify/text/prompt');

const context = {
  person: 'Victor',
  partner: 'Maria',
  moment: { weekday: 'sexta', part: 'tarde' },
  today: { tasksDone: 1, tasksTotal: 2, habitsDone: [], habitsPending: ['Academia'] },
  partnerToday: { tasksDone: 1, habitsDone: 1 },
  mood: { mine: null, partner: 'cansado' },
  recentLines: ['A Maria já foi. Falta você.'],
};
const notice = { id: 'n1', type: 'B.na-hora', title: 'Hora de Academia', facts: { habit: 'Academia', streak: 12 }, tone: 'direto' };

describe('tom (UC6)', () => {
  test('os três tons existem, com exemplo; o padrão é carinhoso', () => {
    expect(Object.keys(TONES)).toEqual(['direto', 'carinhoso', 'brincalhao']);
    for (const t of Object.values(TONES)) expect(t.example).toBeTruthy();
    expect(DEFAULT_TONE).toBe('carinhoso');
  });

  test('as instruções de cada aviso levam o tom dele', () => {
    const direto = buildWritePrompt({ context, notices: [notice] });
    const brincalhao = buildWritePrompt({ context, notices: [{ ...notice, tone: 'brincalhao' }] });
    expect(direto.user).toContain('"tone":"direto"');
    expect(brincalhao.user).toContain('"tone":"brincalhao"');
    expect(direto.system).toContain(TONES.direto.how);
    expect(direto.system).toContain(TONES.brincalhao.how);
  });

  test('momento delicado em brincalhão vira carinhoso; os outros tons ficam', () => {
    expect(toneFor('brincalhao', true)).toBe('carinhoso');
    expect(toneFor('brincalhao', false)).toBe('brincalhao');
    expect(toneFor('direto', true)).toBe('direto');
    expect(toneFor('qualquer', false)).toBe('carinhoso');
  });
});

describe('instruções e formato', () => {
  test('as regras estão nas instruções e o contexto vai no pedido', () => {
    const { system, user } = buildWritePrompt({ context, notices: [notice] });
    expect(system).toMatch(/90 caracteres/);
    expect(system).toMatch(/um emoji/);
    expect(system).toMatch(/pergunta/i);
    expect(system).toMatch(/só os fatos/i);
    expect(user).toContain('"partner":"Maria"');
    expect(user).toContain('Hora de Academia');
    expect(user).toContain('A Maria já foi. Falta você.');
  });

  test('o formato é o mesmo para os dois fornecedores', () => {
    expect(GEMINI_WRITE_SCHEMA.properties.items.items.properties.options.type).toBe('ARRAY');
    expect(JSON_WRITE_SCHEMA.properties.items.items.properties.options.type).toBe('array');
  });

  test('lê a resposta: até três opções por aviso, só texto', () => {
    const raw = JSON.stringify({ items: [{ id: 'n1', options: ['a', 'b', 'c', 'd'] }, { id: 'n2', options: ['x', 7] }] });
    const lines = parseWriteResponse(raw);
    expect(lines.get('n1')).toEqual(['a', 'b', 'c']);
    expect(lines.get('n2')).toEqual(['x']);
  });

  test('resposta fora do formato é erro AI_BAD_RESPONSE', () => {
    expect(() => parseWriteResponse('não é json')).toThrow(expect.objectContaining({ code: 'AI_BAD_RESPONSE' }));
    expect(() => parseWriteResponse('{"x":1}')).toThrow(expect.objectContaining({ code: 'AI_BAD_RESPONSE' }));
  });
});
