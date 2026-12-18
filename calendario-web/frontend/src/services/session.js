// Sessão do aparelho: o passe (token) e os dados da pessoa.
//
// Mora em dois lugares: no armazenamento do navegador e, no Android, numa
// gaveta nativa (Preferences) que o sistema não despeja. Este módulo não
// importa nada do navegador nem do Capacitor: quem usa passa os dois
// armazenamentos, o que deixa as regras testáveis sem navegador.

export const TOKEN_KEY = 'calendario_token';
export const USER_KEY = 'calendario_user';

// Código que só o porteiro do servidor manda ao recusar uma sessão. Senha
// errada no login também é 401, mas sem este código.
export const SESSION_INVALID = 'SESSION_INVALID';

const DAY_SECONDS = 24 * 60 * 60;

// local: { getItem, setItem, removeItem } (síncrono, como o localStorage).
// native: { get(key), set(key, value), remove(key) } assíncrono, ou null
// quando não há gaveta nativa (navegador comum).
// shared: { set(token), clear() } assíncrono, ou null: uma cópia do passe num
// lugar que o programa do navegador (sw.js) consegue ler, para os botões do
// aviso agirem sem abrir o app (botoes-no-aviso). Falha nela nunca impede
// ninguém de entrar ou sair.
export function createSessionStore({ local, native = null, shared = null }) {
  const copyToShared = (token) => (shared ? Promise.resolve().then(() => shared.set(token)).catch(() => {}) : Promise.resolve());
  const clearShared = () => (shared ? Promise.resolve().then(() => shared.clear()).catch(() => {}) : Promise.resolve());

  function getToken() {
    return local.getItem(TOKEN_KEY);
  }

  function getCurrentUser() {
    const raw = local.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  async function save(token, user) {
    const userRaw = JSON.stringify(user);
    local.setItem(TOKEN_KEY, token);
    local.setItem(USER_KEY, userRaw);
    if (native) {
      await Promise.all([native.set(TOKEN_KEY, token), native.set(USER_KEY, userRaw)]);
    }
    await copyToShared(token);
  }

  // Só termina depois de a gaveta nativa ser limpa: se a tela mudasse antes,
  // a próxima abertura do Android restauraria o passe morto.
  async function clear() {
    local.removeItem(TOKEN_KEY);
    local.removeItem(USER_KEY);
    if (native) {
      await Promise.all([native.remove(TOKEN_KEY), native.remove(USER_KEY)]);
    }
    await clearShared();
  }

  // Atualiza os dados da pessoa nos dois lugares. Devolve na hora os dados
  // novos (a tela não espera) e a promessa da gravação nativa.
  function updateUser(patch) {
    const user = { ...getCurrentUser(), ...patch };
    const userRaw = JSON.stringify(user);
    local.setItem(USER_KEY, userRaw);
    const saved = native ? native.set(USER_KEY, userRaw) : Promise.resolve();
    return { user, saved };
  }

  // No Android, se o navegador embutido perdeu a memória, copia de volta a
  // sessão guardada na gaveta nativa.
  async function bootstrap() {
    if (!native || getToken()) return;
    const [token, userRaw] = await Promise.all([native.get(TOKEN_KEY), native.get(USER_KEY)]);
    if (token && userRaw) {
      local.setItem(TOKEN_KEY, token);
      local.setItem(USER_KEY, userRaw);
    }
  }

  // Quem já estava logado antes da cópia existir ganha a cópia ao abrir o app.
  function syncShared() {
    const token = getToken();
    return token ? copyToShared(token) : Promise.resolve();
  }

  return { getToken, getCurrentUser, save, clear, updateUser, bootstrap, syncShared };
}

// Lê as datas de dentro do passe sem conferir a assinatura (isso é papel do
// servidor). Devolve null se o passe não puder ser lido.
export function readTokenTimes(token) {
  if (typeof token !== 'string') return null;
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload.iat !== 'number' || typeof payload.exp !== 'number') return null;
    return { issuedAt: payload.iat, expiresAt: payload.exp };
  } catch {
    return null;
  }
}

// "Este passe precisa ser renovado?" Sim quando tem mais de 1 dia ou já passou
// da metade da validade. O relógio do aparelho só decide quando pedir: quem
// decide se a sessão acabou é sempre o servidor.
export function needsRefresh(token, nowSeconds = Math.floor(Date.now() / 1000)) {
  const times = readTokenTimes(token);
  if (!times) return false;
  const age = nowSeconds - times.issuedAt;
  const halfLife = (times.expiresAt - times.issuedAt) / 2;
  return age > DAY_SECONDS || age > halfLife;
}

// Recusa de sessão: 401 com o código fixo. Qualquer outro erro (senha errada,
// 403, 404, 5xx, falta de rede) não desloga ninguém.
export function isSessionRejection(status, body) {
  return status === 401 && Boolean(body) && body.code === SESSION_INVALID;
}

// Aviso de "a sessão acabou" entre a função de chamadas (fora do React) e
// quem estiver escutando (o AuthContext). Dispara uma vez por sessão, mesmo
// com várias recusas juntas; volta a valer quando uma sessão nova é gravada.
export function createSessionEvents() {
  const listeners = new Set();
  let fired = false;

  function onExpired(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function emitExpired() {
    if (fired) return false;
    fired = true;
    listeners.forEach((listener) => listener());
    return true;
  }

  function reset() {
    fired = false;
  }

  return { onExpired, emitExpired, reset };
}

// Renovação silenciosa. `call` pede o passe novo ao servidor e devolve
// { token, user }. Só uma renovação por vez; falha de rede ou de servidor
// mantém a sessão como está (a recusa é tratada pela função de chamadas).
export function createRefresher({ store, call, now = () => Math.floor(Date.now() / 1000) }) {
  let inFlight = null;

  async function run() {
    try {
      const data = await call();
      if (!data || !data.token || !data.user) return null;
      await store.save(data.token, data.user);
      return data.user;
    } catch {
      return null;
    }
  }

  function refreshIfNeeded() {
    const token = store.getToken();
    if (!token || !needsRefresh(token, now())) return Promise.resolve(null);
    if (!inFlight) {
      inFlight = run().finally(() => {
        inFlight = null;
      });
    }
    return inFlight;
  }

  return { refreshIfNeeded };
}

// Para onde levar a pessoa depois de entrar: a tela de onde ela veio, se for
// uma tela do app; senão, o início.
export function returnPathFrom(state) {
  const from = state && typeof state.from === 'string' ? state.from : '';
  return from.startsWith('/app') ? from : '/app';
}
