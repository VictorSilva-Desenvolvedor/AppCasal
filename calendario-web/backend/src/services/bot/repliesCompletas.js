// As frases prontas das ações de acoes-completas (corrigir, apagar, pausar e
// configurar). Mesmo estilo de replies.js: a IA não escreve a resposta; o
// código preenche com os dados do banco.
const { dayOfWeekFromKey, addDaysToKey } = require('../../utils/dayKey');

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const PERIOD_PHRASE = { manha: 'de manhã', tarde: 'à tarde', noite: 'à noite', 'dia-todo': 'o dia todo' };
const KIND_WORD = { diaria: 'diária', semanal: 'semanal', mensal: 'mensal', unica: 'única' };
const FAMILY_WORD = {
  compromissos: 'compromissos',
  habitos: 'hábitos',
  tarefas: 'tarefas',
  dinheiro: 'dinheiro e veículo',
  casal: 'casal',
  lazer: 'lazer',
  robo: 'robô',
  resumos: 'resumos',
};
const LEVEL_WORD = { essencial: 'Essencial', medio: 'Médio', completo: 'Completo' };
const TONE_WORD = { direto: 'direto', carinhoso: 'carinhoso', brincalhao: 'brincalhão' };
const COLOR_WORD = {
  indigo: 'Índigo',
  rose: 'Rosa',
  blue: 'Azul',
  green: 'Verde',
  orange: 'Laranja',
  red: 'Vermelho',
  teal: 'Turquesa',
  amber: 'Âmbar',
  miku: 'Hatsune Miku',
  'black-green': 'Preto & Verde',
};

function joinWords(words) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} e ${words[words.length - 1]}`;
}

function shortDate(dayKey) {
  return `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
}

function dayLabel(dayKey) {
  return `${WEEKDAYS[dayOfWeekFromKey(dayKey)]}, ${shortDate(dayKey)}`;
}

function money(value) {
  const [int, cents] = Number(value).toFixed(2).split('.');
  return `R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`;
}

// "45.000 km".
function km(value) {
  return `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} km`;
}

function hour(time) {
  const [h, m] = time.split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}

// "toda segunda, quarta e sexta" (semana a partir da segunda).
function everyDays(daysOfWeek) {
  const order = [1, 2, 3, 4, 5, 6, 0].filter((d) => daysOfWeek.includes(d));
  const every = order.length === 1 && [0, 6].includes(order[0]) ? 'todo' : 'toda';
  return `${every} ${joinWords(order.map((d) => WEEKDAYS[d]))}`;
}

const done = {
  // changes: { title?, kind?, period?, ownerName? (null = sua lista) }.
  updateTask({ title, changes }) {
    const parts = [];
    if (changes.title) parts.push(`o nome agora é ${changes.title}`);
    if (changes.kind) parts.push(`agora é ${KIND_WORD[changes.kind] || changes.kind}`);
    if (changes.period && changes.kind === 'diaria') parts.push(`fica ${PERIOD_PHRASE[changes.period]}`);
    else if (changes.period && !changes.kind) parts.push(`agora fica ${PERIOD_PHRASE[changes.period]}`);
    if (changes.owner !== undefined) parts.push(changes.owner ? `foi para a lista de ${changes.owner}` : 'foi para a sua lista');
    return `Corrigi a tarefa ${title}: ${joinWords(parts)}.`;
  },
  deleteTask: ({ title }) => `Apaguei a tarefa ${title}.`,
  updateHabit({ title, changes }) {
    const parts = [];
    if (changes.name) parts.push(`o nome agora é ${changes.name}`);
    if (changes.daysOfWeek) parts.push(`agora ${changes.daysOfWeek.length ? everyDays(changes.daysOfWeek) : 'todo dia'}`);
    if (changes.targetValue !== undefined) parts.push(`a meta agora é ${changes.targetValue}${changes.unit ? ` ${changes.unit}` : ''}`);
    return `Corrigi o hábito ${title}: ${joinWords(parts)}.`;
  },
  archiveHabit: ({ title }) => `Arquivei o hábito ${title}; o histórico fica guardado.`,
  deleteHabit: ({ title, checkins }) => `Apaguei o hábito ${title}${checkins ? ' e as marcações dele' : ''}.`,
  // kind: 'Habit' | 'TaskItem'. Volta sozinho no dia seguinte ao último.
  pauseItem({ title, kind, from, to, today }) {
    const what = kind === 'Habit' ? `o hábito ${title}` : `a tarefa ${title}`;
    const span = from === today ? `até ${dayLabel(to)}` : `de ${dayLabel(from)} a ${dayLabel(to)}`;
    const effect = kind === 'Habit' ? ': não aparece, não avisa e não conta na sequência' : ': não aparece nas listas nem nos avisos';
    const back = kind === 'Habit' ? 'Volta sozinho' : 'Volta sozinha';
    return `Pausei ${what} ${span}${effect}. ${back} em ${shortDate(addDaysToKey(to, 1))}.`;
  },
  // changes: { amount?, description?, date?, category?, payerName? }.
  updateFinanceEntry({ title, changes }) {
    const parts = [];
    if (changes.amount !== undefined) parts.push(`agora é ${money(changes.amount)}`);
    if (changes.description) parts.push(`a descrição agora é ${changes.description}`);
    if (changes.date) parts.push(`a data agora é ${shortDate(changes.date)}`);
    if (changes.category) parts.push(`a categoria agora é ${changes.category}`);
    if (changes.payer !== undefined) parts.push(`pago por ${changes.payer || 'você'}`);
    return `Corrigi o gasto ${title}: ${joinWords(parts)}.`;
  },
  markWatched: ({ title }) => `Marquei ${title} como visto.`,
  updateOdometer: ({ vehicleName, odometer }) => `Atualizei o km de ${vehicleName}: ${km(odometer)}.`,
  registerMaintenance({ title, vehicleName, completedExisting, cost, odometer, odometerRaised }) {
    const details = [odometer !== null && odometer !== undefined ? km(odometer) : null, cost !== null && cost !== undefined ? money(cost) : null].filter(Boolean);
    const extra = details.length ? ` (${details.join(', ')})` : '';
    const head = completedExisting
      ? `Marquei como feita a manutenção ${title} de ${vehicleName}${extra}.`
      : `Anotei a manutenção ${title} de ${vehicleName}${extra}.`;
    return odometerRaised ? `${head} O km de ${vehicleName} foi para ${km(odometer)}.` : head;
  },
  // changed: a lista do que mudou (settingsChange.updateNoticeSettings).
  updateNoticeSettings({ changed }) {
    const parts = changed.map((c) => {
      if (c.what === 'family') return `${c.on ? 'liguei' : 'desliguei'} os avisos de ${FAMILY_WORD[c.family] || c.family}`;
      if (c.what === 'level') return `a quantidade de avisos agora é ${LEVEL_WORD[c.level]}`;
      if (c.what === 'tone') return `os avisos agora falam no tom ${TONE_WORD[c.tone]}`;
      if (c.what === 'quiet') return `${c.on ? 'liguei' : 'desliguei'} o silêncio à noite`;
      if (c.what === 'quietStart') return `o silêncio à noite começa às ${hour(c.time)}`;
      return `o silêncio à noite termina às ${hour(c.time)}`;
    });
    const text = joinWords(parts);
    return `Pronto: ${text}.`;
  },
  updateAppearance({ theme, colorTheme }) {
    const parts = [];
    if (theme) parts.push(theme === 'dark' ? 'tema escuro' : 'tema claro');
    if (colorTheme) parts.push(`cor ${COLOR_WORD[colorTheme] || colorTheme}`);
    return `Mudei a aparência: ${joinWords(parts)}.`;
  },
};

// Apagar com dúvida: pergunta antes (a resposta "sim" apaga).
const ask = {
  deleteTaskConfirm: (title) => `Apago a tarefa ${title}?`,
  deleteHabitConfirm: (title) => `Apago o hábito ${title} e as marcações dele?`,
};

module.exports = { done, ask, km };
