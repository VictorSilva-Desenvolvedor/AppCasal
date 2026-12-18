import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  currentPermission,
  isWebPushSupported,
  resubscribeSilently,
  usePushSubscription,
} from '../../hooks/usePushSubscription.js';
import { decideWebPush } from '../../lib/webPushInvite.js';
import { useToast } from '../../hooks/useToast.js';

const DISMISS_KEY = 'appcasal_push_invite_dismissed_at';

function readDismissedAt() {
  try {
    return localStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

// Avisos no navegador: quem já deu permissão é reinscrito sozinho; quem ainda
// não respondeu vê um convite discreto, que pode ser dispensado por um tempo.
// No app Android não faz nada (lá quem entrega é o Firebase).
export function WebPushInvite() {
  const { subscribe, loading } = usePushSubscription();
  const { showToast } = useToast();
  const [decision] = useState(() =>
    decideWebPush({
      native: Capacitor.isNativePlatform(),
      supported: isWebPushSupported(),
      permission: currentPermission(),
      dismissedAt: readDismissedAt(),
    })
  );
  const [visible, setVisible] = useState(decision === 'invite');

  useEffect(() => {
    if (decision !== 'resubscribe') return;
    resubscribeSilently().catch((err) => console.error('Falha ao reinscrever avisos do navegador:', err.message));
  }, [decision]);

  if (!visible) return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Sem armazenamento: o convite volta na próxima visita, sem problema.
    }
    setVisible(false);
  }

  async function activate() {
    try {
      const granted = await subscribe();
      setVisible(false);
      if (granted) showToast('Avisos ativados neste aparelho', 'success');
      else if (currentPermission() === 'default') dismiss();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="push-invite" role="region" aria-label="Avisos neste aparelho">
      <p className="push-invite-text">Receber os avisos do app neste aparelho?</p>
      <div className="push-invite-actions">
        <button type="button" className="push-invite-dismiss" onClick={dismiss}>
          Agora não
        </button>
        <button type="button" className="push-invite-accept" onClick={activate} disabled={loading}>
          Ativar
        </button>
      </div>
    </div>
  );
}
