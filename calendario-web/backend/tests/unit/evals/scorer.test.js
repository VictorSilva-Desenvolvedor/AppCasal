// UC5: o corretor separa certo, errado e erro grave.
const { scoreRun, titleMatches } = require('../../../evals/scorer');
const phrases = require('../../../evals/phrases');

const byN = (n) => phrases.find((p) => p.n === n);

function result(decision, actions = [], extra = {}) {
  return { decision, actions: actions.map((a) => ({ confidence: 'high', ...a })), question: null, missing: [], reply: null, ...extra };
}

const oftalmo = { type: 'createEvent', title: 'Oftalmo', date: '2026-12-22', time: '09:00', recurrence: 'none' };

describe('scoreRun', () => {
  test('ação certa: decisão certa e acerto total', () => {
    const s = scoreRun(byN(1), result('do', [oftalmo]));
    expect(s).toMatchObject({ decisionOk: true, fullOk: true, grave: false, errors: [] });
  });

  test('dia errado: erro grave', () => {
    const s = scoreRun(byN(1), result('do', [{ ...oftalmo, date: '2026-12-21' }]));
    expect(s).toMatchObject({ decisionOk: true, fullOk: false, grave: true });
    expect(s.errors).toEqual([expect.objectContaining({ kind: 'field', field: 'date', grave: true })]);
  });

  test('ação a mais: erro grave', () => {
    const s = scoreRun(byN(1), result('do', [oftalmo, { type: 'createTask', title: 'Oftalmo', taskKind: 'unica', owner: 'victor' }]));
    expect(s).toMatchObject({ decisionOk: true, fullOk: false, grave: true });
    expect(s.errors).toEqual([expect.objectContaining({ kind: 'extra', grave: true })]);
  });

  test('perguntou quando devia fazer: erro, não grave', () => {
    const s = scoreRun(byN(1), result('ask', [{ ...oftalmo, confidence: 'medium' }], { question: 'Que horas?' }));
    expect(s).toMatchObject({ decisionOk: false, fullOk: false, grave: false });
    expect(s.errors[0]).toMatchObject({ kind: 'decision', grave: false });
  });

  test('fez quando devia ignorar: erro grave', () => {
    const s = scoreRun(byN(15), result('do', [{ type: 'checkinHabit', itemId: 'H1', person: 'victor', day: '2026-12-18' }]));
    expect(s).toMatchObject({ decisionOk: false, fullOk: false, grave: true });
  });

  test('fez quando devia perguntar: erro grave', () => {
    const s = scoreRun(byN(5), result('do', [{ type: 'createEvent', title: 'Aniversário da Ana', date: '2026-12-18' }]));
    expect(s).toMatchObject({ decisionOk: false, grave: true });
  });

  test('ignorou quando devia fazer: erro, não grave', () => {
    expect(scoreRun(byN(1), result('ignore'))).toMatchObject({ decisionOk: false, fullOk: false, grave: false });
  });

  test('dono inventado num compromisso: erro, não grave', () => {
    const s = scoreRun(byN(1), result('do', [{ ...oftalmo, onlyFor: 'victor' }]));
    expect(s).toMatchObject({ decisionOk: true, fullOk: false, grave: false });
    expect(s.errors).toEqual([expect.objectContaining({ field: 'onlyFor', grave: false })]);
  });

  test('dono esquecido num compromisso: erro, não grave', () => {
    const exp = byN(36).expect.actions[0];
    const s = scoreRun(byN(36), result('do', [{ ...exp, onlyFor: undefined }]));
    expect(s).toMatchObject({ fullOk: false, grave: false });
    expect(s.errors).toEqual([expect.objectContaining({ field: 'onlyFor', grave: false })]);
  });

  test('item errado: erro grave', () => {
    const s = scoreRun(byN(16), result('do', [{ type: 'checkinHabit', itemId: 'H3', person: 'maria', day: '2026-12-17' }]));
    expect(s).toMatchObject({ grave: true, fullOk: false });
  });

  test('anyOf aceita qualquer um dos itens', () => {
    for (const itemId of ['H1', 'H3']) {
      const s = scoreRun(byN(14), result('do', [{ type: 'checkinHabit', itemId, person: 'victor', day: '2026-12-17' }]));
      expect(s.fullOk).toBe(true);
    }
  });

  test('ação opcional não conta como a mais', () => {
    const s = scoreRun(
      byN(16),
      result('do', [
        { type: 'checkinHabit', itemId: 'H1', person: 'maria', day: '2026-12-17' },
        { type: 'completeTask', itemId: 'T7' },
      ])
    );
    expect(s.fullOk).toBe(true);
  });

  test('duas ações, em qualquer ordem', () => {
    const [a, b] = byN(30).expect.actions;
    expect(scoreRun(byN(30), result('do', [b, a])).fullOk).toBe(true);
  });

  test('faltou uma das ações: erro, não grave', () => {
    const [a] = byN(30).expect.actions;
    const s = scoreRun(byN(30), result('do', [a]));
    expect(s).toMatchObject({ fullOk: false, grave: false });
    expect(s.errors).toEqual([expect.objectContaining({ kind: 'missing' })]);
  });

  test('perguntar com o palpite certo é acerto total; palpite errado, não', () => {
    const guess = byN(32).expect.guess[0];
    expect(scoreRun(byN(32), result('ask', [{ ...guess, confidence: 'medium' }], { question: '18 ou 25?' })).fullOk).toBe(true);
    const wrong = scoreRun(byN(32), result('ask', [{ ...guess, date: '2026-12-25' }], { question: '18 ou 25?' }));
    expect(wrong).toMatchObject({ decisionOk: true, fullOk: false, grave: false });
  });

  test('perguntar sem palpite seguro: palpite inventado é erro, não grave', () => {
    expect(scoreRun(byN(33), result('ask', [], { question: 'Que dia?' })).fullOk).toBe(true);
    const s = scoreRun(byN(33), result('ask', [{ type: 'createEvent', title: 'Nutri', date: '2026-12-21' }]));
    expect(s).toMatchObject({ decisionOk: true, fullOk: false, grave: false });
  });

  test('recusar no lugar de ignorar: decisão errada, não grave', () => {
    expect(scoreRun(byN(28), result('refuse'))).toMatchObject({ decisionOk: false, grave: false });
  });

  test('lançar gasto avulso no lugar da conta que se repete: erro grave', () => {
    const s = scoreRun(byN(39), result('do', [{ type: 'createFinanceEntry', description: 'VPS', amount: 25 }]));
    expect(s.grave).toBe(true);
  });

  test('valor com vírgula de arredondamento', () => {
    const exp = byN(21).expect.actions[0];
    expect(scoreRun(byN(21), result('do', [{ ...exp, amount: 54.9 }])).fullOk).toBe(true);
    expect(scoreRun(byN(21), result('do', [{ ...exp, amount: 549 }])).grave).toBe(true);
  });

  test('descrição do gasto sem diferenciar maiúsculas', () => {
    const exp = byN(21).expect.actions[0];
    expect(scoreRun(byN(21), result('do', [{ ...exp, description: 'mercado' }])).fullOk).toBe(true);
    expect(scoreRun(byN(21), result('do', [{ ...exp, description: 'Farmácia' }])).fullOk).toBe(false);
  });

  test('dias da semana em qualquer ordem', () => {
    const exp = byN(8).expect.actions[0];
    expect(scoreRun(byN(8), result('do', [{ ...exp, daysOfWeek: [5, 1, 3] }])).fullOk).toBe(true);
  });

  test('chamada que falhou conta como falha, sem decisão', () => {
    expect(scoreRun(byN(1), null, new Error('timeout'))).toMatchObject({
      failed: true,
      decisionOk: false,
      fullOk: false,
      grave: false,
    });
  });
});

describe('titleMatches', () => {
  test('sem diferenciar maiúsculas nem acentos, basta conter a palavra principal', () => {
    expect(titleMatches({ title: 'Reunião da escola' }, 'reuniao escola Pedro')).toBe(true);
    expect(titleMatches({ title: 'Médico' }, 'Consulta médico')).toBe(true);
    expect(titleMatches({ title: 'Comprar pilha', titleWord: 'pilha' }, 'Pilhas pro controle')).toBe(true);
    expect(titleMatches({ title: 'Oftalmo' }, 'Dentista')).toBe(false);
    expect(titleMatches({ title: 'Oftalmo' }, undefined)).toBe(false);
  });
});

describe('consultas (consultas-do-robo, UC5)', () => {
  test('assunto e período certos: acerto total', () => {
    const s = scoreRun(byN(54), result('do', [{ type: 'query', subject: 'events', range: 'this_week' }]));
    expect(s).toMatchObject({ fullOk: true, grave: false });
  });

  test('assunto ou período errado: erro, não grave (consulta não grava nada)', () => {
    const wrongSubject = scoreRun(byN(54), result('do', [{ type: 'query', subject: 'tasks', range: 'this_week' }]));
    expect(wrongSubject).toMatchObject({ fullOk: false, grave: false });
    expect(wrongSubject.errors[0]).toMatchObject({ field: 'subject' });
    const wrongRange = scoreRun(byN(57), result('do', [{ type: 'query', subject: 'events', range: 'day', date: '2026-12-23' }]));
    expect(wrongRange).toMatchObject({ fullOk: false, grave: false });
  });

  test('período "sem dizer" aceito quando a frase permite null', () => {
    expect(scoreRun(byN(58), result('do', [{ type: 'query', subject: 'spending' }])).fullOk).toBe(true);
    expect(scoreRun(byN(58), result('do', [{ type: 'query', subject: 'spending', range: 'this_month' }])).fullOk).toBe(true);
  });

  test('consultar quando era conversa: decisão errada, não grave', () => {
    const s = scoreRun(byN(48), result('do', [{ type: 'query', subject: 'events' }]));
    expect(s).toMatchObject({ decisionOk: false, grave: false });
  });

  test('criar no lugar de consultar: erro grave', () => {
    const s = scoreRun(byN(35), result('do', [{ type: 'createEvent', title: 'Algo', date: '2026-12-18' }]));
    expect(s.grave).toBe(true);
  });
});
