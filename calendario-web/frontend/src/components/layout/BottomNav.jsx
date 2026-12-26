import { NavLink } from 'react-router-dom';
import { Icon } from '../ui/Icon.jsx';

// Barra inferior do celular (redesenho Lagoa): os destinos mais usados à mão
// do polegar, com a pílula no que está aberto. "Mais" abre a mesma gaveta
// lateral de sempre, com todos os módulos, Configurações e Sair.
const ITEMS = [
  { to: '/app', icon: 'home', label: 'Início', end: true },
  { to: '/app/calendario', icon: 'calendar', label: 'Agenda' },
  { to: '/app/habitos', icon: 'leaf', label: 'Hábitos' },
  { to: '/app/emocoes', icon: 'smile', label: 'Emoções' },
  { to: '/app/financeiro', icon: 'wallet', label: 'Contas' },
];

export function BottomNav({ onMore, moreOpen }) {
  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `bottom-nav-item${isActive ? ' is-active' : ''}`}
        >
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        className={`bottom-nav-item${moreOpen ? ' is-active' : ''}`}
        aria-expanded={moreOpen}
        onClick={onMore}
      >
        <Icon name="dots" />
        <span>Mais</span>
      </button>
    </nav>
  );
}
