// Textos fixos (avisos-essenciais, UC14).
const { plural, joinList, hourLabel, weekdayDate, inLabel } = require('../../../../src/services/notify/wording');

test('singular e plural', () => {
  expect(plural(1, 'tarefa', 'tarefas')).toBe('1 tarefa');
  expect(plural(3, 'dia', 'dias')).toBe('3 dias');
});

test('lista com "e mais N"', () => {
  expect(joinList(['Lavar louça'])).toBe('Lavar louça');
  expect(joinList(['Lavar louça', 'Regar plantas'])).toBe('Lavar louça e Regar plantas');
  expect(joinList(['A', 'B', 'C'])).toBe('A, B e C');
  expect(joinList(['Lavar louça', 'Regar plantas', 'C', 'D'])).toBe('Lavar louça, Regar plantas e mais 2');
});

test('hora e data', () => {
  expect(hourLabel('15:00')).toBe('15h');
  expect(hourLabel('09:30')).toBe('9h30');
  expect(weekdayDate('2026-12-18')).toBe('Sexta-feira, 18/12');
});

test('tempo até o compromisso', () => {
  expect(inLabel(60)).toBe('1 hora');
  expect(inLabel(15)).toBe('15 minutos');
  expect(inLabel(1)).toBe('1 minuto');
  expect(inLabel(90)).toBe('1h30');
});
