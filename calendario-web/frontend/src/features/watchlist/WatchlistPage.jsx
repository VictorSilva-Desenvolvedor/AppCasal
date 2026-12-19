import { useCallback, useEffect, useState } from 'react';
import { Button, ConfirmDialog, Modal, HeartLoader } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { useAuth } from '../../hooks/useAuth.js';
import { usePendingIds } from '../../hooks/usePendingIds.js';
import { useToast } from '../../hooks/useToast.js';
import { useItemHighlight } from '../../hooks/useItemHighlight.js';
import { WatchlistList } from './WatchlistList.jsx';
import { WatchlistQuickAdd } from './WatchlistQuickAdd.jsx';
import { WatchlistRatingForm } from './WatchlistRatingForm.jsx';
import { WatchlistFilters } from './WatchlistFilters.jsx';
import { WatchlistLogo } from './WatchlistLogo.jsx';
import { filterByType, groupRatingsByItem, locateItem, nextStatus, ratingByUser } from './watchlistUtils.js';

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
  const [ratingItem, setRatingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [openSection, setOpenSection] = useState(null);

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

  // Aviso tocado (`/app/watchlist?item=<id>`): mostra o item (tira o filtro
  // de tipo e abre "Vistos" se for o caso) e, se falta a minha nota, já abre
  // a avaliação. Identificador desconhecido não faz nada.
  const highlightId = useItemHighlight('watchlist', !loading);
  useEffect(() => {
    if (!highlightId) return;
    const found = locateItem(items, highlightId, groupRatingsByItem(ratings), user?._id);
    if (!found) return;
    setTypeFilter((current) => (current && current !== found.item.type ? '' : current));
    setOpenSection(found.section);
    if (found.needsRating) setRatingItem(found.item);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId]);

  if (loading) {
    return (
      <section className="view watchlist-page">
        <HeartLoader />
      </section>
    );
  }

  const ratingsByItem = groupRatingsByItem(ratings);
  const visibleItems = filterByType(items, typeFilter);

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
          <WatchlistQuickAdd onAdded={reload} />

          {items.length === 0 ? (
            <div className="watchlist-empty-state">
              <p>A lista está vazia.</p>
              <p>
                Na conversa, escreva <strong>"anota Duna pra gente assistir"</strong> e o filme entra aqui, com capa.
              </p>
            </div>
          ) : (
            <>
              <WatchlistFilters typeFilter={typeFilter} onTypeFilterChange={setTypeFilter} />

              <WatchlistList
                items={visibleItems}
                ratingsByItem={ratingsByItem}
                users={users}
                currentUserId={user?._id}
                highlightId={highlightId}
                openSection={openSection}
                isSaving={isPending}
                onAdvance={handleAdvance}
                onDelete={setDeleteTarget}
                onRate={setRatingItem}
              />
            </>
          )}
        </>
      )}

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
