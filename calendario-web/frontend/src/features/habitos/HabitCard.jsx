import { Icon, InfoTooltip, IconButton, Button, ProgressBar } from '../../components/ui/index.js';
import {
  displayStreak,
  computeWeekProgress,
  routineWeekDays,
  getPartnerColor,
  toDayKey,
  todayQuantity,
  pausedLabel,
  HABIT_TYPE_LABELS,
  HABIT_TYPE_DESCRIPTIONS,
} from './habitUtils.js';
import { personColorFor } from '../calendar/calendarUtils.js';
import { HabitReactionPicker } from './HabitReactionPicker.jsx';
import { HabitFreezeButton } from './HabitFreezeButton.jsx';
import { HabitRecoveryBanner } from './HabitRecoveryBanner.jsx';

const WEEK_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

// A semana bordada: um quadradinho por dia; cada pessoa que fez o check-in borda
// um X na sua cor (os dois juntos cruzam as duas linhas).
function WeekStitches({ checkins, users }) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const todayKey = toDayKey(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = toDayKey(date);
    const who = users.filter((u) => checkins.some((c) => c.day === key && String(c.user?._id ?? c.user) === String(u._id)));
    return { key, who, isToday: key === todayKey, isFuture: key > todayKey };
  });
  const doneCount = days.filter((d) => d.who.length).length;
  return (
    <div className="habit-week-wrap">
    <div className="habit-week" role="img" aria-label={`Esta semana: ${doneCount} de 7 dias com check-in`}>
      {days.map((d, i) => (
        <span
          key={d.key}
          className={`habit-week-day${d.isToday ? ' is-today' : ''}${d.isFuture ? ' is-future' : ''}`}
          aria-hidden="true"
        >
          <span className="habit-week-letter">{WEEK_LETTERS[i]}</span>
          <span
            className={`habit-week-cell${d.who.length ? ' is-done' : ''}`}
            style={{
              '--stitch-delay': `${i * 0.05}s`,
              '--a': d.who[0] ? personColorFor(users, d.who[0]._id) : undefined,
              '--b': d.who[0] ? personColorFor(users, (d.who[1] ?? d.who[0])._id) : undefined,
            }}
          />
        </span>
      ))}
    </div>
      {/* Casa cheia (na cor de quem fez) é o "feito"; a legenda deixa claro. */}
      <span className="habit-week-legend" aria-hidden="true">
        cheio = feito
      </span>
    </div>
  );
}

// A semana da rotina (habito-tarefa), de segunda a domingo: os dias da rotina
// destacados, a marcação em outro dia vale, e tocar num dia até hoje marca
// (ou desmarca o que o dono marcou).
function RoutineWeek({ routine, checkins, canMark, pending, onMarkDay, onUnmarkDay, onSkipWeek }) {
  const week = routineWeekDays(routine, checkins);
  const ownerId = String(routine.owner?._id ?? routine.owner);
  const letters = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  return (
    <div className="habit-week-wrap">
      <div className="habit-week" role="group" aria-label={`Semana da rotina: ${week.done} de ${week.expected}`}>
        {week.days.map((d, i) => {
          const mine = checkins.find((c) => c.day === d.day && String(c.user?._id ?? c.user) === ownerId);
          const clickable = canMark && !pending && !week.skipped && (d.markable || Boolean(mine));
          return (
            <button
              key={d.day}
              type="button"
              className={`habit-week-day${d.isToday ? ' is-today' : ''}${d.day > toDayKey(new Date()) ? ' is-future' : ''}`}
              disabled={!clickable}
              aria-pressed={d.done}
              aria-label={`${d.day.slice(8, 10)}/${d.day.slice(5, 7)}${d.planned ? ', dia da rotina' : ''}${d.done ? ', feito' : ''}`}
              onClick={() => (mine ? onUnmarkDay(mine) : onMarkDay(d.day))}
            >
              <span className="habit-week-letter">{d.planned ? <strong>{letters[i]}</strong> : letters[i]}</span>
              <span className={`habit-week-cell${d.done ? ' is-done' : ''}`} />
            </button>
          );
        })}
      </div>
      {week.skipped ? (
        <span className="habit-week-legend">Semana pulada</span>
      ) : (
        <ProgressBar className="habit-progress" value={week.done} max={week.expected} unit="esta semana" label="Rotina: dias feitos nesta semana" />
      )}
      {canMark && (
        <Button type="button" variant="secondary" disabled={pending} onClick={() => onSkipWeek(week)}>
          {week.skipped ? 'Desfazer o pulo' : 'Pular esta semana'}
        </Button>
      )}
    </div>
  );
}

export function HabitCard({
  habit,
  checkins,
  users,
  currentUserId,
  pending,
  onCheckin,
  onEdit,
  onArchive,
  onUnarchive,
  onDelete,
  onViewHistory,
  onFrozen,
  onReacted,
  highlighted = false,
  routine = null,
  onMarkRoutineDay,
  onUnmarkRoutineDay,
  onSkipRoutineWeek,
  onDeleteRoutine,
}) {
  const isArchived = !habit.active;
  const todayKey = toDayKey(new Date());
  const streak = displayStreak(habit, checkins, users);
  const weekProgress = computeWeekProgress(habit, checkins, users);
  const quantity = todayQuantity(habit, checkins, currentUserId, todayKey);
  const isIndividual = habit.type === 'individual';
  const isColaborativo = habit.type === 'colaborativo';
  const ownerId = habit.owner?._id ?? habit.owner;

  const todayCheckins = checkins.filter((c) => c.day === todayKey);
  const myCheckinToday = todayCheckins.find((c) => (c.user?._id ?? c.user) === currentUserId);

  const canCheckin = isIndividual
    ? ownerId === currentUserId
    : !isColaborativo; // colaborativo usa o checklist, não o botão de check-in direto

  const isShared = !isIndividual && !isColaborativo;
  const memberStatuses = isShared
    ? users.map((u) => {
        const checkin = todayCheckins.find((c) => (c.user?._id ?? c.user) === u._id);
        return { user: u, checkin, done: Boolean(checkin) };
      })
    : [];
  const partnerStatuses = memberStatuses.filter((s) => s.user._id !== currentUserId);

  const completedTogetherToday = partnerStatuses.length > 0 && Boolean(myCheckinToday) && partnerStatuses.every((p) => p.done);

  const doneSubtaskIds = isColaborativo
    ? new Set(todayCheckins.map((c) => String(c.subtask?._id ?? c.subtask)))
    : null;
  const activeSubtasks = isColaborativo ? habit.subtasks.filter((s) => s.active) : [];
  const subtasksDoneCount = isColaborativo ? activeSubtasks.filter((s) => doneSubtaskIds.has(String(s._id))).length : 0;

  return (
    <div
      className={`card habit-card${completedTogetherToday ? ' is-united' : ''}${isArchived ? ' is-archived' : ''}${highlighted ? ' is-highlighted' : ''}`}
      style={{ '--habit-color': habit.color }}
      data-item-id={habit._id}
    >
      <div className="habit-card-main">
        <span className="habit-card-emoji">{habit.emoji}</span>
        <div className="habit-card-info">
          <h3 className="habit-card-name">
            {habit.name}
            {isArchived && <span className="habit-archived-badge">Arquivado</span>}
            {habit.routine && !isArchived && <span className="habit-archived-badge">rotina</span>}
            {!isArchived && pausedLabel(habit, toDayKey(new Date())) && (
              <span className="habit-archived-badge">{pausedLabel(habit, toDayKey(new Date()))}</span>
            )}
          </h3>
          <span className="habit-card-type">
            {HABIT_TYPE_LABELS[habit.type]}
            {isIndividual ? ` · ${habit.owner?.name ?? ''}` : ''}
            <InfoTooltip text={HABIT_TYPE_DESCRIPTIONS[habit.type]} label="tipo do hábito" />
          </span>
        </div>
        {completedTogetherToday && (
          <span className="habit-heart-badge habit-heart-pulse" aria-hidden="true">
            <Icon name="habit-double-heart" />
          </span>
        )}
        <span className="habit-card-streak">
          <Icon name="habit-flame" />
          {streak}
          <span className="sr-only">{streak === 1 ? ' dia seguido' : ' dias seguidos'}</span>
          <InfoTooltip text="Dias seguidos que vocês completaram esse hábito, sem quebrar." label="sequência" />
        </span>
      </div>

      {routine ? (
        <RoutineWeek
          routine={routine}
          checkins={checkins}
          canMark={!isArchived && String(routine.owner?._id ?? routine.owner) === String(currentUserId)}
          pending={pending}
          onMarkDay={(day) => onMarkRoutineDay(habit, day)}
          onUnmarkDay={(checkin) => onUnmarkRoutineDay(habit, checkin)}
          onSkipWeek={(week) => onSkipRoutineWeek(habit, routine, week)}
        />
      ) : (
        <WeekStitches checkins={checkins} users={users} />
      )}

      {quantity && !isArchived && (
        <ProgressBar
          className="habit-progress"
          value={quantity.value}
          max={quantity.target}
          unit={`${quantity.unit ? `${quantity.unit} ` : ''}hoje`}
          label={`${habit.name}: quantidade de hoje`}
        />
      )}

      {weekProgress && (
        <ProgressBar
          className="habit-progress"
          value={weekProgress.done}
          max={weekProgress.target}
          unit="esta semana"
          label={`${habit.name}: vezes nesta semana`}
        />
      )}

      {isColaborativo && (
        <button
          type="button"
          className="habit-subtask-summary"
          onClick={() => onCheckin(habit)}
          aria-label={`Subtarefas de hoje: ${subtasksDoneCount} de ${activeSubtasks.length}. Abrir a lista`}
        >
          <ProgressBar value={subtasksDoneCount} max={activeSubtasks.length} unit="hoje" size="sm" decorative />
        </button>
      )}

      {memberStatuses.length > 0 && (
        <div className="habit-card-partner-status">
          {memberStatuses.map(({ user, checkin, done }) => (
            <span
              key={user._id}
              className={`habit-partner-chip${done ? ' is-done' : ''}`}
              style={{ '--partner-color': getPartnerColor(user._id, users) }}
            >
              {user._id === currentUserId ? 'Você' : user.name} {done ? 'fez ✓' : 'ainda não fez'}
              {done && checkin && (
                <HabitReactionPicker
                  checkin={checkin}
                  currentUserId={currentUserId}
                  canReact={user._id !== currentUserId}
                  onReacted={onReacted}
                />
              )}
            </span>
          ))}
        </div>
      )}

      {/* Sem isso o card mostrava "Feito hoje" com a sequência parada em 0 e
          parecia que o check-in não tinha contado. */}
      {isShared && myCheckinToday && partnerStatuses.some((p) => !p.done) && (
        <p className="habit-waiting-hint">
          Seu check-in foi registrado. A sequência sobe quando{' '}
          {partnerStatuses
            .filter((p) => !p.done)
            .map((p) => p.user.name)
            .join(' e ')}{' '}
          também fizer o de hoje.
        </p>
      )}

      <HabitRecoveryBanner habit={habit} />

      <div className="habit-card-actions">
        {!isArchived && canCheckin && !routine && (
          <Button
            type="button"
            className="habit-checkin-btn"
            disabled={Boolean(myCheckinToday)}
            onClick={() => onCheckin(habit)}
          >
            {myCheckinToday ? (
              <>
                <Icon name="habit-check" /> Feito hoje
              </>
            ) : (
              'Fazer check-in'
            )}
          </Button>
        )}
        {!isArchived && !habit.routine && <HabitFreezeButton habit={habit} doneToday={Boolean(myCheckinToday)} onFrozen={onFrozen} />}
        <IconButton aria-label="Ver histórico" onClick={() => onViewHistory(habit)}>
          <Icon name="calendar" />
        </IconButton>
        {/* Editar continua só com quem criou (o servidor recusa o resto). */}
        {String(habit.createdBy?._id ?? habit.createdBy) === String(currentUserId) && (
          <IconButton aria-label="Editar hábito" onClick={() => onEdit(habit)}>
            <Icon name="settings" />
          </IconButton>
        )}
        {isArchived ? (
          <>
            <IconButton aria-label="Restaurar hábito" loading={pending} onClick={() => onUnarchive(habit)}>
              <Icon name="rotate-ccw" />
            </IconButton>
            <IconButton
              className="icon-btn-danger"
              aria-label="Excluir hábito permanentemente"
              loading={pending}
              onClick={() => onDelete(habit)}
            >
              <Icon name="trash" />
            </IconButton>
          </>
        ) : routine ? (
          <Button type="button" variant="secondary" disabled={pending} onClick={() => onDeleteRoutine(habit, routine)}>
            Apagar rotina
          </Button>
        ) : (
          <>
            <IconButton aria-label="Arquivar hábito" loading={pending} onClick={() => onArchive(habit)}>
              <Icon name="archive" />
            </IconButton>
            {/* Apagar ao lado de arquivar, para o hábito de qualquer um do
                casal (22/12/2026). Confirma antes, como no arquivado. */}
            <IconButton className="icon-btn-danger" aria-label="Apagar hábito" loading={pending} onClick={() => onDelete(habit)}>
              <Icon name="trash" />
            </IconButton>
          </>
        )}
      </div>
    </div>
  );
}
