import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { CalendarToolbar } from './CalendarToolbar.jsx';
import { MonthView } from './MonthView.jsx';
import { WeekView } from './WeekView.jsx';
import { DayView } from './DayView.jsx';
import { AgendaView } from './AgendaView.jsx';
import { MobileMonthList } from './MobileMonthList.jsx';
import { EventModal } from './EventModal.jsx';
import { Icon } from '../../components/ui/index.js';
import { dateOnlyKey, parseDateOnly, toDateKey } from './calendarUtils.js';
import { readItemLink, withoutItemLink } from '../../lib/itemLink.js';

const MOBILE_QUERY = '(max-width: 768px)';

export function CalendarPage() {
  const { filters, events } = useCalendarData();
  const isMobile = useMediaQuery(MOBILE_QUERY);

  const [viewDate, setViewDate] = useState(new Date());
  const [calendarViewMode, setCalendarViewMode] = useState('month');
  // O celular abre direto na grade do mês atual (o critique apontou a lista de
  // meses como passo extra); a lista fica atrás do botão "Todos os meses".
  const [mobileListActive, setMobileListActive] = useState(false);
  const [dayModalOpen, setDayModalOpen] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const [modalMode, setModalMode] = useState('list');
  const [editingEventId, setEditingEventId] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  // A lista de meses só existe no celular: ao virar desktop, volta para a grade.
  useEffect(() => {
    if (!isMobile) setMobileListActive(false);
  }, [isMobile]);

  // Sidebar (Novo evento / Próximos eventos) e a busca global (Topbar) vivem em
  // AppShell, fora desta rota — navegam para cá passando o que fazer via router
  // state. location.key muda a cada navegação (mesmo para o mesmo pathname), o
  // que garante que clicar de novo enquanto já se está em /app/calendario funcione.
  useEffect(() => {
    const navState = location.state;
    if (!navState) return;

    if (navState.quickNewEvent) {
      openNewEventForm(toDateKey(new Date()));
    } else if (navState.openDateKey) {
      openDayModal(navState.openDateKey);
    }

    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  // Aviso tocado (endereço `?item=<id>&dia=<AAAA-MM-DD>`): abre o dia do
  // compromisso. Sem `dia`, usa a data gravada do compromisso. Depois tira o
  // item do endereço, para não abrir de novo ao recarregar.
  useEffect(() => {
    const link = readItemLink(location.pathname, location.search);
    if (!link) return;

    const event = events.find((e) => e._id === link.id);
    const dayKey = link.day || (event ? dateOnlyKey(event.date) : null);
    if (dayKey) {
      setViewDate(parseDateOnly(`${dayKey}T00:00:00.000Z`));
      setMobileListActive(false);
      openDayModal(dayKey);
    }

    navigate(`${location.pathname}${withoutItemLink(location.search)}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  function openDayModal(dateKey) {
    setSelectedDateKey(dateKey);
    setModalMode('list');
    setEditingEventId(null);
    setDayModalOpen(true);
  }

  function openNewEventForm(dateKey) {
    setSelectedDateKey(dateKey);
    setEditingEventId(null);
    setModalMode('form');
    setDayModalOpen(true);
  }

  function openEditEventForm(event) {
    setSelectedDateKey(dateOnlyKey(event.date));
    setEditingEventId(event._id);
    setModalMode('form');
    setDayModalOpen(true);
  }

  function closeModal() {
    setDayModalOpen(false);
    setEditingEventId(null);
  }

  function backToList() {
    setModalMode('list');
    setEditingEventId(null);
  }

  function handleSelectMonth(monthDate) {
    setViewDate(monthDate);
    setMobileListActive(false);
  }

  return (
    <section id="view-calendar" className="view">
      {mobileListActive ? (
        <MobileMonthList onSelectMonth={handleSelectMonth} />
      ) : (
        <div className="calendar-grid-view">
          {isMobile && (
            <button
              type="button"
              className="calendar-back-btn btn btn-secondary"
              onClick={() => setMobileListActive(true)}
            >
              Todos os meses
            </button>
          )}

          <CalendarToolbar
            mode={calendarViewMode}
            onChangeMode={setCalendarViewMode}
            viewDate={viewDate}
            onChangeViewDate={setViewDate}
          />

          {calendarViewMode === 'month' && (
            <MonthView viewDate={viewDate} filters={filters} onSelectDay={openDayModal} />
          )}
          {calendarViewMode === 'week' && (
            <WeekView viewDate={viewDate} filters={filters} onSelectDay={openDayModal} />
          )}
          {calendarViewMode === 'day' && (
            <DayView viewDate={viewDate} filters={filters} onEdit={openEditEventForm} onNew={openNewEventForm} />
          )}
          {calendarViewMode === 'agenda' && <AgendaView filters={filters} onEdit={openEditEventForm} />}
        </div>
      )}

      {/* No celular o atalho "Novo evento" da sidebar fica escondido na gaveta. */}
      {isMobile && (
        <button type="button" className="calendar-fab" onClick={() => openNewEventForm(toDateKey(new Date()))}>
          <Icon name="plus" />
          Novo evento
        </button>
      )}

      <EventModal
        open={dayModalOpen}
        mode={modalMode}
        dateKey={selectedDateKey}
        editingEventId={editingEventId}
        onClose={closeModal}
        onRequestNew={() => openNewEventForm(selectedDateKey)}
        onRequestEdit={openEditEventForm}
        // Salvar fecha o modal (o toast confirma): voltar pra lista do dia
        // dava a impressão de que nada tinha sido salvo.
        onSaved={closeModal}
        onDeleted={backToList}
        onCancelForm={backToList}
      />
    </section>
  );
}
