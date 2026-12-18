import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { readItemLink, withoutItemLink } from '../lib/itemLink.js';

const HIGHLIGHT_MS = 4000;

// Item vindo do endereço de um aviso (`?item=<id>`): quando a lista da tela
// está pronta, devolve o identificador a destacar, rola até o elemento com
// `data-item-id` igual e apaga o destaque depois de alguns segundos. Tira o
// item do endereço, para não destacar de novo ao recarregar.
export function useItemHighlight(kind, ready) {
  const location = useLocation();
  const navigate = useNavigate();
  const [highlightId, setHighlightId] = useState(null);

  useEffect(() => {
    if (!ready) return;
    const link = readItemLink(location.pathname, location.search);
    if (!link || link.kind !== kind) return;
    setHighlightId(link.id);
    navigate(`${location.pathname}${withoutItemLink(location.search)}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, location.key]);

  useEffect(() => {
    if (!highlightId) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    // Espera a tela redesenhar (a tela pode trocar de aba para mostrar o item).
    const scrollTimer = setTimeout(() => {
      const selector = `[data-item-id="${window.CSS?.escape ? CSS.escape(highlightId) : highlightId}"]`;
      document.querySelector(selector)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }, 80);
    const clearTimer = setTimeout(() => setHighlightId(null), HIGHLIGHT_MS);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [highlightId]);

  return highlightId;
}
