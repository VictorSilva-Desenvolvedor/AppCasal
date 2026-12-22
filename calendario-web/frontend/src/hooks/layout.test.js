import { describe, expect, test } from 'vitest';
import { LAYOUT_QUERIES, layoutForWidth } from './layout.js';

// Três arranjos (22/12/2026: versão web): celular até 768 px (o mesmo corte
// de sempre da barra inferior), tablet de 769 a 1023 e computador a partir de 1024.
describe('layoutForWidth', () => {
  test('celular até 768 px', () => {
    expect(layoutForWidth(360)).toBe('mobile');
    expect(layoutForWidth(390)).toBe('mobile');
    expect(layoutForWidth(768)).toBe('mobile');
  });

  test('tablet de 769 a 1023 px', () => {
    expect(layoutForWidth(769)).toBe('tablet');
    expect(layoutForWidth(820)).toBe('tablet');
    expect(layoutForWidth(1023)).toBe('tablet');
  });

  test('computador a partir de 1024 px', () => {
    expect(layoutForWidth(1024)).toBe('desktop');
    expect(layoutForWidth(1440)).toBe('desktop');
  });

  test('as consultas de mídia batem com os mesmos cortes', () => {
    expect(LAYOUT_QUERIES.mobile).toBe('(max-width: 768px)');
    expect(LAYOUT_QUERIES.desktop).toBe('(min-width: 1024px)');
  });
});
