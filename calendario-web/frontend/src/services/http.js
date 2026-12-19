import { isSessionRejection } from './session.js';

// Função de chamadas ao servidor. Fica separada de api.js (que conhece o
// navegador e o Capacitor) para poder ser testada sem navegador.
//
// Recusa de sessão (401 com o código fixo): apaga a sessão nos dois lugares,
// espera a limpeza terminar e só então avisa quem está escutando, uma vez só.
//
// `isVisible()` diz se o app está na tela: o servidor usa o cabeçalho
// X-App-Visible para o "visto por último" da medição dos avisos.
export function createRequest({ baseUrl, store, events, fetchImpl, isVisible = () => false }) {
  return async function request(path, { method = 'GET', body, isForm = false } = {}) {
    const headers = {};
    const token = store.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (token && isVisible()) headers['X-App-Visible'] = '1';
    if (!isForm && body !== undefined) headers['Content-Type'] = 'application/json';

    // fetch rejeita com "Failed to fetch"/"NetworkError" (texto do navegador, em
    // inglês) quando o servidor está fora ou a rede caiu — esse texto chega cru
    // aos avisos de erro das telas, então traduzimos aqui, na origem.
    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers,
        body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      const error = new Error('Sem conexão com o servidor. Verifique sua internet e tente de novo.');
      error.network = true;
      throw error;
    }

    if (response.status === 204) return null;

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (isSessionRejection(response.status, data)) {
        await store.clear();
        events.emitExpired();
        const error = new Error('Sua sessão expirou. Entre de novo.');
        error.status = 401;
        error.sessionExpired = true;
        throw error;
      }

      // 5xx sem mensagem da API vira texto pra gente: "Erro na requisição (500)"
      // não dizia se tinha salvo nem o que fazer.
      const fallback =
        response.status >= 500
          ? 'O servidor não respondeu agora e nada foi salvo. Tente de novo em instantes.'
          : `Não foi possível concluir a ação (erro ${response.status}).`;
      const error = new Error((data && data.message) || fallback);
      error.status = response.status;
      throw error;
    }

    return data;
  };
}
