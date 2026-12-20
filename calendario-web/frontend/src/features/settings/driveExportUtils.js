// Textos do cartão "Conversas no Drive" (contexto-no-drive), a partir de
// GET /api/google/drive/status. action: 'connect' | 'reconnect' | 'disconnect' | null.
import { agoLabel } from './googleCalendarUtils.js';

const NATIVE_LINE = 'Para conectar, abra o app no navegador (o Google não deixa entrar por dentro do app).';

export function driveStatusText(data, { now = new Date(), native = false } = {}) {
  if (!data?.enabled) {
    return { headline: 'Ainda não configurado no servidor.', lines: [], action: null };
  }
  const lines = [];
  let headline;
  let action;
  if (data.status === 'connected') {
    headline = `Conectado ao Drive de ${data.email}.`;
    action = 'disconnect';
    lines.push(`Pasta: ${data.folderName}.`);
    if (data.lastSentAt) lines.push(`Última ida ao Drive: ${agoLabel(data.lastSentAt, now)}.`);
    if (data.failures > 0) {
      lines.push(`O Drive falhou ${data.failures} ${data.failures === 1 ? 'vez' : 'vezes seguidas'}; tenta de novo sozinho. Último erro: ${data.lastError}`);
    }
  } else if (data.status === 'needs-reconnect') {
    headline = `Drive desconectado: a autorização de ${data.email} caiu. Reconecte.`;
    action = 'reconnect';
  } else {
    headline = 'Drive desconectado.';
    action = 'connect';
  }
  if (!data.canManage) {
    action = null;
    if (data.ownerName) lines.push(`Só ${data.ownerName} pode mudar esta conexão.`);
  } else if (native && action !== 'disconnect') {
    action = null;
    lines.push(NATIVE_LINE);
  }
  return { headline, lines, action };
}

// A volta do Google para Configurações (?drive=ok|cancelado|erro|sem-permissao).
export function driveReturnMessage(result) {
  if (result === 'ok') return 'Google Drive conectado.';
  if (result === 'sem-permissao') return 'Faltou marcar a permissão do Drive na tela do Google. Conecte de novo e deixe marcada.';
  if (result === 'cancelado') return 'Conexão cancelada no Google.';
  if (result === 'erro') return 'Não deu para conectar o Google Drive. Tente de novo.';
  return null;
}
