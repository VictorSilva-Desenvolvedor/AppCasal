import { describe, expect, it, vi } from 'vitest';
import {
  TOKEN_KEY,
  USER_KEY,
  createRefresher,
  createSessionStore,
  needsRefresh,
  readTokenTimes,
} from './session.js';

const DAY = 24 * 60 * 60;

function fakeLocal() {
  const data = new Map();
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

// Gaveta nativa que só termina a operação quando o teste mandar.
function slowNative() {
  const data = new Map();
  const pending = [];
  const op = (fn) =>
    new Promise((resolve) => {
      pending.push(() => {
        fn();
        resolve();
      });
    });
  return {
    data,
    flush: () => pending.splice(0).forEach((done) => done()),
    get: async (key) => (data.has(key) ? data.get(key) : null),
    set: (key, value) => op(() => data.set(key, value)),
    remove: (key) => op(() => data.delete(key)),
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

function tokenWith(iat, exp) {
  const encode = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ id: 'u1', iat, exp })}.assinatura`;
}

describe('guardar e apagar a sessão (UC6)', () => {
  it('grava o passe e a pessoa nos dois lugares', async () => {
    const local = fakeLocal();
    const native = fakeNative();
    const store = createSessionStore({ local, native });

    await store.save('passe', { name: 'Maria' });

    expect(local.getItem(TOKEN_KEY)).toBe('passe');
    expect(native.data.get(TOKEN_KEY)).toBe('passe');
    expect(JSON.parse(native.data.get(USER_KEY))).toEqual({ name: 'Maria' });
  });

  it('apagar só termina depois que a gaveta nativa foi limpa', async () => {
    const local = fakeLocal();
    const native = slowNative();
    native.data.set(TOKEN_KEY, 'passe');
    native.data.set(USER_KEY, '{}');
    local.setItem(TOKEN_KEY, 'passe');
    const store = createSessionStore({ local, native });

    let finished = false;
    const clearing = store.clear().then(() => {
      finished = true;
    });
    await Promise.resolve();

    expect(local.getItem(TOKEN_KEY)).toBeNull();
    expect(finished).toBe(false);

    native.flush();
    await clearing;

    expect(finished).toBe(true);
    expect(native.data.has(TOKEN_KEY)).toBe(false);
    expect(native.data.has(USER_KEY)).toBe(false);
  });

  it('trocar os dados da pessoa grava também na gaveta nativa', async () => {
    const local = fakeLocal();
    const native = fakeNative();
    const store = createSessionStore({ local, native });
    await store.save('passe', { name: 'Maria', color: 'rosa' });

    const { user, saved } = store.updateUser({ color: 'azul' });
    await saved;

    expect(user).toEqual({ name: 'Maria', color: 'azul' });
    expect(JSON.parse(native.data.get(USER_KEY))).toEqual({ name: 'Maria', color: 'azul' });
  });

  it('sem gaveta nativa (navegador), funciona só com o armazenamento local', async () => {
    const local = fakeLocal();
    const store = createSessionStore({ local });

    await store.save('passe', { name: 'Maria' });
    await store.clear();

    expect(store.getToken()).toBeNull();
    expect(store.getCurrentUser()).toBeNull();
  });

  it('restaura a sessão da gaveta nativa quando o navegador perdeu a memória', async () => {
    const local = fakeLocal();
    const native = fakeNative();
    native.data.set(TOKEN_KEY, 'passe');
    native.data.set(USER_KEY, '{"name":"Maria"}');
    const store = createSessionStore({ local, native });

    await store.bootstrap();

    expect(store.getToken()).toBe('passe');
    expect(store.getCurrentUser()).toEqual({ name: 'Maria' });
  });

  it('dado da pessoa ilegível não quebra o app', () => {
    const local = fakeLocal();
    local.setItem(USER_KEY, '{quebrado');
    const store = createSessionStore({ local });

    expect(store.getCurrentUser()).toBeNull();
  });
});

describe('regra de renovação (UC7)', () => {
  const now = 1_800_000_000;

  it('passe recém-criado não pede renovação', () => {
    expect(needsRefresh(tokenWith(now - 60, now - 60 + 90 * DAY), now)).toBe(false);
  });

  it('passe com mais de 1 dia pede renovação', () => {
    expect(needsRefresh(tokenWith(now - 2 * DAY, now + 88 * DAY), now)).toBe(true);
  });

  it('passe curto além da metade da validade pede renovação', () => {
    expect(needsRefresh(tokenWith(now - 150, now + 90), now)).toBe(true);
    expect(needsRefresh(tokenWith(now - 60, now + 180), now)).toBe(false);
  });

  it('passe ilegível não quebra e não pede renovação', () => {
    expect(needsRefresh('nada-a-ver', now)).toBe(false);
    expect(needsRefresh(null, now)).toBe(false);
    expect(readTokenTimes('a.b.c')).toBeNull();
  });
});

describe('renovação silenciosa (UC9)', () => {
  const now = 1_800_000_000;
  const oldToken = tokenWith(now - 2 * DAY, now + 88 * DAY);

  async function storeWithOldToken() {
    const native = fakeNative();
    const store = createSessionStore({ local: fakeLocal(), native });
    await store.save(oldToken, { name: 'Maria' });
    return { store, native };
  }

  it('grava o passe novo e a pessoa atualizada nos dois lugares', async () => {
    const { store, native } = await storeWithOldToken();
    const call = vi.fn().mockResolvedValue({ token: 'passe-novo', user: { name: 'Maria', color: 'azul' } });
    const refresher = createRefresher({ store, call, now: () => now });

    const user = await refresher.refreshIfNeeded();

    expect(user).toEqual({ name: 'Maria', color: 'azul' });
    expect(store.getToken()).toBe('passe-novo');
    expect(native.data.get(TOKEN_KEY)).toBe('passe-novo');
  });

  it('só uma renovação por vez', async () => {
    const { store } = await storeWithOldToken();
    let release;
    const call = vi.fn(
      () =>
        new Promise((resolve) => {
          release = () => resolve({ token: 'passe-novo', user: { name: 'Maria' } });
        })
    );
    const refresher = createRefresher({ store, call, now: () => now });

    const first = refresher.refreshIfNeeded();
    const second = refresher.refreshIfNeeded();
    release();
    await Promise.all([first, second]);

    expect(call).toHaveBeenCalledTimes(1);
  });

  it('falha de rede mantém a sessão como estava', async () => {
    const { store } = await storeWithOldToken();
    const call = vi.fn().mockRejectedValue(Object.assign(new Error('Sem conexão'), { network: true }));
    const refresher = createRefresher({ store, call, now: () => now });

    const user = await refresher.refreshIfNeeded();

    expect(user).toBeNull();
    expect(store.getToken()).toBe(oldToken);
  });

  it('passe novo não pede renovação nem chama o servidor', async () => {
    const store = createSessionStore({ local: fakeLocal() });
    await store.save(tokenWith(now - 60, now + 90 * DAY), { name: 'Maria' });
    const call = vi.fn();
    const refresher = createRefresher({ store, call, now: () => now });

    await refresher.refreshIfNeeded();

    expect(call).not.toHaveBeenCalled();
  });

  it('sem sessão não chama o servidor', async () => {
    const store = createSessionStore({ local: fakeLocal() });
    const call = vi.fn();
    const refresher = createRefresher({ store, call, now: () => now });

    await refresher.refreshIfNeeded();

    expect(call).not.toHaveBeenCalled();
  });
});

// Cópia da sessão que o programa do navegador (sw.js) lê para os botões do
// aviso (botoes-no-aviso, UC10).
function fakeShared() {
  const shared = { token: null, set: vi.fn(async (token) => { shared.token = token; }), clear: vi.fn(async () => { shared.token = null; }) };
  return shared;
}

describe('cópia da sessão para o programa do navegador (UC10)', () => {
  const now = 1_800_000_000;

  it('gravar a sessão grava a cópia', async () => {
    const shared = fakeShared();
    const store = createSessionStore({ local: fakeLocal(), shared });
    await store.save('passe-1', { name: 'Maria' });
    expect(shared.token).toBe('passe-1');
  });

  it('renovar o passe atualiza a cópia', async () => {
    const shared = fakeShared();
    const store = createSessionStore({ local: fakeLocal(), shared });
    await store.save(tokenWith(now - 2 * DAY, now + 88 * DAY), { name: 'Maria' });
    const call = vi.fn().mockResolvedValue({ token: 'passe-novo', user: { name: 'Maria' } });

    await createRefresher({ store, call, now: () => now }).refreshIfNeeded();

    expect(shared.token).toBe('passe-novo');
  });

  it('apagar a sessão apaga a cópia', async () => {
    const shared = fakeShared();
    const store = createSessionStore({ local: fakeLocal(), shared });
    await store.save('passe-1', { name: 'Maria' });
    await store.clear();
    expect(shared.token).toBeNull();
  });

  it('quem já estava logado ganha a cópia ao abrir o app', async () => {
    const local = fakeLocal();
    local.setItem(TOKEN_KEY, 'passe-antigo');
    const shared = fakeShared();
    await createSessionStore({ local, shared }).syncShared();
    expect(shared.token).toBe('passe-antigo');
  });

  it('falha na cópia não impede de entrar nem de sair', async () => {
    const shared = { set: vi.fn().mockRejectedValue(new Error('sem espaço')), clear: vi.fn().mockRejectedValue(new Error('x')) };
    const store = createSessionStore({ local: fakeLocal(), shared });
    await store.save('passe-1', { name: 'Maria' });
    expect(store.getToken()).toBe('passe-1');
    await store.clear();
    expect(store.getToken()).toBeNull();
  });
});

describe('voltar para onde estava', () => {
  it('devolve a tela do app de onde a pessoa veio', async () => {
    const { returnPathFrom } = await import('./session.js');
    expect(returnPathFrom({ from: '/app/tarefas?dia=2' })).toBe('/app/tarefas?dia=2');
  });

  it('sem origem, ou origem fora do app, vai para o início', async () => {
    const { returnPathFrom } = await import('./session.js');
    expect(returnPathFrom(null)).toBe('/app');
    expect(returnPathFrom({ from: '/login' })).toBe('/app');
    expect(returnPathFrom({ from: 'https://outro.site' })).toBe('/app');
  });
});
