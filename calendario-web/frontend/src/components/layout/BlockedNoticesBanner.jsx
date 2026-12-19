import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { isWebPushSupported } from '../../hooks/usePushSubscription.js';

// Faixa "avisos bloqueados" (medir-avisos): aparece ao abrir o app quando as
// notificações deste aparelho estão bloqueadas. Fecha até a próxima abertura.
// Só o funcional: usa o mesmo visual do convite de avisos.
export function BlockedNoticesBanner() {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (Capacitor.isNativePlatform()) {
        const status = await PushNotifications.checkPermissions();
        if (!cancelled) setBlocked(status.receive === 'denied');
      } else if (isWebPushSupported() && Notification.permission === 'denied') {
        if (!cancelled) setBlocked(true);
      }
    }
    check().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!blocked) return null;
  const where = Capacitor.isNativePlatform() ? 'nas configurações do celular' : 'nas configurações do navegador';
  return (
    <div className="push-invite" role="status" aria-label="Avisos bloqueados">
      <p className="push-invite-text">Os avisos do app estão bloqueados neste aparelho. Libere {where} para voltar a receber.</p>
      <div className="push-invite-actions">
        <button type="button" className="push-invite-dismiss" onClick={() => setBlocked(false)}>
          Fechar
        </button>
      </div>
    </div>
  );
}
