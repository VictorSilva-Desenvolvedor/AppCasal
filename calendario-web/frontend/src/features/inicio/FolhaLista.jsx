import { useEffect, useState } from 'react';
import { Modal, Spinner } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { ListaMarcavel } from './ListaMarcavel.jsx';

// A folha aberta pelo "Ver todas" do aviso (botoes-no-aviso, 23/12/2026):
// as tarefas do período (ou os hábitos de hoje) com caixinhas, o mesmo
// componente da resposta do robô.
export function FolhaLista({ request, me, onClose, onChanged }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!request) return undefined;
    let stopped = false;
    setList(null);
    setError(false);
    api
      .getChecklist(request)
      .then((data) => !stopped && setList(data))
      .catch(() => !stopped && setError(true));
    return () => {
      stopped = true;
    };
  }, [request]);

  return (
    <Modal open={Boolean(request)} onClose={onClose} title={list?.title?.replace(/:\s*$/, '') || 'Marcar feitas'}>
      {!list && !error && (
        <p className="inicio-muted">
          <Spinner /> Lendo a lista…
        </p>
      )}
      {error && <p className="inicio-muted">Não deu para ler a lista.</p>}
      {list && list.items.length === 0 && <p className="inicio-muted">Nada para marcar agora.</p>}
      {list && list.items.length > 0 && <ListaMarcavel list={list} me={me} onChanged={onChanged} showTitle={false} />}
    </Modal>
  );
}
