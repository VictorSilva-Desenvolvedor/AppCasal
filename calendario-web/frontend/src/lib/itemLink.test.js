import { describe, test, expect } from 'vitest';
import { readItemLink, withoutItemLink } from './itemLink.js';

describe('UC8 — item vindo do endereço do aviso', () => {
  test('compromisso: devolve tipo, identificador e dia', () => {
    expect(readItemLink('/app/calendario', '?item=abc123&dia=2026-12-25')).toEqual({
      kind: 'event',
      id: 'abc123',
      day: '2026-12-25',
    });
  });

  test('hábito e tarefa: tipo pela tela, sem dia', () => {
    expect(readItemLink('/app/habitos', '?item=h1')).toEqual({ kind: 'habit', id: 'h1', day: null });
    expect(readItemLink('/app/tarefas', '?item=t1')).toEqual({ kind: 'task', id: 't1', day: null });
  });

  test('registro de emoção (aviso de humor do par): tipo pela tela', () => {
    expect(readItemLink('/app/emocoes', '?item=e1')).toEqual({ kind: 'emotion', id: 'e1', day: null });
  });

  test('endereço sem item devolve vazio', () => {
    expect(readItemLink('/app/calendario', '')).toBeNull();
    expect(readItemLink('/app/calendario', '?dia=2026-12-25')).toBeNull();
    expect(readItemLink('/app/habitos', '?item=')).toBeNull();
  });

  test('dia inválido é ignorado', () => {
    expect(readItemLink('/app/calendario', '?item=a&dia=amanha').day).toBeNull();
  });

  test('tela sem item conhecido: tipo vazio', () => {
    expect(readItemLink('/app/financeiro', '?item=x').kind).toBeNull();
  });

  test('tirar o item do endereço mantém o resto', () => {
    expect(withoutItemLink('?item=a&dia=2026-12-25')).toBe('');
    expect(withoutItemLink('?item=a&aba=2')).toBe('?aba=2');
  });
});
