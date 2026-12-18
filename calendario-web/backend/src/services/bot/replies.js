// As frases prontas do robô, num arquivo só. A IA não escreve a resposta: o
// código preenche estas frases com os dados do banco. Datas e horas no
// formato do Brasil ("terça, 22/12, às 9h").
const { dayOfWeekFromKey } = require('../../utils/dayKey');

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function dayLabel(dayKey) {
  return `${WEEKDAYS[dayOfWeekFromKey(dayKey)]}, ${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
}

function timeLabel(time) {
  if (!time) return '';
  const [h, m] = time.split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}

function whenLabel(dayKey, time) {
  return time ? `${dayLabel(dayKey)}, às ${timeLabel(time)}` : dayLabel(dayKey);
}

function joinWords(words) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} e ${words[words.length - 1]}`;
}

function capitalize(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

function lower(text) {
  return text ? text[0].toLowerCase() + text.slice(1) : text;
}

const REPEAT_LABEL = { daily: 'todo dia', monthly: 'todo mês', yearly: 'todo ano' };

const done = {
  createEvent({ title, date, time, recurrence, daysOfWeek, onlyForName, onlyForSelf }) {
    if (onlyForSelf || onlyForName) {
      return `Marquei só para ${onlyForSelf ? 'você' : onlyForName}: ${title}, ${whenLabel(date, time)}.`;
    }
    if (recurrence === 'weekly') {
      const days = (daysOfWeek && daysOfWeek.length ? daysOfWeek : [dayOfWeekFromKey(date)]).map((d) => WEEKDAYS[d]);
      const at = time ? ` às ${timeLabel(time)}` : '';
      const every = days.length === 1 && [0, 6].includes(daysOfWeek?.[0] ?? dayOfWeekFromKey(date)) ? 'todo' : 'toda';
      return `Marquei ${title} ${every} ${joinWords(days)}${at}, a partir de ${dayLabel(date)}.`;
    }
    if (REPEAT_LABEL[recurrence]) {
      return `Marquei ${title} para ${whenLabel(date, time)}, ${REPEAT_LABEL[recurrence]}.`;
    }
    return `Marquei ${title} para ${whenLabel(date, time)}.`;
  },
  createTask({ title, ownerName }) {
    return `Anotei a tarefa ${title} na ${ownerName ? `lista de ${ownerName}` : 'sua lista'}.`;
  },
  completeTask({ title }) {
    return `Marquei como feita: ${title}.`;
  },
  checkinHabit({ name, personName, when, quantity }) {
    const amount = quantity ? ` (+${quantity})` : '';
    return `Marquei o hábito ${name} para ${personName || 'você'} ${when}${amount}.`;
  },
};

const weeklyNote = 'Hábito e tarefa ligados a essa rotina chegam numa próxima versão.';

// A pergunta, escolhida pelo que falta. Sem frase pronta, vale a pergunta que
// a IA escreveu; sem ela, uma confirmação genérica.
function question({ missing = [], draft = {}, aiQuestion = null }) {
  const title = draft && draft.title;
  if (missing.includes('dia')) return title ? `Qual o dia de ${title}?` : 'Qual o dia?';
  if (missing.includes('recurrence')) return `${title || 'O aniversário'} é todo ano?`;
  if (missing.includes('owner')) return `De quem é a tarefa ${title}?`;
  if (aiQuestion) return aiQuestion;
  return title ? `Confirma ${title}?` : 'Pode explicar melhor?';
}

const refusal = {
  notYet: (label) => `Ainda não faço isso por aqui (${label}).`,
  unknown: 'Ainda não sei fazer isso por aqui.',
  habitScreen: (name) => `O hábito ${name} eu ainda não marco por aqui; marque na tela de Hábitos.`,
  alreadyExists: ({ title, date, time }) => `${title} já está marcado para ${whenLabel(date, time)}.`,
  alreadyHandled: 'Isso já está anotado.',
  failed: (label, reason) => `Não deu para ${label}: ${lower(reason)}.`,
};

const pending = {
  cancelled: (title) => `Tudo bem, não anotei ${title || 'nada'}.`,
  needsMore: (q) => `Preciso de mais um detalhe: ${q}`,
  expiredWithGuess: (doneLine) => `Ninguém respondeu, então anotei pelo meu palpite: ${doneLine} Confira.`,
  expiredWithoutGuess: (q) => `Ninguém respondeu a "${q}", então não anotei nada.`,
  replacedWithGuess: (doneLine) => `Sobre a pergunta anterior, anotei pelo meu palpite: ${doneLine} Confira.`,
  replacedWithoutGuess: (q) => `Deixei de lado a pergunta anterior ("${q}").`,
};

function undone(changes) {
  return `Desfeito: ${changes.join('; ')}.`;
}

module.exports = {
  dayLabel,
  timeLabel,
  whenLabel,
  capitalize,
  done,
  weeklyNote,
  question,
  refusal,
  pending,
  undone,
};
