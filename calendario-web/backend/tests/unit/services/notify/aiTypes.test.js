// Quais tipos aceitam a segunda linha escrita pela IA (texto-por-ia, UC1) e
// o rodízio do texto fixo de reserva (UC2).
const catalog = require('../../../../src/services/notify/catalog');
const { rotate } = require('../../../../src/services/notify/wording');
const { addDaysToKey } = require('../../../../src/utils/dayKey');

// Os tipos que aceitam IA (plano, "Restrições e notas"), mais o humor do par
// (catalogo-completo: a IA concorda o gênero pelo nome).
const AI_TYPES = [
  'A.vespera',
  'A.1h',
  'A.15min',
  'A.na-hora',
  'A.contagem',
  'B.na-hora',
  'B.sequencia-em-risco',
  'E.bloco-fechado',
  'E.humor',
];
// Tipos cuja segunda linha é uma lista: nunca aceitam IA.
const LIST_TYPES = ['H.manha', 'H.fechamento', 'C.abre-periodo', 'C.fecha-periodo', 'E.parceiro-fez', 'H.semanal', 'H.casal-semana'];

describe('contrato do tipo (UC1)', () => {
  test('todo tipo declara se aceita IA; só os da lista aceitam', () => {
    const accepting = catalog.listTypes().filter((def) => def.ai).map((def) => def.code).sort();
    expect(accepting).toEqual([...AI_TYPES].sort());
    for (const def of catalog.listTypes()) expect(def).toHaveProperty('ai');
  });

  test('tipo de lista não aceita IA', () => {
    for (const code of LIST_TYPES) expect(catalog.getType(code).ai).toBeNull();
  });

  test('tipo que aceita IA diz os fatos; o de humor tem tom sensível e compõe o motivo depois', () => {
    for (const code of AI_TYPES) expect(typeof catalog.getType(code).ai.facts).toBe('function');
    const humor = catalog.getType('E.humor').ai;
    expect(typeof humor.sensitive).toBe('function');
    expect(typeof humor.compose).toBe('function');
    expect(humor.immediate).toBe(true);
  });

  test('declarar IA sem os fatos é erro', () => {
    expect(() =>
      catalog.defineType({ code: 'G.sem-fatos', family: 'G', soundGroup: 'sistema', priority: 90, validityMs: 1000, build: () => ({}), ai: {} })
    ).toThrow(/fatos/);
    catalog.removeType('G.sem-fatos');
  });
});

describe('rodízio do texto fixo (UC2)', () => {
  const options = ['um', 'dois', 'três'];

  test('passa pelas três variações em três dias seguidos', () => {
    const day = '2026-12-18';
    const seen = [0, 1, 2].map((n) => rotate(addDaysToKey(day, n), options));
    expect(new Set(seen).size).toBe(3);
  });

  test('nunca repete a de ontem', () => {
    let day = '2026-01-01';
    for (let i = 0; i < 400; i += 1) {
      const next = addDaysToKey(day, 1);
      expect(rotate(next, options)).not.toBe(rotate(day, options));
      day = next;
    }
  });

  test('uma opção só: sempre ela', () => {
    expect(rotate('2026-12-18', ['única'])).toBe('única');
  });
});
