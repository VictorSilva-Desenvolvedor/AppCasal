import { Link, useLocation } from 'react-router-dom';
import { Icon, Button } from '../ui/index.js';
import { SidebarNavItem } from './SidebarNavItem.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { UpcomingEventsList } from '../../features/calendar/UpcomingEventsList.jsx';
import { personColorFor, personTextColorFor } from '../../features/calendar/calendarUtils.js';
import { getAppSection } from './appSections.js';
import { APP_MODULES } from '../../constants/appModules.js';

function initialsOf(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// Na web (`web`, a partir de 769 px) a lateral é a margem da lagoa: fica
// fixa, começa pelo Início e recolhe para só os ícones pelo botão do topo
// dela (`onToggleCollapsed`). No celular segue sendo a gaveta do "Mais".
export function Sidebar({ collapsed, mobileOpen, offscreen = false, onCloseMobile, onQuickNewEvent, web = false, onToggleCollapsed }) {
  const { user, logout } = useAuth();
  const { users } = useCalendarData();
  const location = useLocation();
  const section = getAppSection(location.pathname);
  const isCalendarSection = section === 'calendario';

  const className = [
    'sidebar',
    collapsed && 'is-collapsed',
    mobileOpen && 'is-mobile-open',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    // Fora da tela (gaveta fechada no celular) ela some também do leitor de tela
    // e do Tab — senão o "Novo evento" escondido competia com o botão visível.
    <aside className={className} inert={offscreen} aria-hidden={offscreen || undefined}>
      <div className="sidebar-header">
        <div className="sidebar-brand-row">
          <Link to="/app" className="sidebar-title" title="Voltar para a tela inicial">
            <Icon name="heart" />
            <span className="sidebar-nav-label">AppCasal</span>
          </Link>
          {web && onToggleCollapsed && (
            <button
              type="button"
              className="sidebar-collapse"
              aria-label={collapsed ? 'Abrir a barra lateral' : 'Recolher a barra lateral'}
              title={collapsed ? 'Abrir a barra lateral' : 'Recolher a barra lateral'}
              aria-expanded={!collapsed}
              onClick={onToggleCollapsed}
            >
              <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} />
            </button>
          )}
        </div>
        <div className="sidebar-user-row">
          <div
            className="sidebar-avatar"
            aria-hidden="true"
            style={
              user && users.length
                ? {
                    background: personColorFor(users, user._id),
                    color: personTextColorFor(users, user._id),
                  }
                : undefined
            }
          >
            {user ? initialsOf(user.name) : ''}
          </div>
          <div className="sidebar-user sidebar-nav-label">{user ? `Olá, ${user.name}` : ''}</div>
        </div>
      </div>

      <div className="sidebar-scroll">
        <nav className="sidebar-nav" aria-label="Módulos do aplicativo">
          {web && (
            <SidebarNavItem to="/app" icon="home" end>
              Início
            </SidebarNavItem>
          )}
          {APP_MODULES.map((item) => (
            <SidebarNavItem key={item.to} to={item.to} icon={item.icon} onClick={onCloseMobile}>
              {item.label}
            </SidebarNavItem>
          ))}
        </nav>

        {/* Um botão direto (22/12/2026): a seção "Atalhos" com uma opção só
            não fazia sentido. No celular a Agenda já tem o "Novo evento"
            flutuante, então ele não aparece na gaveta (sem onQuickNewEvent). */}
        {isCalendarSection && onQuickNewEvent && (
          <Button block className="sidebar-new-event" onClick={onQuickNewEvent} title="Novo evento">
            <Icon name="plus" />
            <span className="sidebar-nav-label">Novo evento</span>
          </Button>
        )}

        {isCalendarSection && (
          <div className="sidebar-section">
            <h3>Próximos eventos</h3>
            <UpcomingEventsList />
          </div>
        )}
      </div>

      <Button variant="secondary" block className="sidebar-logout" onClick={logout} title="Sair">
        {web && <Icon name="arrow-right" />}
        <span className="sidebar-nav-label">Sair</span>
      </Button>
    </aside>
  );
}
