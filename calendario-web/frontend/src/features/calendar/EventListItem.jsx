import { useState } from 'react';
import { Button, ConfirmDialog, Icon } from '../../components/ui/index.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { useToast } from '../../hooks/useToast.js';
import { api } from '../../services/api.js';
import { CATEGORIES } from '../../constants/categories.js';
import { readableTextOn } from '../../lib/contrast.js';
import {
  IMAGE_MIME,
  attachmentIconName,
  fileUrl,
  isEventRecurring,
  personColorFor,
  specialCategoryIconSrc,
} from './calendarUtils.js';

// Item de evento reutilizado pela lista do modal do dia, pela visão de dia e
// pela agenda — mesma marcação que eventListItemHtml() gerava no legado.
export function EventListItem({ event, onEdit }) {
  const { users, refetchEvents } = useCalendarData();
  const { showToast } = useToast();
  // Compromisso de rotina (habito-tarefa): nome, dia e hora mudam pela
  // rotina; aqui dá para apagar a rotina inteira.
  const routineId = event.routine?._id ?? event.routine;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDeleteRoutine() {
    setDeleting(true);
    try {
      await api.deleteRoutine(routineId);
      setConfirmOpen(false);
      showToast('Rotina apagada. O hábito ficou nos arquivados.', 'info');
      await refetchEvents();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  }
  const dotColor = event.creator ? personColorFor(users, event.creator._id) : 'var(--color-text-muted)';
  const category = event.category && CATEGORIES[event.category];
  const specialIconSrc = specialCategoryIconSrc(event);

  return (
    <div className="event-list-item-wrap">
      <div className="event-list-item">
        <div>
          <strong>
            {specialIconSrc && <img className="special-category-icon icon-inline" src={specialIconSrc} alt="" />}
            {isEventRecurring(event) && <Icon name="repeat" className="icon-inline" />}
            {event.time && <span className="event-time tabular">{event.time}</span>}
            {event.title}
          </strong>
          {category && (
            <span
              className="category-chip"
              style={{ background: category.color, color: readableTextOn(category.color) }}
            >
              {category.label}
            </span>
          )}
          {routineId && <span className="badge">rotina</span>}
          <br />
          <span className="badge">
            <span className="person-dot" style={{ background: dotColor }} />
            por {event.creator?.name || 'desconhecido'}
          </span>
        </div>
        <div>
          <Button variant="secondary" onClick={() => onEdit(event)}>
            Editar
          </Button>
          {routineId && (
            <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
              Apagar rotina
            </Button>
          )}
        </div>
      </div>
      {routineId && (
        <ConfirmDialog
          open={confirmOpen}
          title="Apagar rotina"
          message={`Apagar a rotina "${event.title}"? O compromisso e a tarefa somem; o hábito vai para os arquivados com as marcações.`}
          confirmLabel="Apagar rotina"
          loading={deleting}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleDeleteRoutine}
        />
      )}
      {event.attachments && event.attachments.length > 0 && (
        <div className="attachments-preview">
          {event.attachments.map((att) => (
            <a key={att.url} className="attachment-item" href={fileUrl(att.url)} target="_blank" rel="noopener">
              {IMAGE_MIME.test(att.mimetype) ? (
                <img className="attachment-thumb" src={fileUrl(att.url)} alt={att.name} />
              ) : (
                <span className="attachment-file">
                  <Icon name={attachmentIconName(att.mimetype)} />
                </span>
              )}
              <span className="attachment-name">{att.name}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
