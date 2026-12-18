// Dia de uma data gravada sem hora (catalogo-completo, UC2).
const { dateOnlyKey } = require('../../../src/utils/dateOnly');

describe('dateOnlyKey (UC2)', () => {
  test('vencimento à meia-noite universal é o dia dos dígitos, não o dia anterior de São Paulo', () => {
    expect(dateOnlyKey(new Date('2026-12-20T00:00:00.000Z'))).toBe('2026-12-20');
    expect(dateOnlyKey('2026-12-20T00:00:00.000Z')).toBe('2026-12-20');
  });

  test('data gravada com hora cheia (próxima manutenção recorrente) é lida no horário de São Paulo', () => {
    // 01:30 universal = 22:30 do dia 19 em São Paulo
    expect(dateOnlyKey(new Date('2026-12-20T01:30:00.000Z'))).toBe('2026-12-19');
    expect(dateOnlyKey(new Date('2026-12-20T15:00:00.000Z'))).toBe('2026-12-20');
  });

  test('vazio ou inválido devolve null', () => {
    expect(dateOnlyKey(null)).toBeNull();
    expect(dateOnlyKey('abc')).toBeNull();
  });
});
