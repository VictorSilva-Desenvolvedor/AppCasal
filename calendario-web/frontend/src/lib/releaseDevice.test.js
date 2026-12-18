import { describe, test, expect, vi } from 'vitest';
import { releaseDevice } from './releaseDevice.js';

describe('sair da conta desregistra o aparelho', () => {
  test('celular: avisa o servidor com o token e depois apaga o token no aparelho', async () => {
    const order = [];
    const unregisterToken = vi.fn(async () => order.push('servidor'));
    const deleteNativeToken = vi.fn(async () => order.push('aparelho'));

    const result = await releaseDevice({ token: 'tok', unregisterToken, deleteNativeToken });

    expect(result).toBe('done');
    expect(unregisterToken).toHaveBeenCalledWith('tok');
    expect(order).toEqual(['servidor', 'aparelho']);
  });

  test('servidor fora do ar: ainda apaga o token no aparelho', async () => {
    const deleteNativeToken = vi.fn(async () => {});
    await releaseDevice({
      token: 'tok',
      unregisterToken: () => Promise.reject(new Error('sem internet')),
      deleteNativeToken,
    });
    expect(deleteNativeToken).toHaveBeenCalled();
  });

  test('navegador: desfaz a inscrição', async () => {
    const unsubscribeBrowser = vi.fn(async () => {});
    await releaseDevice({ unsubscribeBrowser });
    expect(unsubscribeBrowser).toHaveBeenCalled();
  });

  test('falha num passo não impede a saída', async () => {
    const result = await releaseDevice({ unsubscribeBrowser: () => Promise.reject(new Error('x')) });
    expect(result).toBe('done');
  });

  test('passo que não responde: desiste no limite de tempo', async () => {
    const result = await releaseDevice({ unsubscribeBrowser: () => new Promise(() => {}), timeoutMs: 10 });
    expect(result).toBe('timeout');
  });
});
