// Endereço do item vindo de um aviso (costuras.md, "Endereço do item"): a tela
// + `?item=<id>` e, para compromisso, `&dia=<AAAA-MM-DD>`. Montado no backend
// por services/notify/itemLink.js.
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SCREEN_KIND = {
  '/app/calendario': 'event',
  '/app/habitos': 'habit',
  '/app/tarefas': 'task',
  '/app/watchlist': 'watchlist',
  '/app/emocoes': 'emotion',
};

// Lê o item do endereço. Devolve { kind, id, day } ou null quando não há item.
// `kind` vem da tela ('event', 'habit', 'task', 'watchlist', 'emotion' ou null em outra tela); `day`
// só vem quando é uma data válida.
export function readItemLink(pathname = '', search = '') {
  const params = new URLSearchParams(search);
  const id = (params.get('item') || '').trim();
  if (!id) return null;
  const rawDay = params.get('dia') || '';
  return {
    kind: SCREEN_KIND[pathname] || null,
    id,
    day: DAY_PATTERN.test(rawDay) ? rawDay : null,
  };
}

// O mesmo endereço sem `item` e `dia`, para o item não abrir de novo ao
// recarregar a tela. Mantém os outros parâmetros.
export function withoutItemLink(search = '') {
  const params = new URLSearchParams(search);
  params.delete('item');
  params.delete('dia');
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}
