// A sequência da rotina é uma conta por semana, refeita a partir das marcações
// (habito-tarefa, UC14). Semana de segunda a domingo.
const { routineStreak } = require('../../../src/services/routineStreak');

// Quartas: 02/12, 09/12, 16/12, 23/12 (2026). Segundas: 30/11, 07/12, 14/12, 21/12.
const PSI = { daysOfWeek: [3], skippedWeeks: [], startDay: '2026-11-30' };

describe('routineStreak', () => {
  test('semanas cheias seguidas somam', () => {
    expect(routineStreak(PSI, ['2026-12-02', '2026-12-09', '2026-12-16'], '2026-12-18')).toMatchObject({ current: 3, best: 3 });
  });

  test('semana fechada incompleta zera, e o melhor fica', () => {
    const out = routineStreak(PSI, ['2026-12-02', '2026-12-09'], '2026-12-23');
    expect(out).toMatchObject({ current: 0, best: 2 });
  });

  test('a semana corrente incompleta não zera', () => {
    expect(routineStreak(PSI, ['2026-12-02', '2026-12-09'], '2026-12-16')).toMatchObject({ current: 2, best: 2 });
  });

  test('semana pulada não soma nem quebra', () => {
    const routine = { ...PSI, skippedWeeks: ['2026-12-07'] };
    expect(routineStreak(routine, ['2026-12-02', '2026-12-16'], '2026-12-18')).toMatchObject({ current: 2, best: 2 });
  });

  test('fazer em outro dia da mesma semana conta', () => {
    expect(routineStreak(PSI, ['2026-12-04', '2026-12-13'], '2026-12-15')).toMatchObject({ current: 2 });
  });

  test('rotina de três dias com os três em dias trocados conta; dois de três quebra', () => {
    const gym = { daysOfWeek: [1, 3, 5], skippedWeeks: [], startDay: '2026-11-30' };
    const week1 = ['2026-11-30', '2026-12-01', '2026-12-06']; // seg, ter, dom
    const week2 = ['2026-12-07', '2026-12-09']; // só dois
    expect(routineStreak(gym, week1, '2026-12-07')).toMatchObject({ current: 1 });
    expect(routineStreak(gym, [...week1, ...week2], '2026-12-14')).toMatchObject({ current: 0, best: 1 });
  });

  test('na semana em que começou, só contam os dias a partir do começo', () => {
    const gym = { daysOfWeek: [1, 3, 5], skippedWeeks: [], startDay: '2026-12-03' }; // quinta
    expect(routineStreak(gym, ['2026-12-04'], '2026-12-08')).toMatchObject({ current: 1 });
  });

  test('marcações antes do começo e repetidas no mesmo dia não contam a mais', () => {
    expect(routineStreak(PSI, ['2026-11-20', '2026-12-02', '2026-12-02'], '2026-12-08')).toMatchObject({ current: 1, best: 1 });
  });

  test('sem marcação nenhuma, zero', () => {
    expect(routineStreak(PSI, [], '2026-12-18')).toEqual({ current: 0, best: 0, currentStartDay: null });
  });

  test('guarda a segunda-feira em que a sequência atual começou', () => {
    expect(routineStreak(PSI, ['2026-12-09', '2026-12-16'], '2026-12-18').currentStartDay).toBe('2026-12-07');
  });
});
