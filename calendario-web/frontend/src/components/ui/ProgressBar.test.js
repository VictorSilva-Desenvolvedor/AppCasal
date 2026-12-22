import { describe, expect, test } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { progressInfo } from './progress.js';
import { ProgressBar } from './ProgressBar.jsx';

describe('progressInfo — conta da barra de quantidade', () => {
  test('3 de 8 copos', () => {
    expect(progressInfo({ value: 3, max: 8, unit: 'copos' })).toEqual({
      value: 3,
      max: 8,
      percent: 37.5,
      text: '3/8 copos',
      valueText: '3 de 8 copos',
      complete: false,
    });
  });

  test('zero e sem unidade', () => {
    expect(progressInfo({ value: 0, max: 5 })).toMatchObject({ percent: 0, text: '0/5', valueText: '0 de 5', complete: false });
  });

  test('passou da meta: a barra para cheia, o número continua o real', () => {
    expect(progressInfo({ value: 10, max: 8 })).toMatchObject({ percent: 100, text: '10/8', complete: true });
  });

  test('meta ausente ou inválida não quebra', () => {
    expect(progressInfo({ value: 2, max: 0 })).toMatchObject({ percent: 0, text: '2/?' });
    expect(progressInfo({ value: undefined, max: null })).toMatchObject({ value: 0, percent: 0 });
  });
});

describe('ProgressBar — acessível', () => {
  test('role progressbar com valor, mínimo, máximo, rótulo e o texto à vista', () => {
    const html = renderToStaticMarkup(h(ProgressBar, { value: 3, max: 8, unit: 'copos', label: 'Beber água' }));
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="3"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="8"');
    expect(html).toContain('aria-label="Beber água"');
    expect(html).toContain('aria-valuetext="3 de 8 copos"');
    expect(html).toContain('3/8 copos');
    expect(html).toContain('width:37.5%');
  });

  test('decorativa (dentro de um botão que já diz o número): sem papel, escondida', () => {
    const html = renderToStaticMarkup(h(ProgressBar, { value: 1, max: 2, decorative: true }));
    expect(html).not.toContain('role="progressbar"');
    expect(html).toContain('aria-hidden="true"');
  });

  test('aria-valuenow não passa do máximo', () => {
    const html = renderToStaticMarkup(h(ProgressBar, { value: 10, max: 8, label: 'x' }));
    expect(html).toContain('aria-valuenow="8"');
    expect(html).toContain('is-complete');
  });
});
