// Os três arranjos do app (22/12/2026: versão web). O celular é o desenho de
// origem (topo curvo, barra inferior); a partir de 769 px entra a casca web
// (lateral fixa no musgo, cabeçalho enxuto) e, a partir de 1024 px, as telas
// abrem em colunas. O corte de 768 px é o mesmo de sempre da barra inferior.
export const LAYOUT_QUERIES = {
  mobile: '(max-width: 768px)',
  desktop: '(min-width: 1024px)',
};

export function layoutForWidth(width) {
  if (width <= 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}
