import { createContext, useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { api } from '../services/api.js';
import { forgetThisDevice } from '../services/deviceRegistration.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => api.getCurrentUser());
  // No mobile empacotado, o localStorage pode ter sido despejado pelo
  // WebView desde a última abertura — enquanto isso, não deixamos as rotas
  // decidirem "não autenticado" ainda (ver ProtectedRoute/PublicOnlyRoute).
  const [loading, setLoading] = useState(() => Capacitor.isNativePlatform());
  // Verdadeiro quando a pessoa caiu na tela de entrar porque o servidor
  // recusou a sessão; a tela de entrar mostra o aviso e limpa a marca.
  const [sessionExpired, setSessionExpired] = useState(false);

  // Renovação silenciosa: troca o passe por um novo e atualiza os dados da
  // pessoa na tela. Se falhar por rede, nada muda.
  const refresh = useCallback(async () => {
    const fresh = await api.refreshSession();
    if (fresh) setUser(fresh);
  }, []);

  // Abertura do app: no Android, primeiro restaura a sessão da gaveta nativa;
  // depois tenta renovar.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      refresh();
      return;
    }
    api
      .bootstrapSession()
      .then(() => setUser(api.getCurrentUser()))
      .finally(() => setLoading(false))
      .then(refresh);
  }, [refresh]);

  // Volta do segundo plano: no navegador, pela visibilidade da aba; no
  // Android, também pelo evento de retomada do app, que dispara mesmo quando
  // o navegador embutido não avisa.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible') refresh();
    }
    document.addEventListener('visibilitychange', onVisible);

    let handle;
    let cancelled = false;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('resume', refresh).then((h) => {
        if (cancelled) h.remove();
        else handle = h;
      });
    }

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      handle?.remove();
    };
  }, [refresh]);

  // A função de chamadas avisa quando o servidor recusou a sessão (já apagada
  // nos dois lugares). As rotas protegidas então levam para a tela de entrar.
  useEffect(
    () =>
      api.onSessionExpired(() => {
        setSessionExpired(true);
        setUser(null);
      }),
    []
  );

  const login = useCallback(async ({ name, password }) => {
    const data = await api.login({ name, password });
    setSessionExpired(false);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async ({ name, password, coupleCode }) => {
    const data = await api.register({ name, password, coupleCode });
    setSessionExpired(false);
    setUser(data.user);
    return data;
  }, []);

  // Entrar no espaço do parceiro troca o time: sessão nova e recarga dos dados.
  const joinCouple = useCallback(async (code) => {
    const data = await api.joinCouple(code);
    setUser(data.user);
    return data;
  }, []);

  // A tela só muda depois de a sessão ser apagada nos dois lugares. Antes,
  // com a sessão ainda valendo, desregistra este aparelho dos avisos.
  const logout = useCallback(async () => {
    await forgetThisDevice();
    await api.logout();
    setSessionExpired(false);
    setUser(null);
  }, []);

  const updateCurrentUser = useCallback((patch) => {
    const updated = api.updateCurrentUser(patch);
    setUser(updated);
    return updated;
  }, []);

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  const value = {
    user,
    isAuthenticated: Boolean(user && api.getToken()),
    loading,
    sessionExpired,
    clearSessionExpired,
    login,
    register,
    joinCouple,
    logout,
    updateCurrentUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
