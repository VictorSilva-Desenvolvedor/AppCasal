// Nível e nome de cada tipo (ajustes-de-avisos, UC3).
const catalog = require('../../../../src/services/notify/catalog');
const { LEVELS } = require('../../../../src/services/notify/preferences');

const types = catalog.listTypes();

test('o catálogo tem tipos', () => {
  expect(types.length).toBeGreaterThan(50);
});

test.each(types.map((t) => [t.code, t]))('%s declara nível e nome para a tela', (_, def) => {
  expect(LEVELS).toContain(def.level);
  expect(typeof def.label).toBe('string');
  expect(def.label.length).toBeGreaterThan(2);
  expect(def.label).not.toBe(def.code);
});

// A tabela do plano: Essencial e Médio, tipo a tipo.
test.each([
  ['A.vespera', 'essencial'],
  ['A.1h', 'essencial'],
  ['A.15min', 'essencial'],
  ['B.na-hora', 'essencial'],
  ['D.conta-hoje', 'essencial'],
  ['D.conta-atrasada', 'essencial'],
  ['G.pergunta', 'essencial'],
  ['H.manha', 'essencial'],
  ['C.abre-periodo', 'medio'],
  ['C.fecha-periodo', 'medio'],
  ['B.sequencia-em-risco', 'medio'],
  ['E.bloco-fechado', 'medio'],
  ['A.foi', 'medio'],
  ['A.contagem', 'medio'],
  ['E.parceiro-fez', 'medio'],
  ['H.fechamento', 'medio'],
  ['G.confira', 'medio'],
  ['B.parcial', 'completo'],
  ['H.placar', 'completo'],
  ['H.previa', 'completo'],
  ['D.pulso', 'completo'],
  ['F.sugestao', 'completo'],
])('%s aparece a partir do nível %s', (code, level) => {
  expect(catalog.getType(code).level).toBe(level);
});

test('nomes não se repetem dentro da família', () => {
  const seen = new Set();
  for (const t of types) {
    const k = `${t.family}:${t.label}`;
    expect(seen.has(k)).toBe(false);
    seen.add(k);
  }
});
