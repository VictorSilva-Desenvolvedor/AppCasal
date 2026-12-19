const { shortLine } = require('../../../../src/services/whatsapp/groupLine');

// robo-no-grupo, UC8: a linha curta montada a partir das ações.
test('uma ação: nome, dia da semana, data e hora', () => {
  expect(shortLine([{ title: 'Dentista', date: '2026-12-24', time: '15:00' }])).toBe('Dentista, qui 24/12 às 15h');
  expect(shortLine([{ title: 'Oftalmo', date: '2026-12-22', time: '09:30' }])).toBe('Oftalmo, ter 22/12 às 9h30');
  expect(shortLine([{ title: 'Mercado', date: '2026-12-19', time: null }])).toBe('Mercado, sáb 19/12');
  expect(shortLine([{ title: 'Academia' }])).toBe('Academia');
});

test('duas ações cabem na linha; cinco viram "e mais 3"', () => {
  const a = { title: 'Dentista', date: '2026-12-24', time: '15:00' };
  const b = { title: 'Academia' };
  expect(shortLine([a, b])).toBe('Dentista, qui 24/12 às 15h e Academia');
  expect(shortLine([a, b, b, b, b])).toBe('Dentista, qui 24/12 às 15h; Academia e mais 3');
});

test('sem ação, sem linha; sem nome, "Feito"', () => {
  expect(shortLine([])).toBeNull();
  expect(shortLine([{}])).toBe('Feito');
});
