import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Icon, Modal } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { EventForm } from '../calendar/EventForm.jsx';
import { TarefaFormModal } from '../tarefas/TarefaFormModal.jsx';
import { FinanceEntryForm } from '../financeiro/FinanceEntryForm.jsx';
import { currentMonthYear, isGoalArchived } from '../financeiro/financeUtils.js';

// Os quatro botões rápidos: abrem os formulários que já existem nos módulos.
// "Como estou" abre a folha de emoções da tela inicial (onEmotion), a mesma
// que o app abre sozinho.
export function AtalhosRapidos({ me, partner, day, onSaved, onEmotion }) {
  const { users } = useCalendarData();
  const { showToast } = useToast();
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
        <Button variant="secondary" className="inicio-atalho is-compromisso" onClick={() => setOpen('compromisso')}>
          <span className="inicio-seixo" aria-hidden="true"><Icon name="calendar" /></span> Compromisso
        </Button>
        <Button variant="secondary" className="inicio-atalho is-tarefa" onClick={() => setOpen('tarefa')} disabled={!meUser}>
          <span className="inicio-seixo" aria-hidden="true"><Icon name="check-circle" /></span> Tarefa
        </Button>
        <Button variant="secondary" className="inicio-atalho is-gasto" onClick={openGasto} loading={loadingFinance}>
          <span className="inicio-seixo" aria-hidden="true"><Icon name="wallet" /></span> Gasto
        </Button>
        <Button variant="secondary" className="inicio-atalho is-emocao" onClick={onEmotion}>
          <span className="inicio-seixo" aria-hidden="true"><Icon name="smile" /></span> Como estou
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

    </>
  );
}
