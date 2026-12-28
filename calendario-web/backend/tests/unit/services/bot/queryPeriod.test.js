// consultas-do-robo, UC3: o período de cada consulta, pelo dia de São Paulo.
const { rangeToDays } = require('../../../../src/services/bot/queries/period');

// 21/12/2026 é segunda; 24/12 quinta; 27/12 domingo.
describe('períodos fechados', () => {
  test.each([
    ['2026-12-21', 'today', { from: '2026-12-21', to: '2026-12-21' }],
    ['2026-12-21', 'tomorrow', { from: '2026-12-22', to: '2026-12-22' }],
    ['2026-12-21', 'this_week', { from: '2026-12-21', to: '2026-12-27' }],
    ['2026-12-24', 'this_week', { from: '2026-12-24', to: '2026-12-27' }],
    // No domingo, "essa semana" vai até o domingo seguinte (27/12/2026).
    ['2026-12-27', 'this_week', { from: '2026-12-27', to: '2027-01-03' }],
    ['2026-12-21', 'next_week', { from: '2026-12-28', to: '2027-01-03' }],
    ['2026-12-24', 'next_week', { from: '2026-12-28', to: '2027-01-03' }],
    ['2026-12-27', 'next_week', { from: '2026-12-28', to: '2027-01-03' }],
    ['2026-12-21', 'this_month', { from: '2026-12-21', to: '2026-12-31' }],
    ['2026-12-21', 'next_month', { from: '2027-01-01', to: '2027-01-31' }],
    ['2027-01-31', 'tomorrow', { from: '2027-02-01', to: '2027-02-01' }],
    ['2027-01-15', 'next_month', { from: '2027-02-01', to: '2027-02-28' }],
  ])('hoje %s, %s', (today, range, expected) => {
    expect(rangeToDays({ range, today, subject: 'events' })).toEqual(expected);
  });

  test('um dia: a data dita', () => {
    expect(rangeToDays({ range: 'day', date: '2026-12-24', today: '2026-12-21', subject: 'events' })).toEqual({
      from: '2026-12-24',
      to: '2026-12-24',
    });
  });

  test('gastos de "este mês" contam do dia 1', () => {
    expect(rangeToDays({ range: 'this_month', today: '2026-12-21', subject: 'spending' })).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
});

describe('padrão de cada assunto quando a pergunta não diz', () => {
  const today = '2026-12-21';
  test.each([
    ['events', { from: '2026-12-21', to: '2026-12-27' }],
    ['tasks', { from: null, to: null }],
    ['bills', { from: null, to: '2027-01-20' }],
    ['spending', { from: '2026-12-01', to: '2026-12-31' }],
    ['habits', { from: '2026-12-21', to: '2026-12-21' }],
    ['watchlist', { from: null, to: null }],
  ])('%s', (subject, expected) => {
    expect(rangeToDays({ today, subject })).toEqual(expected);
  });

  test('contas com período dito também trazem as atrasadas', () => {
    expect(rangeToDays({ range: 'this_week', today, subject: 'bills' })).toEqual({ from: null, to: '2026-12-27' });
  });
});

test('23h em São Paulo ainda é o mesmo dia', () => {
  const { dayKeyFromDate } = require('../../../../src/utils/dayKey');
  const today = dayKeyFromDate(new Date('2026-12-22T02:30:00Z')); // 21/12, 23h30 em SP
  expect(rangeToDays({ range: 'today', today, subject: 'events' })).toEqual({ from: '2026-12-21', to: '2026-12-21' });
});
