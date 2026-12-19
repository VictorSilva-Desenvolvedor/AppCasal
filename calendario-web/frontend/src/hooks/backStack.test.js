import { describe, expect, test, vi } from 'vitest';
import { createBackStack } from './backStack.js';

// O botão voltar do Android fecha primeiro o que está aberto por cima
// (folha, formulário), do mais novo para o mais antigo; sem nada aberto,
// deixa a navegação seguir.
describe('createBackStack', () => {
  test('sem nada aberto, não trata o voltar', () => {
    const stack = createBackStack();
    expect(stack.handle()).toBe(false);
  });

  test('fecha o mais novo primeiro, um por toque', () => {
    const stack = createBackStack();
    const sheet = vi.fn();
    const form = vi.fn();
    stack.push(sheet);
    stack.push(form);

    expect(stack.handle()).toBe(true);
    expect(form).toHaveBeenCalledTimes(1);
    expect(sheet).not.toHaveBeenCalled();
  });

  test('o que fechou sai da pilha; o voltar seguinte vai para o de baixo', () => {
    const stack = createBackStack();
    const sheet = vi.fn();
    const form = vi.fn();
    stack.push(sheet);
    const removeForm = stack.push(form);

    removeForm();
    stack.handle();

    expect(sheet).toHaveBeenCalledTimes(1);
    expect(form).not.toHaveBeenCalled();
  });

  test('tirar duas vezes não tira outro', () => {
    const stack = createBackStack();
    const sheet = vi.fn();
    const remove = stack.push(vi.fn());
    stack.push(sheet);
    remove();
    remove();
    stack.handle();
    expect(sheet).toHaveBeenCalledTimes(1);
  });

  test('conta o que está aberto por cima da tela', () => {
    const stack = createBackStack();
    expect(stack.size()).toBe(0);
    const remove = stack.push(vi.fn());
    stack.push(vi.fn());
    expect(stack.size()).toBe(2);
    remove();
    expect(stack.size()).toBe(1);
  });
});
