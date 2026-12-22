import { NavLink } from 'react-router-dom';
import { Icon } from '../ui/Icon.jsx';

// O rótulo vai num <span> para a lateral recolhida da web (só ícones)
// escondê-lo da vista sem tirá-lo do leitor de tela.
export function SidebarNavItem({ to, icon, end = false, onClick, children }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      title={typeof children === 'string' ? children : undefined}
      className={({ isActive }) => `sidebar-nav-item no-underline${isActive ? ' is-active' : ''}`}
    >
      <Icon name={icon} />
      <span className="sidebar-nav-label">{children}</span>
    </NavLink>
  );
}
