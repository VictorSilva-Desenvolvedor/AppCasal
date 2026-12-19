import { describe, expect, it } from 'vitest';
import { APP_MODULES } from './appModules.js';

// enxugar-modulos (UC7): a lista de módulos tem só os que ficam.
describe('APP_MODULES', () => {
  const addresses = APP_MODULES.map((m) => m.to);

  it('tem exatamente os módulos que ficam', () => {
    expect([...addresses].sort()).toEqual(
      [
        '/app/calendario',
        '/app/tarefas',
        '/app/financeiro',
        '/app/habitos',
        '/app/veiculos',
        '/app/watchlist',
        '/app/configuracoes',
      ].sort()
    );
  });

  it('não cita nenhum módulo que saiu', () => {
    for (const gone of [
      '/app/resumo',
      '/app/emocoes',
      '/app/doces',
      '/app/galeria',
      '/app/atividades',
      '/app/convites',
      '/app/atualizacoes',
    ]) {
      expect(addresses).not.toContain(gone);
    }
  });
});
