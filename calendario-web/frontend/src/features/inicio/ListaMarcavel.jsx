import { useEffect, useState } from 'react';
import { Spinner } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { canMarkItem, doneCount } from './listaMarcavel.js';

// Lista com caixinhas (consultas-do-robo e botoes-no-aviso, 23/12/2026): a
// resposta do robô a "quais minhas tarefas?" e a folha do "Ver todas" do
// aviso. Marcar conclui a tarefa ou faz o check-in do hábito pelas mesmas
// ações da tela; desmarcar desfaz. O toque muda na hora e volta se o
// servidor recusar.
export function ListaMarcavel({ list, me, onChanged, showTitle = true }) {
  const { showToast } = useToast();
  const [items, setItems] = useState(list.items || []);
  const [busy, setBusy] = useState(() => new Set());

  useEffect(() => {
    setItems(list.items || []);
  }, [list.items]);

  async function toggle(item) {
    if (busy.has(item.id)) return;
    const done = !item.done;
    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, done } : i)));
    setBusy((s) => new Set(s).add(item.id));
    try {
      await api.markChecklistItem({ kind: item.kind, id: item.id, done });
      onChanged?.();
    } catch (err) {
      setItems((all) => all.map((i) => (i.id === item.id ? { ...i, done: !done } : i)));
      showToast(err.message || 'Não deu para marcar.', 'error');
    } finally {
      setBusy((s) => {
        const next = new Set(s);
        next.delete(item.id);
        return next;
      });
    }
  }

  const current = { ...list, items };
  return (
    <div className="lista-marcavel">
      <div className="lista-marcavel-head">
        {showTitle && <span className="lista-marcavel-titulo">{list.title?.replace(/:\s*$/, '')}</span>}
        <span className="lista-marcavel-conta">{doneCount(current)}</span>
      </div>
      <ul className="lista-marcavel-itens">
        {items.map((item) => {
          const can = canMarkItem(item, list, me);
          const pending = busy.has(item.id);
          return (
            <li key={`${item.kind}:${item.id}`} className={`lista-marcavel-item${item.done ? ' is-done' : ''}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={item.done}
                aria-busy={pending}
                aria-label={item.title}
                className={`lista-marcavel-check${item.done ? ' is-checked' : ''}`}
                disabled={!can}
                onClick={() => toggle(item)}
              >
                {pending ? <Spinner /> : item.done && '✓'}
              </button>
              <span className="lista-marcavel-texto">
                {item.title}
                {item.note && <small> · {item.note}</small>}
                {!item.checkable && !item.done && item.kind === 'habit' && <small> · marque em Hábitos</small>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
