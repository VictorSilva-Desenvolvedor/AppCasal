import { describe, test, expect } from 'vitest';
import { createNoticeSignal, openedByNoticeFrom, wantsEmotionSheet, withNoticeMark, withoutOpenParams } from './noticeOpen.js';

// UC5 — sinal "o app abriu por um aviso"
describe('openedByNoticeFrom', () => {
  test('verdadeiro com o endereço trazendo o item de um aviso', () => {
    expect(openedByNoticeFrom({ search: '?item=abc' })).toBe(true);
  });

  test('verdadeiro com a marca que o programa do navegador põe no toque', () => {
    expect(openedByNoticeFrom({ search: '?de=aviso' })).toBe(true);
  });

  test('verdadeiro quando o ouvinte do Android avisou pela navegação', () => {
    expect(openedByNoticeFrom({ state: { fromNotice: true }, search: '' })).toBe(true);
  });

  test('falso numa abertura comum', () => {
    expect(openedByNoticeFrom({ state: null, search: '' })).toBe(false);
    expect(openedByNoticeFrom({})).toBe(false);
    expect(openedByNoticeFrom({ search: '?item=' })).toBe(false);
  });
});

describe('createNoticeSignal', () => {
  test('marcado vale até o app sair da tela', () => {
    const signal = createNoticeSignal();
    expect(signal.active()).toBe(false);
    signal.mark();
    expect(signal.active()).toBe(true);
    signal.reset();
    expect(signal.active()).toBe(false);
  });

  test('marcado pelo endereço de entrada', () => {
    expect(createNoticeSignal('?de=aviso').active()).toBe(true);
    expect(createNoticeSignal('').active()).toBe(false);
  });
});

describe('endereço que abre a folha de emoções', () => {
  test('pede a folha mesmo vindo de aviso', () => {
    expect(wantsEmotionSheet('?emocao=1&de=aviso')).toBe(true);
    expect(openedByNoticeFrom({ search: '?emocao=1&de=aviso' })).toBe(true);
    expect(wantsEmotionSheet('')).toBe(false);
    expect(wantsEmotionSheet('?emocao=0')).toBe(false);
  });

  test('tira as marcas do endereço e mantém o resto', () => {
    expect(withoutOpenParams('?emocao=1&de=aviso')).toBe('');
    expect(withoutOpenParams('?de=aviso&x=2')).toBe('?x=2');
    expect(withoutOpenParams('?marcar=tarefas-manha&de=aviso')).toBe('');
  });
});

describe('withNoticeMark', () => {
  test('põe a marca no endereço do aviso, com ou sem parâmetros', () => {
    expect(withNoticeMark('/app')).toBe('/app?de=aviso');
    expect(withNoticeMark('/app/calendario?item=a&dia=2026-12-25')).toBe('/app/calendario?item=a&dia=2026-12-25&de=aviso');
    expect(withNoticeMark('')).toBe('/app?de=aviso');
  });
});
