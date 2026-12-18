import { usePushSubscription } from '../../hooks/usePushSubscription.js';
import { useToast } from '../../hooks/useToast.js';
import { Button } from '../../components/ui/index.js';

export function PushNotificationToggle() {
  const { supported, subscribed, loading, subscribe, unsubscribe } = usePushSubscription();
  const { showToast } = useToast();

  if (!supported) return null;

  async function handleToggle() {
    try {
      if (subscribed) {
        await unsubscribe();
        showToast('Notificações push desativadas neste dispositivo', 'success');
      } else {
        const granted = await subscribe();
        if (granted) showToast('Notificações push ativadas neste dispositivo', 'success');
        else showToast('O navegador não deu permissão para avisos', 'error');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="card settings-form">
      <h3>Notificações push</h3>
      <p>Recebe os lembretes de evento e de hábito neste dispositivo.</p>
      <Button type="button" variant={subscribed ? 'secondary' : 'primary'} loading={loading} onClick={handleToggle}>
        {subscribed ? 'Desativar notificações push' : 'Ativar notificações push'}
      </Button>
    </div>
  );
}
