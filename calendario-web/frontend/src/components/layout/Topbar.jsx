import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon, IconButton } from '../ui/index.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useTheme } from '../../hooks/useTheme.js';
import { NotificationBell } from './NotificationBell.jsx';
import { GlobalSearchResults } from '../../features/calendar/GlobalSearchResults.jsx';
import { compareDateOnly, dateOnlyKey, matchesSearchTerm, personColorFor, personTextColorFor } from '../../features/calendar/calendarUtils.js';
import { CATEGORIES } from '../../constants/categories.js';

const GLOBAL_SEARCH_RESULT_LIMIT = 20;

// O casal no canto do cabeçalho da web: as duas bolinhas e os nomes.
function CoupleChip({ users, me }) {
  const ordered = [...users].sort((a, b) => (a._id === me ? -1 : b._id === me ? 1 : 0)).slice(0, 2);
  if (!ordered.length) return null;
  return (
    <div className="toolbar-couple">
      <span className="toolbar-couple-avatars" aria-hidden="true">
        {ordered.map((u) => (
          <span key={u._id} style={{ background: personColorFor(users, u._id), color: personTextColorFor(users, u._id) }}>
            {u.name?.[0]?.toUpperCase()}
          </span>
        ))}
      </span>
      <span className="toolbar-couple-names">{ordered.map((u) => u.name).join(' & ')}</span>
    </div>
  );
}

// `web` (a partir de 769 px): cabeçalho enxuto, sem o voltar e o menu do
// celular (a lateral fixa já leva ao Início e recolhe por conta própria); à
// direita o sino, o tema e o casal.
export function Topbar({ onToggleSidebar, showFilterBar, showSidebarToggle = true, web = false }) {
  const { events, users, filters, setFilters } = useCalendarData();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  // A busca de eventos só faz sentido no calendário, não em Configurações/Atividades.
  const isCalendarSection = location.pathname.startsWith('/app/calendario');

  const [query, setQuery] = useState('');
  const [dismissed, setDismissed] = useState(false);
  // No celular os filtros ficam recolhidos: abertos, empurravam o mês para baixo
  // da dobra (critique). No desktop a barra fica sempre visível (via CSS).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    function handleDocumentClick(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setDismissed(true);
      }
    }
    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, []);

  const trimmedQuery = query.trim();
  const resultsVisible = Boolean(trimmedQuery) && !dismissed;
  const results = resultsVisible
    ? events
        .filter((event) => matchesSearchTerm(event, trimmedQuery))
        .sort((a, b) => compareDateOnly(a.date, b.date))
        .slice(0, GLOBAL_SEARCH_RESULT_LIMIT)
    : [];

  function handleSelectResult(event) {
    const dateKey = dateOnlyKey(event.date);
    setQuery('');
    setDismissed(true);
    navigate('/app/calendario', { state: { openDateKey: dateKey } });
  }

  const activeFilterCount = [filters.creatorId, filters.category, filters.onlyWithAttachment].filter(Boolean)
    .length;

  function updateFilter(patch) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  return (
    <div className={`toolbar${web ? ' is-web' : ''}`}>
      <div className="toolbar-actions">
        {!web && (
        <button
          type="button"
          className="sidebar-toggle"
          title="Voltar para o início"
          aria-label="Voltar para o início"
          onClick={() => navigate('/app')}
        >
          <Icon name="chevron-left" />
        </button>
        )}

        {!web && showSidebarToggle && (
          <button
            type="button"
            className="sidebar-toggle"
            title="Mostrar/ocultar barra lateral"
            aria-label="Mostrar/ocultar barra lateral"
            onClick={onToggleSidebar}
          >
            <Icon name="menu" />
          </button>
        )}

        <NotificationBell />
        {web && (
          <>
            <IconButton
              className="toolbar-theme"
              title={isDark ? 'Usar tema claro' : 'Usar tema escuro'}
              aria-label={isDark ? 'Usar tema claro' : 'Usar tema escuro'}
              onClick={toggleTheme}
            >
              <Icon name={isDark ? 'sun' : 'moon'} />
            </IconButton>
            <CoupleChip users={users} me={String(user?._id ?? user?.id ?? '')} />
          </>
        )}
      </div>

      {isCalendarSection && (
        <div className="global-search" ref={searchRef}>
          <input
            type="text"
            placeholder="Buscar eventos"
            aria-label="Buscar eventos em qualquer data"
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setDismissed(false);
            }}
          />
          {resultsVisible && <GlobalSearchResults results={results} onSelect={handleSelectResult} />}
        </div>
      )}

      {showFilterBar && (
        <button
          type="button"
          className={`filter-toggle${activeFilterCount ? ' has-active' : ''}`}
          aria-expanded={filtersOpen}
          aria-controls="calendar-filter-bar"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <Icon name="menu" />
          {activeFilterCount ? `Filtros (${activeFilterCount})` : 'Filtros'}
        </button>
      )}

      {showFilterBar && (
        <div id="calendar-filter-bar" className={`filter-bar card${filtersOpen ? ' is-open' : ''}`}>
          {/* Busca de texto fica só na barra de cima ("Buscar eventos"): duas buscas confundiam. */}
          <select aria-label="Filtrar por usuário" value={filters.creatorId} onChange={(event) => updateFilter({ creatorId: event.target.value })}>
            <option value="">Todos os usuários</option>
            {users.map((user) => (
              <option key={user._id} value={user._id}>
                {user.name}
              </option>
            ))}
          </select>
          <select aria-label="Filtrar por categoria" value={filters.category} onChange={(event) => updateFilter({ category: event.target.value })}>
            <option value="">Todas as categorias</option>
            {Object.entries(CATEGORIES).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </select>
          <label className="filter-chip flex items-center gap-2 whitespace-nowrap rounded-full border border-border px-3 py-1.5 text-sm text-text-muted cursor-pointer transition-colors hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-white">
            <input
              type="checkbox"
              className="sr-only"
              checked={filters.onlyWithAttachment}
              onChange={(event) => updateFilter({ onlyWithAttachment: event.target.checked })}
            />
            <Icon name={filters.onlyWithAttachment ? 'check-circle' : 'paperclip'} className="h-4 w-4" />
            Só com anexo
          </label>
        </div>
      )}
    </div>
  );
}
