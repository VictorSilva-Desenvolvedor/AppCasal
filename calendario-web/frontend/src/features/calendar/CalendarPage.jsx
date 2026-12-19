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
import { eventsByDateKey, parseDateOnly, toDateKey } from './calendarUtils.js';
import { itemToOpen } from './quickEdit.js';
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
  // A vez tocada de um compromisso (num que se repete, o dia da ocorrência).
  const [editingDayKey, setEditingDayKey] = useState(null);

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

  // Aviso tocado ou compromisso da faixa "hoje" (endereço
  // `?item=<id>&dia=<AAAA-MM-DD>`): abre já a edição simples daquele
  // compromisso, no mês do dia. Sem `dia`, usa a data gravada. Espera os
  // compromissos chegarem; depois tira o item do endereço, para não abrir de
  // novo ao recarregar.
  useEffect(() => {
    const link = readItemLink(location.pathname, location.search);
    if (!link) return;
    const target = itemToOpen(events, link);
    if (!target && link.day) {
      // Ainda carregando ou compromisso que não existe mais: mostra o mês do dia.
      setViewDate(parseDateOnly(`${link.day}T00:00:00.000Z`));
    }
    if (!target && !events.length) return;

    if (target) {
      setViewDate(parseDateOnly(`${target.dayKey}T00:00:00.000Z`));
      setMobileListActive(false);
      openQuickEdit(target.event, target.dayKey);
    }
    navigate(`${location.pathname}${withoutItemLink(location.search)}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, events]);

  function openDayModal(dateKey) {
    setSelectedDateKey(dateKey);
    setModalMode('list');
    setEditingEventId(null);
    setDayModalOpen(true);
  }

  // Toque no dia: com compromissos, a lista do dia; vazio, já cria.
  function selectDay(dateKey) {
    if (eventsByDateKey(events, filters, dateKey).length) openDayModal(dateKey);
    else openNewEventForm(dateKey);
  }

  // Toque no compromisso: a edição simples, na vez tocada.
  function openQuickEdit(event, dayKey) {
    setSelectedDateKey(dayKey);
    setEditingEventId(event._id);
    setEditingDayKey(dayKey);
    setModalMode('quick');
    setDayModalOpen(true);
  }

  function openNewEventForm(dateKey) {
    setSelectedDateKey(dateKey);
    setEditingEventId(null);
    setModalMode('form');
    setDayModalOpen(true);
  }

  // "Mais detalhes" da edição simples: o formulário completo.
  function openEditEventForm(event) {
    setEditingEventId(event._id);
    setModalMode('form');
    setDayModalOpen(true);
  }

  function closeModal() {
    setDayModalOpen(false);
    setEditingEventId(null);
  }

  function backToList() {
    if (!selectedDateKey || !eventsByDateKey(events, filters, selectedDateKey).length) {
      closeModal();
      return;
    }
    setModalMode('list');
    setEditingEventId(null);
  }

  // Cancelar o formulário: da edição volta para a edição simples; do novo,
  // para a lista do dia.
  function cancelForm() {
    if (editingEventId) setModalMode('quick');
    else backToList();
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
            <MonthView viewDate={viewDate} filters={filters} onSelectDay={selectDay} onSelectEvent={openQuickEdit} />
          )}
          {calendarViewMode === 'week' && (
            <WeekView viewDate={viewDate} filters={filters} onSelectDay={selectDay} />
          )}
          {calendarViewMode === 'day' && (
            <DayView viewDate={viewDate} filters={filters} onEdit={openQuickEdit} onNew={openNewEventForm} />
          )}
          {calendarViewMode === 'agenda' && <AgendaView filters={filters} onEdit={openQuickEdit} />}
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
        editingDayKey={editingDayKey}
        onClose={closeModal}
        onRequestNew={() => openNewEventForm(selectedDateKey)}
        onRequestEdit={openQuickEdit}
        onRequestMore={openEditEventForm}
        // Salvar fecha o modal (o toast confirma): voltar pra lista do dia
        // dava a impressão de que nada tinha sido salvo.
        onSaved={closeModal}
        onDeleted={backToList}
        onCancelForm={cancelForm}
      />
    </section>
  );
}
