import { useState } from 'react';
import { Button } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { TYPE_META } from './watchlistUtils.js';

// Adicionar sem o formulário grande: só título e tipo. O servidor completa a
// capa e os dados (quando a busca responde). O jeito principal é a conversa.
export function WatchlistQuickAdd({ onAdded }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [type, setType] = useState('filme');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    setSaving(true);
    try {
      const item = await api.createWatchlistItem({ title: clean, type });
      setTitle('');
      showToast(`"${item.title}" entrou na lista`, 'success');
      onAdded(item);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="watchlist-quick-add" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="watchlist-quick-title">
        Título
      </label>
      <input
        id="watchlist-quick-title"
        type="text"
        maxLength={140}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Anotar um título"
        autoComplete="off"
      />
      <label className="sr-only" htmlFor="watchlist-quick-type">
        Tipo
      </label>
      <select id="watchlist-quick-type" value={type} onChange={(event) => setType(event.target.value)}>
        {Object.entries(TYPE_META).map(([key, meta]) => (
          <option key={key} value={key}>
            {meta.label}
          </option>
        ))}
      </select>
      <Button type="submit" loading={saving} disabled={!title.trim()}>
        Adicionar
      </Button>
    </form>
  );
}
