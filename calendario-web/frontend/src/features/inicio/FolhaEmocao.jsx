import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { useEmotionClock } from '../../hooks/useEmotionClock.js';
import { useToast } from '../../hooks/useToast.js';
import { EmotionBottomSheet } from '../emocoes/EmotionBottomSheet.jsx';
import { EmotionEntryForm } from '../emocoes/EmotionEntryForm.jsx';
import { PoteDoDia } from '../emocoes/PoteDoDia.jsx';
import { askQuestion } from '../emocoes/emocoesUtils.js';

// A folha "Como você está nesta tarde?" da tela inicial: a mesma que o app
// abre sozinho uma vez por faixa, a do botão "Como estou" e a que um aviso
// abre (emocoes-popup). Some com um toque (fora, no fechar, no voltar do
// Android ou no Esc).
// O pote dos dois só aparece para quem já marcou a emoção de hoje: antes,
// fica um convite no lugar; logo depois de marcar, a folha mostra o pote.
export function FolhaEmocao({ open, onClose, onSaved }) {
  const { dayKey, period } = useEmotionClock();
  const { user } = useAuth();
  const { users } = useCalendarData();
  const { showToast } = useToast();
  const question = askQuestion(period);
  const partnerName = users.find((u) => u._id !== user?._id)?.name;

  const [dayEntries, setDayEntries] = useState([]);
  const [justSaved, setJustSaved] = useState(false);
  const seqRef = useRef(0);

  const loadDay = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const data = await api.getEmotionEntries({ day: dayKey });
      if (seq === seqRef.current) setDayEntries(data);
    } catch (err) {
      console.error('Falha ao carregar o pote do dia', err);
    }
  }, [dayKey]);

  useEffect(() => {
    if (!open) {
      setJustSaved(false);
      return;
    }
    loadDay();
  }, [open, loadDay]);

  async function saved() {
    await loadDay();
    setJustSaved(true);
    showToast('Emoção registrada', 'success');
    onSaved?.();
  }

  const label = justSaved ? 'Pote de hoje' : question;

  return (
    <EmotionBottomSheet open={open} onClose={onClose} label={label}>
      {open && justSaved && (
        <>
          <h2 className="inicio-emocao-title">Pote de hoje</h2>
          <div className="emotion-jar-block">
            <PoteDoDia entries={dayEntries} userId={user?._id} dayKey={dayKey} partnerName={partnerName} compact />
            <button type="button" className="emotion-jar-done" onClick={onClose}>
              Pronto
            </button>
          </div>
        </>
      )}
      {open && !justSaved && (
        <>
          <h2 className="inicio-emocao-title">{question}</h2>
          <EmotionEntryForm day={dayKey} period={period} onSaved={saved} />
          <div className="inicio-emocao-pote">
            <PoteDoDia entries={dayEntries} userId={user?._id} dayKey={dayKey} partnerName={partnerName} compact />
          </div>
          <p className="inicio-emocao-history">
            <Link to="/app/emocoes" onClick={onClose}>
              Ver meu histórico
            </Link>
          </p>
        </>
      )}
    </EmotionBottomSheet>
  );
}
