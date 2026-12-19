// Frases e contas da página Avisos (ajustes-de-avisos). Funções puras, com
// teste em avisosUtils.test.js. Horas sempre na de São Paulo, como o servidor.

export const LEVELS = [
  { value: 'essencial', label: 'Essencial', hint: 'Só o que não pode passar: compromissos, hábito na hora, contas, perguntas do robô e o resumo da manhã.' },
  { value: 'medio', label: 'Médio', hint: 'O essencial mais tarefas, o que seu par fez, sequência em risco e o fechamento do dia.' },
  { value: 'completo', label: 'Completo', hint: 'Tudo, inclusive parciais, placar, prévia de amanhã e sugestões para completar o dia.' },
];

export const TONES = [
  // Exemplos da segunda linha para "Academia às 18h", com o par já tendo ido
  // (texto-por-ia: a IA só escreve a linha de baixo; título e horário são do app).
  { value: 'direto', label: 'Direto', example: 'Seu par já foi. Falta você.' },
  { value: 'carinhoso', label: 'Carinhoso', example: 'Seu par já fez a parte dele. Vai lá, a sequência te espera.' },
  { value: 'brincalhao', label: 'Brincalhão', example: 'Seu par já suou hoje. Não vai deixar ganhar sozinho.' },
];

export const SOUND_CHOICES = [
  { value: 'app', label: 'Como o app sugere' },
  { value: 'on', label: 'Sempre com som' },
  { value: 'off', label: 'Sempre em silêncio' },
];

export const PAUSE_MINUTES = 120;

const levelLabel = (value) => LEVELS.find((l) => l.value === value)?.label || '';

// "22:00" -> "22h"; "04:30" -> "4h30".
export function formatHour(time) {
  const [h, m] = String(time).split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}

export function isValidTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function spTime(date) {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(date));
  const get = (type) => parts.find((p) => p.type === type)?.value || '00';
  return `${get('hour')}:${get('minute')}`;
}

export function isPaused(pausedUntil, now = new Date()) {
  return Boolean(pausedUntil) && new Date(pausedUntil).getTime() > now.getTime();
}

export function pauseLabel(pausedUntil) {
  return `Pausado até ${formatHour(spTime(pausedUntil))}`;
}

// "5 de 6 ligados" (ou "Desligada", com a família inteira desligada).
export function countLabel(family) {
  if (!family.on) return 'Desligada';
  const total = family.types.length;
  const on = family.types.filter((t) => t.on).length;
  return `${on} de ${total} ${total === 1 ? 'ligado' : 'ligados'}`;
}

// O resumo da linha "Avisos" em Configurações.
export function settingsSummary(settings, now = new Date()) {
  if (!settings) return '';
  if (isPaused(settings.pausedUntil, now)) return pauseLabel(settings.pausedUntil);
  const level = levelLabel(settings.notify?.level || 'completo');
  if (settings.quietEnabled === false) return `${level} · sem silêncio à noite`;
  return `${level} · silêncio das ${formatHour(settings.quietStart || '22:00')} às ${formatHour(settings.quietEnd || '04:30')}`;
}

export function estimateLine(count) {
  return Number.isFinite(count) ? `perto de ${count} por dia agora` : '';
}

export function soundHint(suggested) {
  if (suggested === 'on') return 'Como o app sugere: todos tocam.';
  if (suggested === 'off') return 'Como o app sugere: todos chegam em silêncio.';
  return 'Como o app sugere: os que pedem atenção tocam; os outros chegam em silêncio.';
}

// Liga ou desliga um tipo na lista de tipos desligados.
export function toggleType(mutedTypes, code, on) {
  const rest = mutedTypes.filter((c) => c !== code);
  return on ? rest : [...rest, code];
}

// ---------------------------------------------------------------------------
// "Como estão meus avisos" (medir-avisos): o que o motor mudou.

function dayMonth(iso) {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
}

// "Placar do meio-dia mudou de 12h30 para 13h" / "Sugestão de filme em descanso até 01/01".
export function adjustmentLine(adj) {
  if (adj.kind === 'move') return `${adj.label} mudou de ${formatHour(adj.fromTime)} para ${formatHour(adj.toTime)}`;
  return `${adj.label} em descanso até ${dayMonth(adj.until)}`;
}

// O motivo em números.
export function adjustmentReason(adj) {
  const r = adj.reason || {};
  if (adj.kind === 'move') {
    const near = r.bestTime ? ` e costuma reagir perto das ${formatHour(r.bestTime)}` : '';
    return `Você reagiu a ${r.reacted ?? 0} de ${r.measured ?? 0} nos últimos 28 dias${near}.`;
  }
  return `Ficou sem reação em ${r.ignored ?? 0} de ${r.measured ?? 0} nos últimos 28 dias.`;
}

const restOver = (adj, now) => adj.kind === 'rest' && adj.until && new Date(adj.until).getTime() <= now.getTime();

export function canUndo(adj, now = new Date()) {
  return !adj.undoneAt && !restOver(adj, now);
}

// Situação mostrada ao lado da linha ('' quando ainda vale).
export function adjustmentState(adj, now = new Date()) {
  if (adj.undoneAt) return 'Desfeita';
  if (restOver(adj, now)) return 'O descanso acabou';
  return '';
}

export function adjustmentsEmpty(autoTune) {
  return autoTune
    ? 'O app ainda não mudou nada nos seus avisos.'
    : 'Ajustar sozinho está desligado: o app não muda horários nem põe avisos em descanso.';
}

const GROUP_NAMES = { atencao: 'Atenção', casal: 'Casal', conversa: 'Conversa', sistema: 'Sistema' };

// Grupos de som calados nas configurações do Android (estado do aparelho).
export function mutedGroupsLine(groups) {
  if (!groups || groups.length === 0) return '';
  const names = groups.map((g) => GROUP_NAMES[g] || g);
  if (names.length === 1) return `No Android, o grupo ${names[0]} está calado: esses avisos não aparecem.`;
  const list = `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
  return `No Android, os grupos ${list} estão calados: esses avisos não aparecem.`;
}
