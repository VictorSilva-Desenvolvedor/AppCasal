// Seção de cada endereço: decide o que a barra lateral mostra (os atalhos do
// calendário só aparecem na seção do calendário). Endereços de módulos que
// saíram (enxugar-modulos) não têm seção própria e caem no padrão.
export function getAppSection(pathname) {
  if (pathname === '/app' || pathname === '/app/') return 'inicio';
  if (pathname.startsWith('/app/financeiro')) return 'financeiro';
  if (pathname.startsWith('/app/emocoes')) return 'emocoes';
  if (pathname.startsWith('/app/habitos')) return 'habitos';
  if (pathname.startsWith('/app/watchlist')) return 'watchlist';
  if (pathname.startsWith('/app/tarefas')) return 'tarefas';
  if (pathname.startsWith('/app/veiculos')) return 'veiculos';
  if (pathname.startsWith('/app/configuracoes')) return 'configuracoes';
  return 'calendario';
}
