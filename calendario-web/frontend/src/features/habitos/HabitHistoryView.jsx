import { buildHistoryDays, computeDayStatus } from './habitUtils.js';
import { HabitStreakHistoryChart } from './HabitStreakHistoryChart.jsx';

const STATUS_LABEL = {
  complete: 'Completo',
  partial: 'Parcial',
  frozen: 'Congelado',
  paused: 'Pausado',
  missed: 'Falhou',
  none: 'Sem dado',
};

export function HabitHistoryView({ habit, checkins, users }) {
  const days = buildHistoryDays(35);

  return (
    <div className="habit-history">
      <h4 className="habit-history-subtitle">Streaks ao longo do tempo</h4>
      <HabitStreakHistoryChart habit={habit} />

      <h4 className="habit-history-subtitle">Últimos 35 dias</h4>
      <div className="habit-history-grid">
        {days.map((dayKey) => {
          const status = computeDayStatus(habit, dayKey, checkins, users);
          const dayCheckins = checkins.filter((c) => c.day === dayKey);
          const title = dayCheckins.length
            ? dayCheckins.map((c) => `${c.user?.name ?? ''}: ${c.emoji || ''} ${c.note || ''}`.trim()).join(' · ')
            : STATUS_LABEL[status];

          return (
            <span
              key={dayKey}
              className={`habit-history-cell habit-history-cell--${status}`}
              title={title}
              aria-label={`Dia ${dayKey}: ${STATUS_LABEL[status]}`}
            >
              {Number(dayKey.slice(-2))}
            </span>
          );
        })}
      </div>
      <div className="habit-history-legend">
        <span className="habit-history-legend-item">
          <span aria-hidden="true" className="habit-history-cell habit-history-cell--complete" /> Completo
        </span>
        <span className="habit-history-legend-item">
          <span aria-hidden="true" className="habit-history-cell habit-history-cell--partial" /> Parcial
        </span>
        <span className="habit-history-legend-item">
          <span aria-hidden="true" className="habit-history-cell habit-history-cell--frozen" /> Congelado
        </span>
        <span className="habit-history-legend-item">
          <span aria-hidden="true" className="habit-history-cell habit-history-cell--paused" /> Pausado
        </span>
        <span className="habit-history-legend-item">
          <span aria-hidden="true" className="habit-history-cell habit-history-cell--missed" /> Falhou
        </span>
      </div>
    </div>
  );
}
