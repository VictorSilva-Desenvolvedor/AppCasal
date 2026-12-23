// Sinal único "o app abriu por um aviso" (emocoes-popup; costuras.md). Telas
// que não devem se intrometer quando a pessoa chegou por um aviso (a folha de
// emoções) perguntam aqui. Duas fontes:
// - Android: o ouvinte do toque no aviso (hooks/useFcmRegistration.js) chama
//   `noticeSignal.mark()` e navega com `state.fromNotice`.
// - Navegador: o programa dos avisos (public/sw.js) abre o endereço do aviso
//   com a marca `de=aviso`; o endereço com `?item=` também conta.
// O sinal vale até o app sair da tela (quem liga isso é `installNoticeSignal`).

export const NOTICE_PARAM = 'de';
export const NOTICE_VALUE = 'aviso';
// `/app?emocao=1`: a tela inicial abre a folha de emoções direto (aviso
// G.como-esta).
export const EMOTION_SHEET_PARAM = 'emocao';

export function openedByNoticeFrom({ state = null, search = '' } = {}) {
  if (state?.fromNotice === true) return true;
  const params = new URLSearchParams(search);
  if (params.get(NOTICE_PARAM) === NOTICE_VALUE) return true;
  return Boolean((params.get('item') || '').trim());
}

export function wantsEmotionSheet(search = '') {
  return new URLSearchParams(search).get(EMOTION_SHEET_PARAM) === '1';
}

// O endereço sem as marcas de abertura, para não valerem de novo ao recarregar.
export function withoutOpenParams(search = '') {
  const params = new URLSearchParams(search);
  params.delete(NOTICE_PARAM);
  params.delete(EMOTION_SHEET_PARAM);
  // `?marcar=...`: a folha marcável do aviso com tarefas (botoes-no-aviso).
  params.delete('marcar');
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

// O endereço do aviso com a marca. public/sw.js tem uma cópia desta regra
// (o programa do navegador não importa módulos).
export function withNoticeMark(link) {
  const target = link || '/app';
  const sep = target.includes('?') ? '&' : '?';
  return `${target}${sep}${NOTICE_PARAM}=${NOTICE_VALUE}`;
}

export function createNoticeSignal(initialSearch = '') {
  let marked = openedByNoticeFrom({ search: initialSearch });
  return {
    mark() {
      marked = true;
    },
    reset() {
      marked = false;
    },
    active() {
      return marked;
    },
  };
}

export const noticeSignal = createNoticeSignal(typeof window !== 'undefined' ? window.location.search : '');

// Liga o fim do sinal ao app sair da tela. Chamada uma vez, na entrada.
export function installNoticeSignal(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return;
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') noticeSignal.reset();
  });
}
