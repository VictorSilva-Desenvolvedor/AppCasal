import { useCallback, useEffect, useState } from 'react';
import { Button, ConfirmDialog, Icon, Modal, HeartLoader } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { useAuth } from '../../hooks/useAuth.js';
import { usePendingIds } from '../../hooks/usePendingIds.js';
import { useToast } from '../../hooks/useToast.js';
import { WatchlistList } from './WatchlistList.jsx';
import { WatchlistForm } from './WatchlistForm.jsx';
import { WatchlistRatingForm } from './WatchlistRatingForm.jsx';
import { WatchlistFilters } from './WatchlistFilters.jsx';
import { WatchlistLogo } from './WatchlistLogo.jsx';
import { filterByType, groupRatingsByItem, nextStatus, ratingByUser } from './watchlistUtils.js';

export function WatchlistPage() {
  const { users } = useCalendarData();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { isPending, run } = usePendingIds();

  const [items, setItems] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [ratingItem, setRatingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const reload = useCallback(async () => {
    try {
      const [itemsData, ratingsData] = await Promise.all([
        api.getWatchlistItems(),
        api.getWatchlistRatings(),
      ]);
      setItems(itemsData);
      setRatings(ratingsData);
      setLoadError(null);
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    reload().finally(() => setLoading(false));
  }, [reload]);

  if (loading) {
    return (
      <section className="view watchlist-page">
        <HeartLoader />
      </section>
    );
  }

  const ratingsByItem = groupRatingsByItem(ratings);
  const visibleItems = filterByType(items, typeFilter);

  function handleFormSaved() {
    setFormOpen(false);
    reload();
  }

  function handleRatingSaved() {
    setRatingItem(null);
    reload();
  }

  // Um toque: "Começar" ou "Marcar como visto". Marcar como visto já abre a
  // nota, porque a nota só existe depois de visto (regra do servidor).
  async function handleAdvance(item, action) {
    const status = nextStatus(item.status, action);
    if (!status) return;
    try {
      const updated = await run(item._id, () => api.updateWatchlistItem(item._id, { status }));
      await reload();
      if (status === 'visto_ouvido') {
        setRatingItem(updated || { ...item, status });
      } else {
        showToast('Começou!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleConfirmDelete() {
    const id = deleteTarget._id;
    setDeleteTarget(null);
    try {
      await run(id, () => api.deleteWatchlistItem(id));
      await reload();
      showToast('Item removido', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const myExistingRating = ratingItem
    ? ratingByUser(ratingsByItem.get(ratingItem._id) || [], user?._id)
    : null;

  return (
    <section className="view watchlist-page">
      <div className="watchlist-page-header">
        <div className="watchlist-page-header-title">
          <WatchlistLogo />
          <h2 className="watchlist-page-title">Watchlist a Dois</h2>
        </div>
      </div>

      {loadError && (
        <div className="tarefas-load-error" role="alert">
          <p>Não deu para carregar a lista.</p>
          <p className="tarefas-load-error-detail">{loadError}</p>
          <Button variant="secondary" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}

      {!loadError && (
        <>
          <WatchlistFilters typeFilter={typeFilter} onTypeFilterChange={setTypeFilter} />

          <WatchlistList
            items={visibleItems}
            ratingsByItem={ratingsByItem}
            users={users}
            currentUserId={user?._id}
            isSaving={isPending}
            onAdvance={handleAdvance}
            onDelete={setDeleteTarget}
            onRate={setRatingItem}
          />
        </>
      )}

      <button type="button" className="watchlist-fab" onClick={() => setFormOpen(true)} aria-label="Adicionar item">
        <Icon name="plus" />
      </button>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Novo item">
        <WatchlistForm onSaved={handleFormSaved} onCancel={() => setFormOpen(false)} />
      </Modal>

      <Modal open={!!ratingItem} onClose={() => setRatingItem(null)} title={`Avaliar: ${ratingItem?.title ?? ''}`}>
        {ratingItem && (
          <WatchlistRatingForm
            item={ratingItem}
            existingRating={myExistingRating}
            onSaved={handleRatingSaved}
            onCancel={() => setRatingItem(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remover da watchlist"
        message={deleteTarget ? `"${deleteTarget.title}" será removido da lista, com as notas. Não dá pra desfazer.` : ''}
        confirmLabel="Remover"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
