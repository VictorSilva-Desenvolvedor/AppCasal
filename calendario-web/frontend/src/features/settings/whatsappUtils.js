// Textos do WhatsApp do robô (whatsapp-na-vps), a partir de GET /api/whatsapp/status:
// o cartão em Configurações e a faixa da tela inicial.

const SP = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function when(iso) {
  const parts = Object.fromEntries(SP.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  return `${parts.day}/${parts.month} às ${parts.hour}h${parts.minute}`;
}

export function durationLabel(minutes) {
  const m = Math.max(1, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

function minutesSince(iso, now) {
  return (now.getTime() - new Date(iso).getTime()) / 60000;
}

function agoLabel(iso, now) {
  const minutes = minutesSince(iso, now);
  if (minutes < 1) return 'agora há pouco';
  return `há ${durationLabel(minutes)}`;
}

function groupLine(data) {
  if (!data.group) return 'Nenhum grupo cadastrado.';
  const names = (data.members || []).map((m) => m.name).filter(Boolean);
  return names.length === 2 ? `Grupo: ${data.group.name} (${names[0]} e ${names[1]}).` : `Grupo: ${data.group.name}. Falta dizer quem é quem.`;
}

// -> { headline, tone, lines, outages, canPair }
// tone: 'ok' | 'warn' | 'off' (só para a cor do texto).
export function whatsappStatusText(data, { now = new Date() } = {}) {
  const status = data?.status || 'off';
  const lines = [];
  let headline;
  let tone = 'warn';
  let canPair = false;

  if (status === 'connected') {
    headline = data.since ? `Conectado desde ${when(data.since)}.` : 'Conectado.';
    tone = 'ok';
    lines.push(groupLine(data));
    if (data.lastSignalAt) lines.push(`Último sinal: ${agoLabel(data.lastSignalAt, now)}.`);
  } else if (status === 'no-signal') {
    const since = data.outageStartedAt || data.lastSignalAt;
    headline = since ? `Sem sinal há ${durationLabel(minutesSince(since, now))}.` : 'Sem sinal.';
    lines.push('O que for escrito no grupo agora não chega ao app. O servidor tenta religar sozinho.');
  } else if (status === 'app-only') {
    headline = 'Só app.';
    if (data.appOnly?.forced) {
      lines.push('Ligado à mão: o robô não lê nem escreve no grupo.');
    } else {
      lines.push('O número foi desconectado do WhatsApp. Pareie de novo para o robô voltar ao grupo.');
      canPair = true;
    }
  } else if (status === 'disconnected') {
    headline = 'Desconectado.';
    lines.push('Pareie de novo para o robô voltar ao grupo.');
    canPair = true;
  } else if (status === 'connecting') {
    headline = 'Pareando…';
    canPair = true;
  } else {
    headline = 'Não pareado.';
    tone = 'off';
    canPair = true;
  }

  const outages = (data?.outages || [])
    .filter((o) => o.minutes !== null && o.minutes !== undefined)
    .map((o) => `Ficou fora por ${durationLabel(o.minutes)} em ${when(o.startedAt)}.`);
  if (!data?.isOwner && data?.ownerName) lines.push(`O número é de ${data.ownerName}.`);
  return { headline, tone, lines, outages, canPair: canPair && Boolean(data?.isOwner) };
}

// A faixa da tela inicial, ou null quando está tudo bem (ou sem WhatsApp).
export function whatsappBanner(data, { now = new Date() } = {}) {
  const status = data?.status;
  if (status === 'no-signal') {
    const since = data.outageStartedAt || data.lastSignalAt;
    const time = since ? ` há ${durationLabel(minutesSince(since, now))}` : '';
    return `Robô sem sinal${time}: o que for escrito no grupo não chega ao app.`;
  }
  if (status === 'disconnected') return 'Robô desconectado do WhatsApp: pareie de novo em Configurações.';
  if (status === 'app-only') return 'Modo "só app": o robô não está lendo o grupo.';
  return null;
}

// "07:00" -> "7h"; "08:30" -> "8h30".
function hourLabel(time) {
  const [h, m] = String(time || '07:00').split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}

// O estado das mensagens automáticas no grupo (resumo-no-grupo), no cartão.
export function groupPostsText(data) {
  const posts = data?.groupPosts;
  if (!posts?.enabled) return 'Desligado.';
  if (!data.group) return 'Pausado: nenhum grupo cadastrado.';
  const status = data.status;
  if (status === 'no-signal') return 'Pausado: robô sem sinal.';
  if (status === 'app-only') return 'Pausado: modo "só app".';
  if (status !== 'connected') return 'Pausado: robô desconectado.';
  const last = posts.lastMorningAt ? ` Último: ${when(posts.lastMorningAt)}.` : '';
  return `Resumo no grupo às ${hourLabel(posts.morningTime)}.${last}`;
}
