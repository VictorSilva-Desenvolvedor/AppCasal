// Ficam o mês e a agenda dos próximos dias (calendario-enxuto, pergunta 1).
const VIEW_MODES = [
  { value: 'month', label: 'Mês' },
  { value: 'agenda', label: 'Agenda' },
];

function stepViewDate(viewDate, direction) {
  return new Date(viewDate.getFullYear(), viewDate.getMonth() + direction, 1);
}

function capitalizeFirst(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function titleFor(mode, viewDate) {
  if (mode === 'agenda') return 'Próximos 60 dias';
  return capitalizeFirst(viewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
}

export function CalendarToolbar({ mode, onChangeMode, viewDate, onChangeViewDate }) {
  return (
    <>
      <div className="calendar-view-toggle">
        {VIEW_MODES.map((item) => (
          <button
            key={item.value}
            type="button"
            className={`calendar-view-toggle-btn${mode === item.value ? ' is-active' : ''}`}
            aria-pressed={mode === item.value}
            onClick={() => onChangeMode(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {mode !== 'agenda' && (
        <div className="calendar-nav">
          <button
            type="button"
            className="btn btn-secondary"
            aria-label="Anterior"
            onClick={() => onChangeViewDate(stepViewDate(viewDate, -1))}
          >
            &larr;<span className="calendar-nav-text"> Anterior</span>
          </button>
          <h2>{titleFor(mode, viewDate)}</h2>
          <button
            type="button"
            className="btn btn-secondary"
            aria-label="Próximo"
            onClick={() => onChangeViewDate(stepViewDate(viewDate, 1))}
          >
            <span className="calendar-nav-text">Próximo </span>&rarr;
          </button>
        </div>
      )}
    </>
  );
}
