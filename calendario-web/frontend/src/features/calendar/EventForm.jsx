import { useState } from 'react';
import { Button } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useTheme } from '../../hooks/useTheme.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { CATEGORIES } from '../../constants/categories.js';
import { RecurrenceFields } from './RecurrenceFields.jsx';
import { AttachmentsField } from './AttachmentsField.jsx';
import { onlyForFromChoice, choiceFromOnlyFor } from '../inicio/inicioUtils.js';
import {
  dateKeyToNoonISO,
  initialRecurrenceState,
  recurrenceStateToRule,
  EVENT_COLORS,
  EVENT_COLOR_LABELS,
} from './calendarUtils.js';

// Formulário completo do compromisso (criar e "Mais detalhes"). Na frente,
// título, data e hora; o resto recolhido em "Mais detalhes". A antecedência
// dos lembretes e o "esconder quando passar" saíram da tela (calendario-enxuto):
// o que está guardado continua valendo, porque a edição manda só os campos
// desta tela (PATCH). Apagar fica na edição simples.
export function EventForm({ event, dateKey, onCancel, onSaved }) {
  const isEditing = Boolean(event);
  const { user } = useAuth();
  const { hidePastEventsByDefault } = useTheme();
  const { users, refetchEvents } = useCalendarData();
  const meId = String(user?._id ?? user?.id ?? '');
  const partner = users.find((u) => String(u._id) !== meId) ?? null;
  // "De quem é": dos dois (padrão), só meu ou só do par. Substituiu o convite.
  const [whose, setWhose] = useState(() => choiceFromOnlyFor(event?.onlyFor, meId));
  const { showToast } = useToast();

  const [title, setTitle] = useState(event?.title || '');
  // Data editável no próprio modal (antes vinha fixa do dia clicado) e horário
  // opcional: vazio = o dia todo.
  const [eventDate, setEventDate] = useState(dateKey);
  const [time, setTime] = useState(event?.time || '');
  // Editando um evento que já usa algo avançado, "Mais opções" já abre aberto.
  const [moreOpen, setMoreOpen] = useState(
    () =>
      Boolean(event) &&
      Boolean(event.description || event.category || event.color || event.recurring || event.attachments?.length)
  );
  const [description, setDescription] = useState(event?.description || '');
  const [category, setCategory] = useState(event?.category || '');
  const [color, setColor] = useState(event?.color || '');
  const [recurrence, setRecurrence] = useState(() => initialRecurrenceState(event));
  const [pendingFiles, setPendingFiles] = useState([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const existingAttachments = event?.attachments || [];

  async function handleSubmit(formEvent) {
    formEvent.preventDefault();
    setFormError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Informe um título para o evento');
      return;
    }

    setSaving(true);
    try {
      const uploaded = await Promise.all(pendingFiles.map((file) => api.uploadFile(file)));
      const attachments = [...existingAttachments, ...uploaded];

      const payload = {
        title: trimmedTitle,
        description: description.trim(),
        date: dateKeyToNoonISO(eventDate || dateKey),
        time,
        attachments,
        recurrenceRule: recurrenceStateToRule(recurrence),
        category: category || null,
        color: color || null,
        onlyFor: onlyForFromChoice(whose, meId, partner ? String(partner._id) : null),
      };

      if (isEditing) {
        await api.patchEvent(event._id, payload);
      } else {
        // Lembretes ficam no padrão do servidor (10, 5, 3 e 1 dia); o
        // "esconder quando passar" segue a preferência de Configurações.
        await api.createEvent({ ...payload, hideWhenPast: hidePastEventsByDefault });
      }

      await refetchEvents();
      showToast(isEditing ? 'Evento atualizado' : 'Evento criado', 'success');
      onSaved();
    } catch (err) {
      setFormError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="event-title">Título</label>
        <input
          type="text"
          id="event-title"
          required
          value={title}
          onChange={(formEvent) => setTitle(formEvent.target.value)}
        />
      </div>
      <div className="event-when">
        <div className="field">
          <label htmlFor="event-date">{isEditing && event.recurring ? 'Começa em' : 'Data'}</label>
          <input
            type="date"
            id="event-date"
            required
            value={eventDate}
            onChange={(formEvent) => setEventDate(formEvent.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="event-time">Horário (opcional)</label>
          <input
            type="time"
            id="event-time"
            value={time}
            onChange={(formEvent) => setTime(formEvent.target.value)}
          />
        </div>
      </div>


      {/* O essencial (título, data, horário) fica à vista; o resto recolhido. */}
      <details className="more-options" open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
        <summary>Mais detalhes</summary>
      <div className="field">
        <label htmlFor="event-category">Categoria</label>
        <select id="event-category" value={category} onChange={(formEvent) => setCategory(formEvent.target.value)}>
          <option value="">Sem categoria</option>
          {Object.entries(CATEGORIES).map(([value, meta]) => (
            <option key={value} value={value}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="event-description">Descrição</label>
        <textarea
          id="event-description"
          value={description}
          onChange={(formEvent) => setDescription(formEvent.target.value)}
        />
      </div>
      <div className="field">
        <label>Cor do evento</label>
        <div className="color-swatch-grid">
          <button
            type="button"
            className={`color-swatch swatch-none${color ? '' : ' is-active'}`}
            title="Usar cor padrão"
            aria-label="Usar cor padrão"
            aria-pressed={!color}
            onClick={() => setColor('')}
          />
          {EVENT_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              className={`color-swatch${color === hex ? ' is-active' : ''}`}
              style={{ backgroundColor: hex }}
              title={EVENT_COLOR_LABELS[hex] || hex}
              aria-label={EVENT_COLOR_LABELS[hex] || hex}
              aria-pressed={color === hex}
              onClick={() => setColor(hex)}
            />
          ))}
        </div>
      </div>

      <RecurrenceFields value={recurrence} onChange={setRecurrence} />

      <AttachmentsField
        existingAttachments={existingAttachments}
        pendingFiles={pendingFiles}
        onFilesChange={setPendingFiles}
      />
      {partner && (
        <div className="field">
          <span className="field-label" id="event-whose-label">De quem é</span>
          <div className="tarefa-toggle" role="group" aria-labelledby="event-whose-label">
            {[
              ['both', 'Dos dois'],
              ['me', 'Só meu'],
              ['partner', `Só de ${partner.name}`],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`tarefa-toggle-btn${whose === value ? ' is-active' : ''}`}
                aria-pressed={whose === value}
                onClick={() => setWhose(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      </details>


      <p className="error-text">{formError}</p>

      <div className="modal-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving}>
          Salvar
        </Button>
      </div>

    </form>
  );
}
