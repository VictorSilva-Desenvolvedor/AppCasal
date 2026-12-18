// Cópia da sessão para o programa do navegador (public/sw.js), que não
// enxerga o localStorage. Fica no Cache Storage, que os dois leem. O sw.js
// lê do mesmo nome e endereço: mudar aqui é mudar lá também.
export const SHARED_SESSION_CACHE = 'appcasal-sessao';
export const SHARED_SESSION_URL = '/__sessao__';

export function createSharedSession({ cacheStorage, apiBase }) {
  if (!cacheStorage) return null;
  return {
    async set(token) {
      const cache = await cacheStorage.open(SHARED_SESSION_CACHE);
      const body = JSON.stringify({ token, apiBase });
      await cache.put(SHARED_SESSION_URL, new Response(body, { headers: { 'Content-Type': 'application/json' } }));
    },
    async clear() {
      await cacheStorage.delete(SHARED_SESSION_CACHE);
    },
  };
}
