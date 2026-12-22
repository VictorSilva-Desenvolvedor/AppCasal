import { describe, expect, it } from 'vitest';
import { getAppSection } from './appSections.js';

// enxugar-modulos (UC8, UC6): seção de cada endereço.
describe('getAppSection', () => {
  it('o registro de atividades dentro de Configurações é da seção Configurações', () => {
    expect(getAppSection('/app/configuracoes/atividades')).toBe('configuracoes');
    expect(getAppSection('/app/configuracoes')).toBe('configuracoes');
    expect(getAppSection('/app/configuracoes/avisos')).toBe('configuracoes');
  });

  it('o Início é seção própria (na web ele está na casca: sem os atalhos da Agenda)', () => {
    expect(getAppSection('/app')).toBe('inicio');
    expect(getAppSection('/app/')).toBe('inicio');
  });

  it('os módulos que ficam mantêm a sua seção', () => {
    expect(getAppSection('/app/calendario')).toBe('calendario');
    expect(getAppSection('/app/financeiro')).toBe('financeiro');
    expect(getAppSection('/app/habitos')).toBe('habitos');
    expect(getAppSection('/app/watchlist')).toBe('watchlist');
    expect(getAppSection('/app/tarefas')).toBe('tarefas');
    expect(getAppSection('/app/veiculos')).toBe('veiculos');
    expect(getAppSection('/app/emocoes')).toBe('emocoes');
  });

  it('os endereços que saíram não têm seção própria', () => {
    for (const gone of [
      '/app/atividades',
      '/app/convites',
      '/app/doces',
      '/app/resumo',
      '/app/galeria',
      '/app/atualizacoes',
    ]) {
      expect(getAppSection(gone)).toBe('calendario');
    }
  });
});
