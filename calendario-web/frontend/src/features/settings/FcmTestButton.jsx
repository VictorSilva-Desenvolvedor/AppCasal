import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { Button } from '../../components/ui/index.js';

// Testes de aviso: o envio na hora (só no celular, confere o push nativo) e o
// "aviso de teste em 1 minuto", que passa pela fila e pelo relógio do servidor
// e prova o caminho inteiro (funciona no celular e no navegador).
export function FcmTestButton() {
  const [loading, setLoading] = useState(false);
  const [queuedLoading, setQueuedLoading] = useState(false);
  const { showToast } = useToast();
  const isNative = Capacitor.isNativePlatform();

  async function handleTestPush() {
    setLoading(true);
    try {
      const result = await api.testPush();
      showToast(result.message, result.sent ? 'success' : 'error');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleQueuedTest() {
    setQueuedLoading(true);
    try {
      const result = await api.testQueuedPush();
      showToast(result.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setQueuedLoading(false);
    }
  }

  return (
    <div className="card settings-form">
      <h3>Testar avisos</h3>
      <p>
        O aviso de teste em 1 minuto passa pela fila do servidor, como os avisos de verdade: toque, feche o app e
        espere. Entre 22h e 4h30 ele não sai.
      </p>
      <Button type="button" variant="secondary" loading={queuedLoading} onClick={handleQueuedTest}>
        Aviso de teste em 1 minuto
      </Button>
      {isNative && (
        <>
          <p>Ou envie agora mesmo para este celular, para conferir se o push está chegando.</p>
          <Button type="button" variant="secondary" loading={loading} onClick={handleTestPush}>
            Enviar notificação de teste
          </Button>
        </>
      )}
    </div>
  );
}
