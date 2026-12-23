import { describe, expect, test } from 'vitest';
import { canMarkItem, doneCount, listFromSearch, replyWithoutLists } from './listaMarcavel.js';

describe('replyWithoutLists', () => {
  test('tira a resposta que virou lista e mantém o resto', () => {
    const list = { text: 'Tarefas abertas na sua lista:\n- Pão\n- Cama (hoje)' };
    const reply = `Anotado: dentista sexta.\n\n${list.text}`;
    expect(replyWithoutLists(reply, [list])).toBe('Anotado: dentista sexta.');
  });

  test('sem lista, o texto fica igual', () => {
    expect(replyWithoutLists('Nada marcado hoje.', [])).toBe('Nada marcado hoje.');
  });
});

describe('canMarkItem', () => {
  const me = 'u1';
  test('tarefa marca, de qualquer lista', () => {
    expect(canMarkItem({ kind: 'task', checkable: true }, { personId: 'u2' }, me)).toBe(true);
  });
  test('hábito só de quem está usando', () => {
    const item = { kind: 'habit', checkable: true };
    expect(canMarkItem(item, { personId: 'u1' }, me)).toBe(true);
    expect(canMarkItem(item, { personId: 'u2' }, me)).toBe(false);
  });
  test('item que não é de um toque não marca', () => {
    expect(canMarkItem({ kind: 'habit', checkable: false }, { personId: 'u1' }, me)).toBe(false);
  });
});

test('doneCount', () => {
  expect(doneCount({ list: 'tasks', items: [{ done: true }, { done: false }] })).toBe('1 de 2 feitas');
  expect(doneCount({ list: 'habits', items: [{ done: true }] })).toBe('1 de 1 feitos');
});

test('listFromSearch', () => {
  expect(listFromSearch('?marcar=tarefas-manha&de=aviso')).toEqual({ lista: 'tarefas', periodo: 'manha' });
  expect(listFromSearch('?marcar=tarefas')).toEqual({ lista: 'tarefas' });
  expect(listFromSearch('?marcar=habitos')).toEqual({ lista: 'habitos' });
  expect(listFromSearch('?marcar=xyz')).toBeNull();
  expect(listFromSearch('')).toBeNull();
});
