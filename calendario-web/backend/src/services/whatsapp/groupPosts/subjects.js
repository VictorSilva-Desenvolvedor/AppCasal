// A lista FECHADA dos assuntos do casal que podem virar mensagem automática no
// grupo (resumo-no-grupo). Um tipo novo de aviso nunca vai ao grupo por
// descuido: precisa entrar aqui. Humor do parceiro, incentivo, perguntas do
// robô, hábito de cada um e qualquer coisa da família E ficam de fora por regra.
//
// Cada assunto diz a janela do dia: a hora de sair e até quando ainda vale
// (passou disso, é descartado, não sai atrasado). `package`: faz parte do
// pacote da manhã (o resumo e as enquetes saem juntos, sem a distância mínima).
const { dayOfWeekFromKey } = require('../../../utils/dayKey');

const SUNDAY = 0;
const DEFAULT_MORNING = '07:00';

function plusHours(time, hours) {
  const [h, m] = time.split(':').map(Number);
  const total = Math.min(h * 60 + m + hours * 60, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function morningWindow(settings) {
  const at = settings?.morningTime || DEFAULT_MORNING;
  return { at, until: plusHours(at, 3) };
}

const LIST = [
  { code: 'manha', package: true, window: (settings) => morningWindow(settings) },
  // As enquetes saem logo depois do resumo, na mesma janela.
  { code: 'tarefas', package: true, window: (settings) => morningWindow(settings) },
  { code: 'cobranca', package: false, window: () => ({ at: '18:00', until: '21:00' }) },
  // Domingo, junto do resumo da semana na conversa; até o silêncio da noite.
  { code: 'semanal', package: false, window: (settings, dayKey) => (dayOfWeekFromKey(dayKey) === SUNDAY ? { at: '19:00', until: '21:59' } : null) },
];

const CODES = LIST.map((s) => s.code);

function isCoupleSubject(code) {
  return CODES.includes(code);
}

function get(code) {
  const found = LIST.find((s) => s.code === code);
  if (!found) throw new Error(`Este assunto não vai ao grupo: ${code}`);
  return found;
}

module.exports = { CODES, LIST, isCoupleSubject, get, DEFAULT_MORNING };
