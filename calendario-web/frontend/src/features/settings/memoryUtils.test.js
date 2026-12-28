import { describe, expect, test } from 'vitest';
import { learnedOnLabel, memoryCountLabel, withoutNote } from './memoryUtils.js';

describe('memória do robô', () => {
  test('o dia em que aprendeu é o de São Paulo', () => {
    expect(learnedOnLabel('2026-12-29T02:30:00Z')).toBe('aprendido em 28/12');
    expect(learnedOnLabel(null)).toBe('');
  });

  test('apagar tira só a anotação escolhida', () => {
    const notes = [{ id: 'a', text: 'x' }, { id: 'b', text: 'y' }];
    expect(withoutNote(notes, 'a')).toEqual([{ id: 'b', text: 'y' }]);
    expect(withoutNote(null, 'a')).toEqual([]);
  });

  test('a frase de cima diz quantas', () => {
    expect(memoryCountLabel(0)).toBe('O robô ainda não anotou nada sobre vocês.');
    expect(memoryCountLabel(1)).toBe('1 coisa que o robô aprendeu sobre vocês.');
    expect(memoryCountLabel(3)).toBe('3 coisas que o robô aprendeu sobre vocês.');
  });
});
