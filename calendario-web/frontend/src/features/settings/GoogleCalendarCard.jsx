import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Button } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { googleReturnMessage, googleStatusText } from './googleCalendarUtils.js';

// "Google Agenda" (agenda-google): cada pessoa conecta a própria conta e o app
// escreve na agenda "AppCasal" dela. Conectar é pela versão web: o Google não
// deixa entrar por dentro do app Android.
export function GoogleCalendarCard() {
  const { showToast } = useToast();
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setState('loading');
    try {
      setData(await api.getGoogleStatus());
      setState('ready');
    } catch {
      setState('error');
    }
  }

  useEffect(() => {
    load();
    // A volta do Google: ?google=ok|cancelado|erro|sem-permissao. Mostra e limpa o endereço.
    const params = new URLSearchParams(window.location.search);
    const message = googleReturnMessage(params.get('google'));
    if (message) {
      showToast(message, params.get('google') === 'ok' ? 'success' : 'error');
      params.delete('google');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(fn, success) {
    setBusy(true);
    try {
      await fn();
      if (success) showToast(success, 'success');
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function connect() {
    setBusy(true);
    try {
      const { url } = await api.connectGoogle();
      window.location.assign(url);
    } catch (err) {
      showToast(err.message, 'error');
      setBusy(false);
    }
  }

  const text = state === 'ready' ? googleStatusText(data, { native: Capacitor.isNativePlatform() }) : null;
  const connected = data?.me?.status === 'connected';

  return (
    <section className="card settings-form" aria-labelledby="google-calendar-title">
      <h3 id="google-calendar-title">Google Agenda</h3>
      {state === 'loading' && <p role="status">Carregando…</p>}
      {state === 'error' && (
        <p role="alert">
          Não deu para carregar a conexão.{' '}
          <Button variant="secondary" onClick={load}>
            Tentar de novo
          </Button>
        </p>
      )}
      {text && (
        <>
          <p>
            <strong>{text.headline}</strong>
            {text.lines.map((line) => (
              <span key={line}>
                <br />
                {line}
              </span>
            ))}
          </p>
          {text.partner && <p className="field-hint">{text.partner}</p>}
          {(text.action === 'connect' || text.action === 'reconnect') && (
            <Button onClick={connect} loading={busy}>
              {text.action === 'reconnect' ? 'Reconectar' : 'Conectar'}
            </Button>
          )}
          {connected && (
            <div className="google-calendar-actions">
              <Button variant="secondary" onClick={() => run(api.resendGoogle, 'Tudo vai ser enviado de novo.')} loading={busy}>
                Reenviar tudo
              </Button>{' '}
              <Button variant="secondary" onClick={() => run(api.disconnectGoogle, 'Google Agenda desconectado.')} loading={busy}>
                Desconectar
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
