import { useCallback, useEffect, useState } from 'react';
import { Icon, Modal, HeartLoader, ConfirmDialog, Button } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { usePendingIds } from '../../hooks/usePendingIds.js';
import { useItemHighlight } from '../../hooks/useItemHighlight.js';
import { HabitCard } from './HabitCard.jsx';
import { HabitForm } from './HabitForm.jsx';
import { HabitCheckinForm } from './HabitCheckinForm.jsx';
import { HabitSubtaskChecklist } from './HabitSubtaskChecklist.jsx';
import { HabitJointWaitingView } from './HabitJointWaitingView.jsx';
import { HabitHistoryView } from './HabitHistoryView.jsx';
import { HabitLogo } from './HabitLogo.jsx';
import { groupCheckinsByHabit, groupCheckinsByDay, isDayComplete, toDayKey } from './habitUtils.js';

const JOINT_CHECKIN_TYPES = ['casal', 'espelhado'];

export function HabitosPage() {
  const { users } = useCalendarData();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { isPending, run } = usePendingIds();
  const otherUser = users.find((u) => u._id !== user?._id);

  const [habits, setHabits] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [viewScope, setViewScope] = useState('ambos'); // 'ambos' | 'meu' | 'parceiro'
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [checkinHabit, setCheckinHabit] = useState(null);
  const [checkinMode, setCheckinMode] = useState('form'); // 'form' | 'waiting'
  const [historyHabit, setHistoryHabit] = useState(null);
  const [habitToDelete, setHabitToDelete] = useState(null);
  const [routines, setRoutines] = useState([]);
  const [routineToDelete, setRoutineToDelete] = useState(null);

  const reload = useCallback(async () => {
    try {
      const [habitsData, checkinsData, routinesData] = await Promise.all([
        api.getHabits({ active: showArchived ? 'false' : 'true' }),
        api.getHabitCheckins(),
        api.getRoutines().catch(() => []),
      ]);
      setHabits(habitsData);
      setCheckins(checkinsData);
      setRoutines(routinesData);
      setLoadError('');
    } catch {
      setLoadError('Não foi possível carregar os hábitos. Tente de novo em instantes.');
    }
  }, [showArchived]);

  useEffect(() => {
    reload().finally(() => setLoading(false));
  }, [reload]);

  // Aviso tocado (`?item=<id>`): destaca o hábito. Se ele estiver escondido
  // pelo filtro "meu"/"parceiro", volta para "ambos".
  const highlightId = useItemHighlight('habit', !loading);
  useEffect(() => {
    if (highlightId) setViewScope('ambos');
  }, [highlightId]);

  if (loading) {
    return (
      <section className="view habit-page">
        <HeartLoader />
      </section>
    );
  }

  const checkinsByHabit = groupCheckinsByHabit(checkins);

  const scopedHabits = habits.filter((habit) => {
    // Sem parceiro no time não existem abas por pessoa: mostra tudo, senão o
    // hábito individual da própria pessoa ficava escondido atrás de "Ambos".
    if (!otherUser) return true;
    if (viewScope === 'ambos') return habit.type !== 'individual';
    const ownerId = habit.owner?._id ?? habit.owner;
    return viewScope === 'meu' ? ownerId === user?._id : ownerId === otherUser?._id;
  });

  function handleOpenCreate() {
    setEditingHabit(null);
    setFormOpen(true);
  }

  function handleOpenEdit(habit) {
    setEditingHabit(habit);
    setFormOpen(true);
  }

  function handleFormSaved(saved) {
    setFormOpen(false);
    setEditingHabit(null);
    // "Ambos" só lista os hábitos compartilhados: um individual recém-criado
    // "sumia" depois do toast. Troca pra aba onde ele aparece. Sem parceiro a
    // lista já mostra tudo, então não mexe no filtro.
    if (saved?.type === 'individual' && otherUser) {
      const ownerId = saved.owner?._id ?? saved.owner;
      setViewScope(ownerId === otherUser?._id ? 'parceiro' : 'meu');
    } else if (saved) {
      setViewScope('ambos');
    }
    reload();
  }

  async function handleArchive(habit) {
    try {
      await run(habit._id, () => api.archiveHabit(habit._id));
      showToast('Hábito arquivado', 'info');
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Rotina (habito-tarefa): marcar outro dia da semana, pular a semana e
  // apagar a rotina inteira.
  async function handleMarkRoutineDay(habit, day) {
    try {
      await run(habit._id, () => api.createHabitCheckin({ habit: habit._id, day }));
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleUnmarkRoutineDay(habit, checkin) {
    try {
      await run(habit._id, () => api.deleteHabitCheckin(checkin._id));
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleSkipRoutineWeek(habit, routine, week) {
    try {
      if (week.skipped) await run(habit._id, () => api.unskipRoutineWeek(routine.id, week.weekStart));
      else await run(habit._id, () => api.skipRoutineWeek(routine.id));
      showToast(week.skipped ? 'A semana voltou para a rotina' : 'Semana pulada', 'info');
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteRoutine() {
    const target = routineToDelete;
    if (!target) return;
    try {
      await run(target.habit._id, () => api.deleteRoutine(target.routine.id));
      setRoutineToDelete(null);
      showToast('Rotina apagada. O hábito ficou nos arquivados.', 'info');
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleUnarchive(habit) {
    try {
      await run(habit._id, () => api.updateHabit(habit._id, { active: true }));
      showToast('Hábito reativado', 'success');
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDelete() {
    const habit = habitToDelete;
    if (!habit) return;
    try {
      await run(habit._id, () => api.deleteHabit(habit._id));
      setHabitToDelete(null);
      showToast('Hábito excluído', 'info');
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function handleCheckinModalClose() {
    setCheckinHabit(null);
    setCheckinMode('form');
  }

  async function handleCheckinSaved() {
    const habit = checkinHabit;
    await reload();

    if (habit && JOINT_CHECKIN_TYPES.includes(habit.type)) {
      const todayKey = toDayKey(new Date());
      try {
        const freshCheckins = await api.getHabitCheckins({ habit: habit._id, day: todayKey });
        const checkinsByDay = groupCheckinsByDay(freshCheckins);
        if (!isDayComplete(habit, todayKey, checkinsByDay, users)) {
          setCheckinMode('waiting');
          return;
        }
      } catch {
        // se a checagem falhar, cai no comportamento padrão de fechar o modal
      }
    }

    handleCheckinModalClose();
  }

  function handleJointComplete() {
    showToast('Vocês completaram juntos! 💕', 'success');
    reload();
    handleCheckinModalClose();
  }

  return (
    <section className="view habit-page">
      <div className="habit-page-header">
        <div className="habit-page-header-title">
          <HabitLogo />
          <h2 className="habit-page-title">Hábitos</h2>
        </div>
        <div className="habit-header-actions">
          <div className="habit-tabs" role="tablist" aria-label="Filtrar hábitos">
            <button
              type="button"
              role="tab"
              aria-selected={!showArchived}
              className={`habit-type-toggle-btn${!showArchived ? ' is-active' : ''}`}
              onClick={() => setShowArchived(false)}
            >
              Ativos
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={showArchived}
              className={`habit-type-toggle-btn${showArchived ? ' is-active' : ''}`}
              onClick={() => setShowArchived(true)}
            >
              Arquivados
            </button>
          </div>
        </div>
      </div>

      <div className="habit-scope-tabs" role="tablist" aria-label="De quem é o hábito">
        <button
          type="button"
          role="tab"
          aria-selected={viewScope === 'ambos'}
          className={`habit-type-toggle-btn${viewScope === 'ambos' ? ' is-active' : ''}`}
          onClick={() => setViewScope('ambos')}
        >
          Ambos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewScope === 'meu'}
          className={`habit-type-toggle-btn${viewScope === 'meu' ? ' is-active' : ''}`}
          onClick={() => setViewScope('meu')}
        >
          Meu
        </button>
        {otherUser && (
          <button
            type="button"
            role="tab"
            aria-selected={viewScope === 'parceiro'}
            className={`habit-type-toggle-btn${viewScope === 'parceiro' ? ' is-active' : ''}`}
            onClick={() => setViewScope('parceiro')}
          >
            {otherUser.name}
          </button>
        )}
      </div>

      <div className="habit-list">
        {loadError && (
          <div className="habit-empty habit-load-error" role="alert">
            <p>{loadError}</p>
            <Button type="button" variant="secondary" onClick={reload}>
              Tentar de novo
            </Button>
          </div>
        )}
        {!loadError && scopedHabits.length === 0 && (
          <p className="habit-empty">
            {showArchived
              ? 'Nenhum hábito arquivado.'
              : viewScope === 'meu'
                ? 'Nenhum hábito seu ainda.'
                : viewScope === 'parceiro'
                  ? `Nenhum hábito de ${otherUser?.name ?? 'parceiro(a)'} ainda.`
                  : otherUser
                    ? 'Nenhum hábito compartilhado ainda. Os individuais ficam em "Meu".'
                    : 'Nenhum hábito ainda. Crie o primeiro!'}
          </p>
        )}
        {scopedHabits.map((habit) => (
          <HabitCard
            key={habit._id}
            habit={habit}
            checkins={checkinsByHabit.get(habit._id) || []}
            users={users}
            currentUserId={user?._id}
            onCheckin={setCheckinHabit}
            onEdit={handleOpenEdit}
            onArchive={handleArchive}
            onUnarchive={handleUnarchive}
            onDelete={setHabitToDelete}
            pending={isPending(habit._id)}
            onViewHistory={setHistoryHabit}
            onFrozen={reload}
            onReacted={reload}
            highlighted={habit._id === highlightId}
            routine={routines.find((r) => String(r.habit) === String(habit._id)) || null}
            onMarkRoutineDay={handleMarkRoutineDay}
            onUnmarkRoutineDay={handleUnmarkRoutineDay}
            onSkipRoutineWeek={handleSkipRoutineWeek}
            onDeleteRoutine={(h, routine) => setRoutineToDelete({ habit: h, routine })}
          />
        ))}
      </div>

      <button type="button" className="habit-fab" onClick={handleOpenCreate}>
        <Icon name="plus" />
        Novo hábito
      </button>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingHabit ? 'Editar hábito' : 'Novo hábito'}>
        <HabitForm
          habit={editingHabit}
          users={users}
          currentUserId={user?._id}
          onSaved={handleFormSaved}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <Modal
        open={!!checkinHabit}
        onClose={handleCheckinModalClose}
        title={checkinMode === 'waiting' ? 'Check-in conjunto' : `Check-in: ${checkinHabit?.name ?? ''}`}
      >
        {checkinHabit && checkinMode === 'waiting' && (
          <HabitJointWaitingView
            habit={checkinHabit}
            day={toDayKey(new Date())}
            users={users}
            onComplete={handleJointComplete}
            onClose={handleCheckinModalClose}
          />
        )}
        {checkinHabit &&
          checkinMode === 'form' &&
          (checkinHabit.type === 'colaborativo' ? (
            <HabitSubtaskChecklist
              habit={checkinHabit}
              day={toDayKey(new Date())}
              checkins={checkinsByHabit.get(checkinHabit._id) || []}
              onChanged={reload}
            />
          ) : (
            <HabitCheckinForm
              habit={checkinHabit}
              day={toDayKey(new Date())}
              onSaved={handleCheckinSaved}
              onCancel={handleCheckinModalClose}
            />
          ))}
      </Modal>

      <ConfirmDialog
        open={!!routineToDelete}
        title="Apagar rotina"
        message={`Apagar a rotina "${routineToDelete?.routine.name ?? ''}"? O compromisso e a tarefa somem; o hábito vai para os arquivados com as marcações.`}
        confirmLabel="Apagar rotina"
        loading={routineToDelete ? isPending(routineToDelete.habit._id) : false}
        onCancel={() => setRoutineToDelete(null)}
        onConfirm={handleDeleteRoutine}
      />

      <ConfirmDialog
        open={!!habitToDelete}
        title="Excluir hábito"
        message={`Excluir "${habitToDelete?.name ?? ''}" permanentemente? Todo o histórico de check-ins vai junto e essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={habitToDelete ? isPending(habitToDelete._id) : false}
        onCancel={() => setHabitToDelete(null)}
        onConfirm={handleDelete}
      />

      <Modal open={!!historyHabit} onClose={() => setHistoryHabit(null)} title={`Histórico: ${historyHabit?.name ?? ''}`}>
        {historyHabit && (
          <HabitHistoryView
            habit={historyHabit}
            checkins={checkinsByHabit.get(historyHabit._id) || []}
            users={users}
          />
        )}
      </Modal>
    </section>
  );
}
