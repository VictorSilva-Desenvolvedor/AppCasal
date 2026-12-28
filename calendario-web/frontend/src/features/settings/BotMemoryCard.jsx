import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/index.js';
import { useToast } from '../../hooks/useToast.js';
import { api } from '../../services/api.js';
import { learnedOnLabel, memoryCountLabel, withoutNote } from './memoryUtils.js';

// "O que o robô aprendeu" (robo-autonomo): o robô anota sozinho o que vale
// para as próximas conversas (apelidos, jeitos de escrever, preferências).
// Aqui o casal vê cada anotação e apaga a que estiver errada.
export function BotMemoryCard() {
  const { showToast } = useToast();
  const [state, setState] = useState('loading');
  const [notes, setNotes] = useState([]);
  const [removing, setRemoving] = useState(null);

  async function load() {
    setState('loading');
    try {
      const data = await api.getBotMemory();
      setNotes(data.notes || []);
      setState('ready');
    } catch {
      setState('error');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(note) {
    setRemoving(note.id);
    try {
      await api.deleteBotMemory(note.id);
      setNotes((current) => withoutNote(current, note.id));
      showToast('Anotação apagada.', 'success');
    } catch (err) {
      showToast(err.message || 'Não deu para apagar.', 'error');
    } finally {
      setRemoving(null);
    }
  }

  return (
    <section className="card settings-form" aria-labelledby="bot-memory-title">
      <h3 id="bot-memory-title">O que o robô aprendeu</h3>
      {state === 'loading' && <p role="status">Carregando…</p>}
      {state === 'error' && (
        <p role="alert">
          Não deu para carregar.{' '}
          <Button variant="secondary" onClick={load}>
            Tentar de novo
          </Button>
        </p>
      )}
      {state === 'ready' && (
        <>
          <p>{memoryCountLabel(notes.length)}</p>
          {notes.length > 0 && (
            <ul className="bot-memory-list">
              {notes.map((note) => (
                <li key={note.id} className="bot-memory-item">
                  <span>
                    {note.text}
                    <br />
                    <small className="field-hint">{learnedOnLabel(note.createdAt)}</small>
                  </span>
                  <Button
                    variant="secondary"
                    className="inicio-btn-sm"
                    loading={removing === note.id}
                    disabled={removing !== null}
                    onClick={() => remove(note)}
                    aria-label={`Apagar: ${note.text}`}
                  >
                    Apagar
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="field-hint">O robô anota sozinho apelidos, jeitos de escrever e preferências para entender melhor vocês.</p>
        </>
      )}
    </section>
  );
}
