import { useEffect, useRef, useState } from 'react';
import { Icon, IconButton } from '../../components/ui/index.js';
import { personColorFor, personTextColorFor } from '../calendar/calendarUtils.js';
import { TYPE_META, RATING_SCALE, ratingByUser, isFullyRated, initialOf, nextStatus, needsMyRating } from './watchlistUtils.js';

function HeartsDisplay({ hearts }) {
  return (
    <span className="watchlist-hearts" aria-label={`${hearts} de 5 corações`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name={n <= hearts ? 'heart-filled' : 'heart'} />
      ))}
    </span>
  );
}

export function WatchlistCard({
  item,
  ratings,
  users,
  currentUserId,
  highlighted,
  saving,
  onAdvance,
  onDelete,
  onRate,
}) {
  const meta = TYPE_META[item.type] || TYPE_META.filme;
  const authorName = item.creator?.name || 'desconhecido';
  const authorColor = item.creator ? personColorFor(users, item.creator._id) : 'var(--watch-vinho)';
  const authorTextColor = item.creator ? personTextColorFor(users, item.creator._id) : '#fff';
  const canRate = item.status === 'visto_ouvido';
  const fullyRated = canRate && isFullyRated(ratings, users);
  const missingMine = needsMyRating(item, ratings, currentUserId);

  const wasFullyRatedRef = useRef(fullyRated);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    const wasFullyRated = wasFullyRatedRef.current;
    wasFullyRatedRef.current = fullyRated;
    if (fullyRated && !wasFullyRated) {
      setCelebrate(true);
      const timer = setTimeout(() => setCelebrate(false), 1400);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [fullyRated]);

  const classes = [
    'card',
    'watchlist-card',
    item.posterUrl && 'has-poster',
    highlighted && 'is-highlighted',
    missingMine && 'is-missing-my-rating',
    fullyRated && 'is-fully-rated',
    celebrate && 'watchlist-celebrate',
    saving && 'is-saving',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} data-type={item.type} data-item-id={item._id} style={{ '--watch-type-color': `var(${meta.colorVar})` }}>
      {item.posterUrl && <img className="watchlist-card-poster" src={item.posterUrl} alt="" aria-hidden="true" />}

      <span className="watchlist-card-badge" aria-hidden="true">
        {meta.emoji}
      </span>

      <IconButton
        className="watchlist-card-delete"
        aria-label={`Remover ${item.title}`}
        loading={saving}
        onClick={() => onDelete(item)}
      >
        <Icon name="trash" />
      </IconButton>

      <h4 className="watchlist-card-title">{item.title}</h4>

      {missingMine && <span className="watchlist-missing-rating">Falta a sua nota</span>}

      {(item.genres?.length > 0 || item.duration || item.rating != null) && (
        <div className="watchlist-card-meta">
          {item.genres?.slice(0, 2).map((genre) => (
            <span key={genre} className="watchlist-genre-chip">
              {genre}
            </span>
          ))}
          {item.duration && <span>{item.duration}</span>}
          {item.rating != null && (
            <span>
              ★ {item.rating}/{RATING_SCALE[item.type] ?? 10}
            </span>
          )}
        </div>
      )}

      {item.note && <p className="watchlist-card-note">"{item.note}"</p>}

      <div className="watchlist-card-footer">
        <span className="watchlist-card-author">
          <span
            className="watchlist-avatar"
            style={{ '--author-color': authorColor, '--author-text-color': authorTextColor }}
          >
            {initialOf(authorName)}
          </span>
          sugerido por {authorName}
        </span>
      </div>

      {!canRate && (
        <div className="watchlist-card-actions">
          {nextStatus(item.status, 'start') && (
            <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => onAdvance(item, 'start')}>
              Começar
            </button>
          )}
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => onAdvance(item, 'watched')}>
            Marcar como visto
          </button>
        </div>
      )}

      {canRate && (
        <div className="watchlist-card-ratings">
          {users.map((u) => {
            const rating = ratingByUser(ratings, u._id);
            const isMe = u._id === currentUserId;
            return (
              <div key={u._id} className="watchlist-rating-row">
                <span
                  className="watchlist-avatar"
                  style={{
                    '--author-color': personColorFor(users, u._id),
                    '--author-text-color': personTextColorFor(users, u._id),
                  }}
                >
                  {initialOf(u.name)}
                </span>
                <span className="watchlist-rating-name">{isMe ? 'Você' : u.name}</span>
                {rating ? (
                  <>
                    <HeartsDisplay hearts={rating.hearts} />
                    {rating.comment && <span className="watchlist-rating-comment">"{rating.comment}"</span>}
                  </>
                ) : (
                  <span className="watchlist-rating-pending">ainda não avaliou</span>
                )}
              </div>
            );
          })}
          <button
            type="button"
            className={`btn ${missingMine ? 'btn-primary' : 'btn-secondary'} watchlist-rate-btn`}
            onClick={() => onRate(item)}
          >
            {missingMine ? 'Dar nota' : 'Editar minha nota'}
          </button>
        </div>
      )}

      {celebrate && (
        <div className="watchlist-confetti" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="watchlist-confetti-heart" style={{ '--i': i }}>
              ♥
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
