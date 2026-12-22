import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';
import { BottomNav } from './BottomNav.jsx';
import { useLayout } from '../../hooks/useLayout.js';
import { useTheme } from '../../hooks/useTheme.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { HeartLoader } from '../ui/HeartLoader.jsx';
import { RouteErrorBoundary } from './RouteErrorBoundary.jsx';

// A URL vai direto para dentro de `url("...")` num style inline, então só
// aceitamos endereços http(s)/data sem aspas, parênteses ou espaços — assim
// nada consegue "escapar" do valor e injetar outras declarações CSS.
const SAFE_BACKGROUND_URL = /^(https?:\/\/|data:image\/)[^"'()\\\s]+$/i;

function toCssBackgroundImage(url) {
  const value = (url || '').trim();
  return SAFE_BACKGROUND_URL.test(value) ? `url("${value}")` : null;
}

function AppMainContent() {
  const { loading } = useCalendarData();
  const location = useLocation();
  if (loading) return <HeartLoader label="Carregando seus dados..." />;
  return (
    <RouteErrorBoundary key={location.pathname}>
      <Outlet />
    </RouteErrorBoundary>
  );
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const layout = useLayout();
  const isMobile = layout === 'mobile';
  const isInicio = location.pathname === '/app';
  const { sidebarCollapsed: collapsed, setSidebarCollapsed: setCollapsed, background } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobile) setMobileOpen(false);
  }, [isMobile]);

  function handleToggleSidebar() {
    if (isMobile) setMobileOpen((open) => !open);
    else setCollapsed(!collapsed);
  }

  const showFilterBar = location.pathname.startsWith('/app/calendario');
  // Navegação igual em todas as telas (PRODUCT.md: todos os módulos têm o mesmo
  // peso). Antes Financeiro, Resumo, Veículos, Atualizações e Atividades ficavam
  // sem a lateral, e as personas do swarm tinham que voltar ao lobby para trocar
  // de módulo (decisão revista em 2026-10-16).
  const showSidebar = true;

  function handleQuickNewEvent() {
    navigate('/app/calendario', { state: { quickNewEvent: true } });
  }

  const backgroundImage = toCssBackgroundImage(background);

  // No celular o Início é a tela de sempre, sem casca (topo curvo, a própria
  // barra inferior e "A casa").
  if (isMobile && isInicio) return <Outlet />;

  return (
    <div
      className={`app-shell${backgroundImage ? ' has-custom-background' : ''}${isMobile ? ' has-bottom-nav' : ` is-web is-${layout}`}${isInicio ? ' is-inicio' : ''}`}
      style={backgroundImage ? { '--app-background-image': backgroundImage } : undefined}
    >
      {showSidebar && (
        <>
          <Sidebar
            collapsed={collapsed}
            mobileOpen={mobileOpen}
            offscreen={isMobile && !mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
            onQuickNewEvent={isMobile ? undefined : handleQuickNewEvent}
            web={!isMobile}
            onToggleCollapsed={() => setCollapsed(!collapsed)}
          />
          <div
            className={`sidebar-backdrop${mobileOpen ? ' is-visible' : ''}`}
            onClick={() => setMobileOpen(false)}
          />
        </>
      )}

      <main className="main-content">
        <Topbar
          onToggleSidebar={handleToggleSidebar}
          showFilterBar={showFilterBar}
          showSidebarToggle={showSidebar}
          web={!isMobile}
        />
        <AppMainContent />
      </main>

      {isMobile && <BottomNav moreOpen={mobileOpen} onMore={() => setMobileOpen((open) => !open)} />}
    </div>
  );
}
