import { describe, expect, it, vi } from 'vitest';
import { createRequest } from './http.js';
import { createSessionEvents, createSessionStore, SESSION_INVALID } from './session.js';

function fakeLocal() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

function fakeNative() {
  const data = new Map();
  return {
    data,
    get: async (key) => (data.has(key) ? data.get(key) : null),
    set: async (key, value) => data.set(key, value),
    remove: async (key) => data.delete(key),
  };
}

function reply(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

async function setup(fetchImpl) {
  const native = fakeNative();
  const store = createSessionStore({ local: fakeLocal(), native });
  await store.save('passe', { name: 'Maria' });
  const events = createSessionEvents();
  const onExpired = vi.fn();
  events.onExpired(onExpired);
  const request = createRequest({ baseUrl: '/api', store, events, fetchImpl });
  return { store, native, events, onExpired, request };
}

describe('recusa de sessão (UC8)', () => {
  it('apaga a sessão nos dois lugares e avisa', async () => {
    const { store, native, onExpired, request } = await setup(async () =>
      reply(401, { message: 'Token inválido ou expirado', code: SESSION_INVALID })
    );

    await expect(request('/events')).rejects.toMatchObject({ sessionExpired: true, status: 401 });

    expect(store.getToken()).toBeNull();
    expect(native.data.size).toBe(0);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('cinco recusas juntas avisam uma vez só', async () => {
    const { onExpired, request } = await setup(async () => reply(401, { code: SESSION_INVALID }));

    const results = await Promise.allSettled([1, 2, 3, 4, 5].map(() => request('/x')));

    expect(results.every((r) => r.status === 'rejected')).toBe(true);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('depois de entrar de novo, uma nova recusa volta a avisar', async () => {
    const { store, events, onExpired, request } = await setup(async () => reply(401, { code: SESSION_INVALID }));

    await request('/x').catch(() => {});
    events.reset();
    await store.save('passe-novo', { name: 'Maria' });
    await request('/x').catch(() => {});

    expect(onExpired).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['senha errada (401 sem código)', reply(401, { message: 'Credenciais inválidas' })],
    ['403', reply(403, { message: 'Proibido' })],
    ['404 (rota não existe)', reply(404, null)],
    ['500', reply(500, null)],
  ])('%s não desloga', async (_name, response) => {
    const { store, onExpired, request } = await setup(async () => response);

    await expect(request('/x')).rejects.toBeInstanceOf(Error);

    expect(store.getToken()).toBe('passe');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('falta de rede não desloga e dá a mensagem em português', async () => {
    const { store, onExpired, request } = await setup(async () => {
      throw new TypeError('Failed to fetch');
    });

    await expect(request('/x')).rejects.toMatchObject({ network: true });

    expect(store.getToken()).toBe('passe');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('manda o passe no cabeçalho', async () => {
    const fetchImpl = vi.fn(async () => reply(200, { ok: true }));
    const { request } = await setup(fetchImpl);

    await request('/x');

    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe('Bearer passe');
  });
});

describe('app na tela (medir-avisos)', () => {
  it('manda X-App-Visible só quando o app está na tela', async () => {
    const calls = [];
    const fetchImpl = async (url, opts) => {
      calls.push(opts.headers);
      return reply(200, {});
    };
    const store = createSessionStore({ local: fakeLocal(), native: fakeNative() });
    await store.save('passe', { name: 'Maria' });
    let visible = true;
    const request = createRequest({ baseUrl: '/api', store, events: createSessionEvents(), fetchImpl, isVisible: () => visible });
    await request('/a');
    visible = false;
    await request('/b');
    expect(calls[0]['X-App-Visible']).toBe('1');
    expect(calls[1]['X-App-Visible']).toBeUndefined();
  });
});
