import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Icon, Modal } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { useEmotionClock } from '../../hooks/useEmotionClock.js';
import { EventForm } from '../calendar/EventForm.jsx';
import { TarefaFormModal } from '../tarefas/TarefaFormModal.jsx';
import { FinanceEntryForm } from '../financeiro/FinanceEntryForm.jsx';
import { currentMonthYear, isGoalArchived } from '../financeiro/financeUtils.js';
import { EmotionBottomSheet } from '../emocoes/EmotionBottomSheet.jsx';
import { EmotionEntryForm } from '../emocoes/EmotionEntryForm.jsx';

// Os quatro botões rápidos: abrem os formulários que já existem nos módulos.
export function AtalhosRapidos({ me, partner, day, onSaved }) {
  const { users } = useCalendarData();
  const { showToast } = useToast();
  const emotionClock = useEmotionClock();
  const [open, setOpen] = useState(null);
  const [finance, setFinance] = useState(null);
  const [loadingFinance, setLoadingFinance] = useState(false);

  const meUser = me ? { _id: me.id, name: me.name } : null;
  const partnerUser = partner ? { _id: partner.id, name: partner.name } : null;

  function close() {
    setOpen(null);
  }

  function saved() {
    setOpen(null);
    onSaved();
  }

  async function openGasto() {
    setLoadingFinance(true);
    try {
      const [categories, months, goals] = await Promise.all([
        api.getFinanceCategories(),
        api.getFinanceMonths(),
        api.getFinanceGoals(),
      ]);
      const { month, year } = currentMonthYear();
      const record = months.find((m) => m.month === month && m.year === year);
      if (record?.status === 'fechado') {
        setOpen('gasto-fechado');
        return;
      }
      setFinance({ categories, goals: goals.filter((g) => !isGoalArchived(g)) });
      setOpen('gasto');
    } catch (err) {
      showToast(err.message || 'Não deu para abrir o gasto', 'error');
    } finally {
      setLoadingFinance(false);
    }
  }

  async function addTask(payload) {
    try {
      await api.createTaskItem(payload);
      onSaved();
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  }

  return (
    <>
      <div className="inicio-atalhos" role="group" aria-label="Atalhos">
        <Button variant="secondary" onClick={() => setOpen('compromisso')}>
          <Icon name="calendar" /> Compromisso
        </Button>
        <Button variant="secondary" onClick={() => setOpen('tarefa')} disabled={!meUser}>
          <Icon name="check-circle" /> Tarefa
        </Button>
        <Button variant="secondary" onClick={openGasto} loading={loadingFinance}>
          <Icon name="wallet" /> Gasto
        </Button>
        <Button variant="secondary" onClick={() => setOpen('emocao')}>
          <Icon name="smile" /> Como estou
        </Button>
      </div>

      <Modal open={open === 'compromisso'} onClose={close} title="Novo compromisso">
        {open === 'compromisso' && <EventForm dateKey={day} onCancel={close} onSaved={saved} />}
      </Modal>

      <Modal open={open === 'tarefa'} onClose={close} title="Nova tarefa">
        {open === 'tarefa' && meUser && (
          <TarefaFormModal me={meUser} partner={partnerUser} onAdd={addTask} onClose={close} />
        )}
      </Modal>

      <Modal open={open === 'gasto'} onClose={close} title="Novo gasto">
        {open === 'gasto' && finance && (
          <FinanceEntryForm
            categories={finance.categories}
            users={users}
            goals={finance.goals}
            monthLocked={false}
            editingEntry={null}
            forcedType="despesa"
            onSaved={saved}
            onCancelEdit={close}
          />
        )}
      </Modal>

      <Modal open={open === 'gasto-fechado'} onClose={close} title="Mês fechado">
        <p>O mês deste gasto já foi fechado. Para lançar, reabra o mês no Financeiro.</p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={close}>
            Fechar
          </Button>
          <Link className="btn btn-primary" to="/app/financeiro">
            Ir ao Financeiro
          </Link>
        </div>
      </Modal>

      <EmotionBottomSheet open={open === 'emocao'} onClose={close} label="Como você está">
        {open === 'emocao' && (
          <EmotionEntryForm day={emotionClock.dayKey} period={emotionClock.period} onSaved={saved} />
        )}
      </EmotionBottomSheet>
    </>
  );
}
