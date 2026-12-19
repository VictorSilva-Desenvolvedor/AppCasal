// Frases e contas da página Avisos (ajustes-de-avisos). Funções puras, com
// teste em avisosUtils.test.js. Horas sempre na de São Paulo, como o servidor.

export const LEVELS = [
  { value: 'essencial', label: 'Essencial', hint: 'Só o que não pode passar: compromissos, hábito na hora, contas, perguntas do robô e o resumo da manhã.' },
  { value: 'medio', label: 'Médio', hint: 'O essencial mais tarefas, o que seu par fez, sequência em risco e o fechamento do dia.' },
  { value: 'completo', label: 'Completo', hint: 'Tudo, inclusive parciais, placar, prévia de amanhã e sugestões para completar o dia.' },
];

export const TONES = [
  { value: 'direto', label: 'Direto', example: 'Dentista em 1 hora. Sai até 14h20.' },
  { value: 'carinhoso', label: 'Carinhoso', example: 'Dentista daqui a 1 hora. Dá tempo de sair com calma até 14h20.' },
  { value: 'brincalhao', label: 'Brincalhão', example: 'Dentista em 1 hora! Os dentes agradecem se você sair até 14h20.' },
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
