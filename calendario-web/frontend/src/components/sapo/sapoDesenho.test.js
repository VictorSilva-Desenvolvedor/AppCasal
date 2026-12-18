import { describe, expect, it } from 'vitest';
import { EXPRESSOES, SITUACOES, sapoSvg, situacao } from './sapoDesenho.js';

describe('sapoSvg', () => {
  it('desenha o sapo com as partes que se mexem marcadas', () => {
    const svg = sapoSvg();
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('class="sapo-corpo"');
    expect(svg).toContain('class="sapo-telinha"');
    expect(svg.match(/class="sapo-brilho"/g)).toHaveLength(2);
  });

  it('usa um id de degradê próprio, para vários sapos na mesma página', () => {
    const svg = sapoSvg({ id: 'x1' });
    expect(svg).toContain('id="sapo-vidro-x1"');
    expect(svg).toContain('url(#sapo-vidro-x1)');
  });

  it('o "pensando" tem os três pontinhos que acendem em sequência', () => {
    const svg = sapoSvg({ expressao: 'pensando' });
    for (const n of [1, 2, 3]) expect(svg).toContain(`sapo-ponto-${n}`);
  });

  it('expressão desconhecida cai no sorriso', () => {
    expect(sapoSvg({ expressao: 'nada', id: 'a' })).toBe(sapoSvg({ expressao: 'sorriso', id: 'a' }));
  });
});

describe('situacao', () => {
  it('cada situação do robô usa uma expressão que existe', () => {
    const nomes = ['parado', 'lendo', 'pensando', 'feito', 'perguntando', 'nao-entendi', 'erro', 'desfez'];
    expect(Object.keys(SITUACOES).sort()).toEqual([...nomes].sort());
    for (const n of nomes) expect(EXPRESSOES).toContain(situacao(n).expressao);
  });

  it('só as situações de momento voltam sozinhas para "parado"', () => {
    expect(situacao('feito').ms).toBeGreaterThan(0);
    expect(situacao('erro').ms).toBeGreaterThan(0);
    expect(situacao('parado').ms).toBeUndefined();
    expect(situacao('pensando').ms).toBeUndefined();
    expect(situacao('qualquer')).toBe(SITUACOES.parado);
  });
});
