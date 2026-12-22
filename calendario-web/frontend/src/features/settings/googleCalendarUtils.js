// Textos do cartão "Google Agenda" (agenda-google), a partir de GET /api/google/status.
// action: 'connect' | 'reconnect' | 'disconnect' | null (o botão principal).

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

export function agoLabel(iso, now) {
  const minutes = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'agora há pouco';
  if (minutes < 60) return `há ${plural(minutes, 'minuto', 'minutos')}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${plural(hours, 'hora', 'horas')}`;
  return `há ${plural(Math.round(hours / 24), 'dia', 'dias')}`;
}

function partnerText(partner) {
  if (!partner) return null;
  return partner.status === 'disconnected'
    ? `${partner.name} ainda não conectou a agenda dela.`
    : `${partner.name} já conectou a agenda dela.`;
}

export function googleStatusText(data, { now = new Date(), native = false } = {}) {
  const me = data?.me || { status: 'disconnected', pending: 0, failing: 0 };
  const partner = partnerText(data?.partner);
  if (!data?.enabled) {
    return { headline: 'Ainda não configurado no servidor.', lines: [], action: null, partner: null };
  }

  const lines = [];
  let headline;
  let action;
  if (me.status === 'connected') {
    headline = `Conectado como ${me.email}.`;
    action = 'disconnect';
    if (me.lastSyncAt) lines.push(`Última ida ao Google: ${agoLabel(me.lastSyncAt, now)}.`);
    if (me.failing > 0) lines.push(`${plural(me.pending, 'compromisso', 'compromissos')} esperando o Google voltar.`);
    else if (me.pending > 0) lines.push(`${plural(me.pending, 'compromisso', 'compromissos')} a caminho.`);
    if (me.lastError) lines.push(`Último erro: ${me.lastError}`);
    return { headline, lines, action, partner };
  }

  if (me.status === 'needs-reconnect') {
    headline = `A conexão com ${me.email} caiu. Reconecte.`;
    action = 'reconnect';
    if (me.pending > 0) lines.push(`${plural(me.pending, 'compromisso', 'compromissos')} esperando a reconexão.`);
  } else {
    headline = 'Não conectado.';
    action = 'connect';
  }
  if (native) {
    action = null;
    lines.push('Para conectar, abra o app no navegador (o Google não deixa entrar por dentro do app).');
  }
  return { headline, lines, action, partner };
}

// A volta do Google para Configurações (?google=ok|cancelado|erro|sem-permissao).
export function googleReturnMessage(result) {
  if (result === 'ok') return 'Google Agenda conectado.';
  if (result === 'sem-permissao') return 'Faltou marcar a permissão da agenda. Conecte de novo e marque todas as caixinhas.';
  if (result === 'cancelado') return 'Conexão cancelada no Google.';
  if (result === 'erro') return 'Não deu para conectar o Google Agenda. Tente de novo.';
  return null;
}
