import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { backStack } from '../../hooks/backStack.js';
import { createAskedStore, decideEmotionAsk, periodSlot } from '../emocoes/emocoesUtils.js';
import { noticeSignal, openedByNoticeFrom, wantsEmotionSheet, withoutOpenParams } from '../../lib/noticeOpen.js';

// Folga depois de a faixa "hoje" carregar (ou de o app voltar à tela) antes de
// decidir: no Android, o toque no aviso pode chegar um instante depois.
const SETTLE_MS = 1500;

function localStore() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const askedStore = createAskedStore(
  localStore() ?? { getItem: () => null, setItem: () => {}, removeItem: () => {} },
);

// Campo de texto com o foco: a pessoa está escrevendo (teclado aberto).
function typing() {
  const el = document.activeElement;
  if (!el) return false;
  return el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['button', 'checkbox', 'radio'].includes(el.type)) || el.isContentEditable;
}

// Quem decide e mostra a folha de emoções na tela inicial (emocoes-popup).
// `ready`: a faixa "hoje" terminou de carregar. `busy()`: algo da própria tela
// que conta como "por cima" sem ser folha (pergunta do robô em destaque,
// resposta em andamento). Devolve a folha aberta e quem a abre/fecha.
export function useEmotionAsk({ userId, ready, busy }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState({ open: false, auto: false });
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const sheetOpenRef = useRef(false);
  sheetOpenRef.current = sheet.open;

  // Marcas do endereço: `de=aviso`/`?item=`/`state.fromNotice` alimentam o
  // sinal; `emocao=1` (aviso "Como você está?") abre a folha direto.
  const [askedByLink, setAskedByLink] = useState(false);
  useEffect(() => {
    if (openedByNoticeFrom({ state: location.state, search: location.search })) noticeSignal.mark();
    if (wantsEmotionSheet(location.search)) setAskedByLink(true);
    const clean = withoutOpenParams(location.search);
    if (clean !== location.search) navigate(`${location.pathname}${clean}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => {
    if (!askedByLink || !ready || !userId) return;
    setAskedByLink(false);
    askedStore.mark(userId, periodSlot(new Date()).key);
    setSheet({ open: true, auto: true });
  }, [askedByLink, ready, userId]);

  const check = useCallback(async () => {
    if (!userId || sheetOpenRef.current) return;
    const slot = periodSlot(new Date());
    // Já perguntado nesta faixa: nem consulta o servidor.
    if (askedStore.read(userId) === slot.key) return;
    let alreadyLogged = null;
    try {
      const entries = await api.getEmotionEntries({ user: userId, day: slot.day, period: slot.period });
      alreadyLogged = entries.length > 0;
    } catch {
      alreadyLogged = null;
    }
    if (document.visibilityState !== 'visible' || sheetOpenRef.current) return;
    const ask = decideEmotionAsk({
      store: askedStore,
      userId,
      slotKey: slot.key,
      alreadyLogged,
      openedByNotice: noticeSignal.active(),
      somethingOpen: backStack.size() > 0 || typing() || Boolean(busyRef.current?.()),
    });
    if (ask) setSheet({ open: true, auto: true });
  }, [userId]);

  // Ao montar (depois de a faixa carregar) e a cada volta do app à tela.
  useEffect(() => {
    if (!ready || !userId) return undefined;
    let timer = null;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(check, SETTLE_MS);
    }
    function onVisibility() {
      if (document.visibilityState === 'visible') schedule();
      else clearTimeout(timer);
    }
    if (document.visibilityState === 'visible') schedule();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ready, userId, check]);

  const open = useCallback(() => setSheet({ open: true, auto: false }), []);
  const close = useCallback(() => setSheet({ open: false, auto: false }), []);

  return { open: sheet.open, auto: sheet.auto, openSheet: open, closeSheet: close };
}
