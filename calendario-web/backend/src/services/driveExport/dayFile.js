// O arquivo de um dia de conversa (contexto-no-drive): `conversas/AAAA-MM-DD.md`.
// Cada mensagem do dia de São Paulo, em ordem, com hora, quem mandou, de onde
// (app ou grupo), o texto (áudio entra como a transcrição), a resposta do
// robô, o desfecho e o que foi criado ou mudado. Texto para ler, não cópia do
// banco. Só do espaço pedido; quem escolhe o espaço é a rodada (config.js).
const BotMessage = require('../../models/BotMessage');
const BotAction = require('../../models/BotAction');
const User = require('../../models/User');
const Habit = require('../../models/Habit');
const { addDaysToKey, dayOfWeekFromKey, timeKeyFromDate, zonedDateTime } = require('../../utils/dayKey');

const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

const SOURCES = { app: 'app', whatsapp: 'grupo', system: 'fala do robô' };

const OUTCOMES = {
  processing: 'em andamento',
  done: 'fez',
  asked: 'perguntou',
  refused: 'recusou',
  not_understood: 'não entendeu',
  error: 'erro',
  answered: 'respondeu',
};

// O que cada tipo de ação fez, em palavras.
const KINDS = {
  createEvent: 'criou compromisso',
  updateEvent: 'mudou compromisso',
  deleteEvent: 'apagou compromisso',
  skipEventDate: 'pulou um dia do compromisso',
  createTask: 'criou tarefa',
  completeTask: 'concluiu tarefa',
  checkinHabit: 'marcou hábito',
  createHabit: 'criou hábito',
  createRoutine: 'criou rotina',
  skipRoutineWeek: 'pulou a semana da rotina',
  payVehiclePayment: 'pagou parcela',
  createFinanceEntry: 'lançou gasto',
  createRecurringBill: 'criou conta que se repete',
  payFinanceEntry: 'pagou conta',
  saveWatchlistItem: 'salvou na lista de filmes',
  createEmotionEntry: 'registrou como a pessoa está',
};

// O dia de São Paulo, como intervalo de instantes [início, fim).
function dayRange(dayKey) {
  return { start: zonedDateTime(dayKey, '00:00'), end: zonedDateTime(addDaysToKey(dayKey, 1), '00:00') };
}

function brDate(dayKey) {
  const [y, m, d] = dayKey.split('-');
  return `${d}/${m}/${y}`;
}

// Uma linha só: o Markdown não quebra no meio do texto de alguém.
function oneLine(text) {
  return String(text || '').replace(/\s*\n\s*/g, ' / ').trim();
}

async function itemName(action) {
  const snap = action.after || action.before || {};
  if (action.itemType === 'HabitCheckin' && snap.habit) {
    const habit = await Habit.findById(snap.habit, 'name').lean();
    return habit?.name || '';
  }
  return snap.title || snap.name || snap.description || snap.label || '';
}

async function actionLine(action) {
  const name = await itemName(action);
  const what = KINDS[action.kind] || action.kind;
  return `${what}${name ? ` "${oneLine(name)}"` : ''}${action.undoneAt ? ' (desfeito depois)' : ''}`;
}

async function buildDayMarkdown({ team, dayKey }) {
  const { start, end } = dayRange(dayKey);
  const messages = await BotMessage.find({ team, createdAt: { $gte: start, $lt: end }, deletedInGroupAt: null })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  const users = await User.find({ team }, 'name').lean();
  const nameOf = (id) => users.find((u) => String(u._id) === String(id))?.name || 'Alguém';
  const actions = messages.length
    ? await BotAction.find({ team, message: { $in: messages.map((m) => m._id) } }).sort({ createdAt: 1, _id: 1 }).lean()
    : [];

  const lines = [`# Conversas com o robô — ${brDate(dayKey)} (${WEEKDAYS[dayOfWeekFromKey(dayKey)]})`, ''];
  if (!messages.length) {
    lines.push('Nenhuma mensagem neste dia.', '');
    return lines.join('\n');
  }

  for (const m of messages) {
    const who = m.role === 'bot' ? 'Robô' : nameOf(m.author);
    lines.push(`## ${timeKeyFromDate(m.createdAt)} — ${who} (${SOURCES[m.source] || m.source})`, '');
    const marks = [m.fromAudio ? '(áudio, transcrito)' : '', m.editedAt ? '(editada)' : ''].filter(Boolean).join(' ');
    if (m.role === 'bot') {
      lines.push(`- Robô: ${oneLine(m.text)}`);
    } else {
      lines.push(`- Mensagem${marks ? ` ${marks}` : ''}: ${oneLine(m.text)}`);
      if (m.reply) lines.push(`- Robô: ${oneLine(m.reply)}`);
      if (m.question && m.question !== m.reply) lines.push(`- Robô perguntou: ${oneLine(m.question)}`);
      lines.push(`- Desfecho: ${OUTCOMES[m.outcome] || m.outcome}`);
    }
    const mine = actions.filter((a) => String(a.message) === String(m._id));
    if (mine.length) {
      lines.push('- Itens:');
      for (const a of mine) lines.push(`  - ${await actionLine(a)}`);
    }
    if (m.undoneAt) lines.push('- O que esta mensagem fez foi desfeito depois.');
    lines.push('');
  }
  return lines.join('\n');
}

module.exports = { buildDayMarkdown, dayRange, OUTCOMES, SOURCES };
