import { useMediaQuery } from './useMediaQuery.js';
import { LAYOUT_QUERIES } from './layout.js';

// 'mobile' | 'tablet' | 'desktop', seguindo a largura da janela (layout.js).
export function useLayout() {
  const mobile = useMediaQuery(LAYOUT_QUERIES.mobile);
  const desktop = useMediaQuery(LAYOUT_QUERIES.desktop);
  if (mobile) return 'mobile';
  return desktop ? 'desktop' : 'tablet';
}
