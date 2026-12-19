import { useEffect, useState } from 'react';
import { WatchlistCard } from './WatchlistCard.jsx';
import { SECTIONS, groupIntoSections } from './watchlistUtils.js';

// Lista enxuta: "Para ver", "Vendo" e "Vistos", de cima para baixo, sem
// arrastar. "Vistos" começa recolhida, com o contador; abre sozinha quando o
// item destacado (aviso) está nela.
export function WatchlistList({ items, ratingsByItem, users, currentUserId, highlightId, openSection, isSaving, ...cardProps }) {
  const sections = groupIntoSections(items, ratingsByItem, currentUserId);
  const [watchedOpen, setWatchedOpen] = useState(false);
  useEffect(() => {
    if (openSection === 'vistos') setWatchedOpen(true);
  }, [openSection, highlightId]);
  const showWatched = watchedOpen;

  return (
    <div className="watchlist-list">
      {SECTIONS.map((section) => {
        const list = sections[section.key];
        const collapsible = section.key === 'vistos';
        const open = !collapsible || showWatched;
        const headingId = `watchlist-section-${section.key}`;
        return (
          <section key={section.key} className={`watchlist-column watchlist-column--${section.status.replace(/_/g, '-')}`} aria-labelledby={headingId}>
            <h3 id={headingId}>
              {collapsible ? (
                <button
                  type="button"
                  className="watchlist-section-toggle"
                  aria-expanded={open}
                  onClick={() => setWatchedOpen(!showWatched)}
                >
                  {section.label} <span className="watchlist-column-count">{list.length}</span>
                </button>
              ) : (
                <>
                  {section.label} <span className="watchlist-column-count">{list.length}</span>
                </>
              )}
            </h3>
            {open && (
              <div className="watchlist-column-list">
                {list.length === 0 ? (
                  <p className="watchlist-empty">Nada por aqui ainda</p>
                ) : (
                  list.map((item) => (
                    <WatchlistCard
                      key={item._id}
                      item={item}
                      ratings={ratingsByItem.get(item._id) || []}
                      users={users}
                      currentUserId={currentUserId}
                      highlighted={item._id === highlightId}
                      saving={isSaving ? isSaving(item._id) : false}
                      {...cardProps}
                    />
                  ))
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
