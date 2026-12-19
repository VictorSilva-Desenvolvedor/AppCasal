import { Link } from 'react-router-dom';
import { useEmotionClock } from '../../hooks/useEmotionClock.js';
import { useToast } from '../../hooks/useToast.js';
import { EmotionBottomSheet } from '../emocoes/EmotionBottomSheet.jsx';
import { EmotionEntryForm } from '../emocoes/EmotionEntryForm.jsx';
import { askQuestion } from '../emocoes/emocoesUtils.js';

// A folha "Como você está nesta tarde?" da tela inicial: a mesma que o app
// abre sozinho uma vez por faixa e a do botão "Como estou" (emocoes-popup).
// Some com um toque (fora, no fechar, no voltar do Android ou no Esc).
// Visual só funcional: será refeito no redesenho.
export function FolhaEmocao({ open, onClose, onSaved }) {
  const { dayKey, period } = useEmotionClock();
  const { showToast } = useToast();
  const question = askQuestion(period);

  async function saved() {
    onClose();
    showToast('Emoção registrada', 'success');
    onSaved?.();
  }

  return (
    <EmotionBottomSheet open={open} onClose={onClose} label={question}>
      {open && (
        <>
          <h2 className="inicio-emocao-title">{question}</h2>
          <EmotionEntryForm day={dayKey} period={period} onSaved={saved} />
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
