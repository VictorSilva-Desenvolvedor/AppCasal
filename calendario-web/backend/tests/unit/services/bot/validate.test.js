// UC4: a conferência por código do que a IA devolveu, antes de qualquer
// gravação. Função pura: recebe a ação e a tradução dos IDs curtos.
const { validateAction, isRealDay } = require('../../../../src/services/bot/validate');

const refs = {
  sender: 'u-victor',
  people: { victor: 'u-victor', maria: 'u-maria' },
  byUser: { 'u-victor': 'victor', 'u-maria': 'maria' },
  items: {
    H1: { model: 'Habit', id: 'h1', name: 'Academia', habitType: 'casal', owner: null },
    H3: { model: 'Habit', id: 'h3', name: 'Leitura', habitType: 'individual', owner: 'u-maria' },
    T1: { model: 'TaskItem', id: 't1', title: 'Arrumar a cama' },
    C1: { model: 'Event', id: 'e1', title: 'Dentista' },
    P1: { model: 'VehiclePayment', id: 'p1', label: 'Parcela 7/24' },
  },
  pending: { Q1: 'q1' },
};
const today = '2026-12-17';

function check(action) {
  return validateAction({ confidence: 'high', ...action }, { refs, today });
}

describe('passa e traduz os IDs', () => {
  test('compromisso dos dois', () => {
    const out = check({ type: 'createEvent', title: 'Oftalmo', date: '2026-12-22', time: '09:00' });
    expect(out.ok).toBe(true);
    expect(out.action.ids.onlyForUserId).toBeNull();
  });

  test('compromisso só de uma pessoa', () => {
    const out = check({ type: 'createEvent', title: 'Festa', date: '2026-12-19', onlyFor: 'victor' });
    expect(out.action.ids.onlyForUserId).toBe('u-victor');
  });

  test('tarefa na lista do par; sem dono, vai para quem mandou', () => {
    expect(check({ type: 'createTask', title: 'Pão', owner: 'maria' }).action.ids.ownerUserId).toBe('u-maria');
    expect(check({ type: 'createTask', title: 'Pão' }).action.ids.ownerUserId).toBe('u-victor');
  });

  test('tarefa e hábito existentes viram os IDs do banco', () => {
    expect(check({ type: 'completeTask', itemId: 'T1' }).action.ids).toMatchObject({ itemId: 't1', title: 'Arrumar a cama' });
    const habit = check({ type: 'checkinHabit', itemId: 'H1', person: 'maria', day: today });
    expect(habit.action.ids).toMatchObject({ itemId: 'h1', personUserId: 'u-maria', habitType: 'casal' });
  });

  test('hábito sem pessoa nem dia: quem mandou, hoje', () => {
    const habit = check({ type: 'checkinHabit', itemId: 'H1' });
    expect(habit.action.ids.personUserId).toBe('u-victor');
    expect(habit.action.day).toBe(today);
  });

  test('hábito individual marcado para o dono, mesmo dito pelo par', () => {
    expect(check({ type: 'checkinHabit', itemId: 'H3', person: 'maria' }).ok).toBe(true);
  });

  test('ação já traduzida (palpite guardado) não é traduzida de novo', () => {
    const first = check({ type: 'completeTask', itemId: 'T1' }).action;
    const again = validateAction(first, { refs: { ...refs, items: {} }, today });
    expect(again.ok).toBe(true);
    expect(again.action.ids.itemId).toBe('t1');
  });
});

describe('não passa', () => {
  test.each([
    ['tipo desconhecido', { type: 'createPayment' }],
    ['item que não existe', { type: 'completeTask', itemId: 'T9' }],
    ['item de outro tipo', { type: 'completeTask', itemId: 'H1' }],
    ['item de outro espaço (fora do contexto do casal)', { type: 'checkinHabit', itemId: 'H7' }],
    ['pessoa desconhecida', { type: 'checkinHabit', itemId: 'H1', person: 'joao' }],
    ['dono desconhecido', { type: 'createTask', title: 'Pão', owner: 'joao' }],
    ['"só de" desconhecido', { type: 'createEvent', title: 'Festa', date: '2026-12-19', onlyFor: 'joao' }],
    ['data que não existe', { type: 'createEvent', title: 'Festa', date: '2026-02-30' }],
    ['data fora do formato', { type: 'createEvent', title: 'Festa', date: '19/12' }],
    ['dia de hábito que não existe', { type: 'checkinHabit', itemId: 'H1', day: '2026-13-01' }],
    ['hábito em dia futuro', { type: 'checkinHabit', itemId: 'H1', day: '2026-12-18' }],
    ['hábito individual de outra pessoa', { type: 'checkinHabit', itemId: 'H3', person: 'victor' }],
    ['pergunta que não está no contexto', { type: 'answerPending', itemId: 'Q2' }],
  ])('%s', (_label, action) => {
    const out = check(action);
    expect(out.ok).toBe(false);
    expect(out.reason).toEqual(expect.any(String));
  });
});

test('isRealDay', () => {
  expect(isRealDay('2028-02-29')).toBe(true);
  expect(isRealDay('2027-02-29')).toBe(false);
  expect(isRealDay('2026-12-1')).toBe(false);
});

describe('consulta (consultas-do-robo, UC2)', () => {
  test('passa com assunto e período; a pessoa vira o id do banco', () => {
    const out = check({ type: 'query', subject: 'tasks', person: 'maria' });
    expect(out.ok).toBe(true);
    expect(out.action.ids.personUserId).toBe('u-maria');
    expect(check({ type: 'query', subject: 'events', range: 'this_week' }).action.ids.personUserId).toBeUndefined();
  });

  test('"day" sem data é descartado', () => {
    expect(check({ type: 'query', subject: 'events', range: 'day' })).toMatchObject({ ok: false });
    expect(check({ type: 'query', subject: 'events', range: 'day', date: '2026-12-24' }).ok).toBe(true);
  });

  test('data sem "day" é deixada de lado', () => {
    const out = check({ type: 'query', subject: 'events', range: 'tomorrow', date: '2026-12-24' });
    expect(out.ok).toBe(true);
    expect(out.action.date).toBeUndefined();
  });

  test('"day" com a data de hoje ou de amanhã vira "today" ou "tomorrow"', () => {
    expect(check({ type: 'query', subject: 'events', range: 'day', date: '2026-12-17' }).action).toMatchObject({ range: 'today' });
    const tomorrow = check({ type: 'query', subject: 'events', range: 'day', date: '2026-12-18' }).action;
    expect(tomorrow.range).toBe('tomorrow');
    expect(tomorrow.date).toBeUndefined();
  });

  test('sem assunto é descartado', () => {
    expect(check({ type: 'query' })).toMatchObject({ ok: false });
  });
});
