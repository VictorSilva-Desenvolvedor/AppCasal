// Filtro de repetição (texto-por-ia, UC4): a linha com o mesmo começo ou
// quase igual a uma das últimas 30 enviadas é recusada; vale a seguinte.
const { isRepeat, pickFresh, RECENT_LIMIT } = require('../../../../../src/services/notify/text/repeat');

const recent = ['A Maria já foi. Falta você.', 'Doze dias seguidos, não deixa cair hoje.'];

test('as mesmas três primeiras palavras: repetida', () => {
  expect(isRepeat('A Maria já fez a parte dela.', recent)).toBe(true);
  expect(isRepeat('a maria JÁ chegou lá.', recent)).toBe(true);
});

test('mais de 60% das palavras iguais: repetida', () => {
  expect(isRepeat('Não deixa cair hoje: doze dias seguidos.', recent)).toBe(true);
});

test('linha nova passa', () => {
  expect(isRepeat('Vai lá, que a sequência agradece.', recent)).toBe(false);
  expect(isRepeat('Qualquer coisa', [])).toBe(false);
});

test('só as últimas 30 contam', () => {
  const many = ['A Maria já foi. Falta você.', ...Array.from({ length: RECENT_LIMIT }, (_, i) => `Linha número ${i} diferente de tudo`)];
  // A mais antiga (primeira da lista) saiu da janela.
  expect(isRepeat('A Maria já fez a parte dela.', many.slice(-RECENT_LIMIT))).toBe(false);
  expect(RECENT_LIMIT).toBe(30);
});

test('pickFresh usa a seguinte da lista quando a primeira repete', () => {
  expect(pickFresh(['A Maria já fez a dela.', 'Bora, que hoje conta.'], recent)).toEqual({ line: 'Bora, que hoje conta.', skipped: 1 });
  expect(pickFresh(['A Maria já fez a dela.'], recent)).toEqual({ line: null, skipped: 1 });
});
