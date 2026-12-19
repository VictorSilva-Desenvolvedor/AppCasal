import { useState } from 'react';
import { Button, ConfirmDialog, Modal } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { changedFields, needsScope, quickFormFrom, recurrenceInWords } from './quickEdit.js';

// Edição simples por toque (calendario-enxuto): título, dia e hora, "Salvar" e
// "Apagar". Salvar manda só o que mudou. Num compromisso que se repete, mudar
// o dia ou a hora (ou apagar) pergunta o alcance: "só este dia" ou "este e os
// próximos". O resto (cor, anexos, repetição, de quem é) fica em "Mais detalhes".
//
// Compromisso de rotina (habito-tarefa): nome, dia e hora são da rotina; aqui
// só "Apagar rotina" e "Mais detalhes".
export function QuickEditPanel({ event, dayKey, onClose, onMore }) {
  const { refetchEvents } = useCalendarData();
  const { showToast } = useToast();
  const routineId = event.routine?._id ?? event.routine;
  const original = quickFormFrom(event, dayKey);
  const [form, setForm] = useState(original);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // { remove, changes } esperando a resposta "só este dia" / "este e os próximos".
  const [scopeAsk, setScopeAsk] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRoutine, setConfirmRoutine] = useState(false);
  const repetition = recurrenceInWords(event);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function finish(work, message) {
    setBusy(true);
    setError('');
    try {
      await work();
      await refetchEvents();
      showToast(message, 'success');
      onClose();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
      setScopeAsk(null);
      setConfirmDelete(false);
    }
  }

  function handleSave(formEvent) {
    formEvent.preventDefault();
    if (!form.title.trim()) {
      setError('Informe um título');
      return;
    }
    const changes = changedFields(original, form);
    if (!Object.keys(changes).length) {
      onClose();
      return;
    }
    if (needsScope(event, { changes })) {
      setScopeAsk({ remove: false, changes });
      return;
    }
    finish(() => api.patchEvent(event._id, changes), 'Compromisso atualizado');
  }

  function handleDelete() {
    if (needsScope(event, { remove: true })) setScopeAsk({ remove: true, changes: {} });
    else setConfirmDelete(true);
  }

  function applyScope(scope) {
    const { remove, changes } = scopeAsk;
    const body = remove ? { day: original.date, scope, remove: true } : { day: original.date, scope, changes };
    finish(() => api.changeEventOccurrence(event._id, body), remove ? 'Compromisso apagado' : 'Compromisso atualizado');
  }

  async function handleDeleteRoutine() {
    setBusy(true);
    try {
      await api.deleteRoutine(routineId);
      setConfirmRoutine(false);
      showToast('Rotina apagada. O hábito ficou nos arquivados.', 'info');
      await refetchEvents();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSave}>
      {routineId && (
        <p className="field-hint">
          <span className="badge">rotina</span> Nome, dia e hora mudam pela rotina (peça no chat).
        </p>
      )}
      <div className="field">
        <label htmlFor="quick-title">Título</label>
        <input
          id="quick-title"
          type="text"
          required
          autoComplete="off"
          enterKeyHint="done"
          value={form.title}
          disabled={Boolean(routineId)}
          onChange={(e) => setField('title', e.target.value)}
        />
      </div>
      <div className="event-when">
        <div className="field">
          <label htmlFor="quick-date">Dia</label>
          <input
            id="quick-date"
            type="date"
            required
            value={form.date}
            disabled={Boolean(routineId)}
            onChange={(e) => setField('date', e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="quick-time">Hora (opcional)</label>
          <input
            id="quick-time"
            type="time"
            value={form.time}
            disabled={Boolean(routineId)}
            onChange={(e) => setField('time', e.target.value)}
          />
        </div>
      </div>
      {repetition && <p className="field-hint">Repete {repetition}.</p>}

      <p className="error-text" role="alert">
        {error}
      </p>

      <div className="modal-actions">
        {routineId ? (
          <Button type="button" variant="danger" onClick={() => setConfirmRoutine(true)}>
            Apagar rotina
          </Button>
        ) : (
          <Button type="button" variant="danger" onClick={handleDelete} disabled={busy}>
            Apagar
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={onMore}>
          Mais detalhes
        </Button>
        {!routineId && (
          <Button type="submit" loading={busy && !scopeAsk}>
            Salvar
          </Button>
        )}
      </div>

      <Modal
        open={Boolean(scopeAsk)}
        onClose={() => setScopeAsk(null)}
        title={scopeAsk?.remove ? `Apagar "${event.title}"` : 'Mudar quais vezes?'}
      >
        <p>
          {event.title} repete {repetition}. {scopeAsk?.remove ? 'Apagar' : 'Mudar'} só o dia {formatDay(original.date)} ou
          este e os próximos? As vezes que já passaram ficam como estão.
        </p>
        <div className="modal-actions">
          <Button type="button" variant="secondary" onClick={() => setScopeAsk(null)} disabled={busy}>
            Cancelar
          </Button>
          <Button type="button" variant="secondary" onClick={() => applyScope('following')} disabled={busy}>
            Este e os próximos
          </Button>
          <Button type="button" onClick={() => applyScope('one')} loading={busy}>
            Só este dia
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title="Apagar compromisso"
        message={`"${event.title}" sai do calendário.`}
        confirmLabel="Apagar"
        loading={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => finish(() => api.deleteEvent(event._id), 'Compromisso apagado')}
      />
      {routineId && (
        <ConfirmDialog
          open={confirmRoutine}
          title="Apagar rotina"
          message={`Apagar a rotina "${event.title}"? O compromisso e a tarefa somem; o hábito vai para os arquivados com as marcações.`}
          confirmLabel="Apagar rotina"
          loading={busy}
          onCancel={() => setConfirmRoutine(false)}
          onConfirm={handleDeleteRoutine}
        />
      )}
    </form>
  );
}

function formatDay(dayKey) {
  const [, m, d] = dayKey.split('-');
  return `${d}/${m}`;
}
