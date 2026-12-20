import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Button } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { driveReturnMessage, driveStatusText } from './driveExportUtils.js';

// "Conversas no Drive" (contexto-no-drive): o dono conecta o Google Drive dele
// e o app escreve ali, a cada 10 minutos, as conversas com o robô e o contexto
// do casal. Só pede o Drive: quem usa só a agenda não precisa conectar aqui.
// Tela só funcional; o visual vem com o redesenho.
export function DriveExportCard() {
  const { showToast } = useToast();
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setState('loading');
    try {
      setData(await api.getDriveStatus());
      setState('ready');
    } catch {
      setState('error');
    }
  }

  useEffect(() => {
    load();
    // A volta do Google: ?drive=ok|cancelado|erro|sem-permissao. Mostra e limpa.
    const params = new URLSearchParams(window.location.search);
    const message = driveReturnMessage(params.get('drive'));
    if (message) {
      showToast(message, params.get('drive') === 'ok' ? 'success' : 'error');
      params.delete('drive');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connect() {
    setBusy(true);
    try {
      const { url } = await api.connectDrive();
      window.location.assign(url);
    } catch (err) {
      showToast(err.message, 'error');
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    try {
      await api.disconnectDrive();
      showToast('Google Drive desconectado. O envio parou.', 'success');
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  // Só aparece para o espaço que manda ao Drive (o casal principal).
  if (state === 'ready' && !data?.enabled) return null;
  const text = state === 'ready' ? driveStatusText(data, { native: Capacitor.isNativePlatform() }) : null;

  return (
    <section className="card settings-form" aria-labelledby="drive-export-title">
      <h3 id="drive-export-title">Conversas no Drive</h3>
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
          <p className="field-hint">
            As conversas com o robô e o contexto do casal vão como texto para uma pasta no seu Drive, para outro
            assistente poder ler. O app só vê os arquivos que ele mesmo criou.
          </p>
          {(text.action === 'connect' || text.action === 'reconnect') && (
            <Button onClick={connect} loading={busy}>
              {text.action === 'reconnect' ? 'Reconectar' : 'Conectar o Drive'}
            </Button>
          )}
          {text.action === 'disconnect' && (
            <Button variant="secondary" onClick={disconnect} loading={busy}>
              Desconectar
            </Button>
          )}
        </>
      )}
    </section>
  );
}
