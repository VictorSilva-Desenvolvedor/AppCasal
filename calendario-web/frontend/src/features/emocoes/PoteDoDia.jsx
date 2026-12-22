import { EmotionJar } from './EmotionJar.jsx';
import { todayJar } from './emocoesUtils.js';

// O pote do dia com as emoções dos dois. Só abre para quem já marcou a sua
// hoje; antes disso fica um convite no lugar, sem mostrar nada do par.
export function PoteDoDia({ entries, userId, dayKey, compact = false, partnerName }) {
  const jar = todayJar({ entries, userId, dayKey });

  if (!jar.visible) {
    return (
      <p className="emotion-jar-invite">
        <strong>O pote de vocês dois</strong>
        Marque como você está para ver o pote de hoje.
      </p>
    );
  }

  return (
    <div className="emotion-jar-block">
      <EmotionJar entries={jar.entries} resetKey={dayKey} compact={compact} />
      <p className="emotion-jar-caption">
        {partnerName ? `Você e ${partnerName}` : 'Você'} · {jar.entries.length}{' '}
        {jar.entries.length === 1 ? 'emoção' : 'emoções'} hoje
      </p>
    </div>
  );
}
