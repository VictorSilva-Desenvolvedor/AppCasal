// Porta única do "parceiro fez" (catalogo-completo, UC9): a classificação.
const { classify, KINDS } = require('../../../../src/services/notify/partnerActivity');

describe('classify (UC9)', () => {
  test('ações do dia a dia entram no agrupado', () => {
    for (const kind of ['habit-checkin', 'expense', 'income', 'bill-paid', 'event-created', 'event-deleted', 'watchlist-added', 'watchlist-rated', 'goal-created', 'month-closed', 'habit-created', 'habit-deleted', 'routine-created']) {
      expect([kind, classify({ kind, actorId: 'a' })]).toEqual([kind, 'grouped']);
    }
  });

  test('o que pede resposta rápida vai na hora', () => {
    for (const kind of ['task-for-you', 'task-removed', 'habit-nudge', 'habit-both', 'emotion', 'help-text', 'reaction']) {
      expect([kind, classify({ kind, actorId: 'a' })]).toEqual([kind, 'immediate']);
      expect(KINDS[kind].type).toMatch(/^E\./);
    }
  });

  test('concluir tarefa não gera aviso nem entra no agrupado', () => {
    expect(classify({ kind: 'task-done', actorId: 'a' })).toBe('none');
  });

  test('ruído fica só no registro de atividades', () => {
    for (const kind of ['category-updated', 'habit-archived', 'rating-removed', 'reaction-removed', 'checkin-removed', 'vehicle-created', 'qualquer-coisa']) {
      expect(classify({ kind, actorId: 'a' })).toBe('log');
    }
  });

  test('compromisso só de quem criou não entra', () => {
    expect(classify({ kind: 'event-created', actorId: 'a', onlyFor: 'a' })).toBe('log');
    expect(classify({ kind: 'event-created', actorId: 'a', onlyFor: 'b' })).toBe('grouped');
  });
});
