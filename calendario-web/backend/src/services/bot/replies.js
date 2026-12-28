// As frases prontas do robô, num arquivo só. A IA não escreve a resposta: o
// código preenche estas frases com os dados do banco. Datas e horas no
// formato do Brasil ("terça, 22/12, às 9h").
const { dayOfWeekFromKey, addDaysToKey } = require('../../utils/dayKey');
const { EMOTION_LABELS, emotionLabelFor } = require('../../constants/emotions');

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

// "a, b ou c"; `sep` troca a vírgula quando os itens já têm vírgula.
function orWords(words, sep = ', ') {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(sep)} ou ${words[words.length - 1]}`;
}

function capitalize(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

function lower(text) {
  return text ? text[0].toLowerCase() + text.slice(1) : text;
}

const REPEAT_LABEL = { daily: 'todo dia', monthly: 'todo mês', yearly: 'todo ano' };

// "R$ 54,90".
function money(value) {
  const [int, cents] = Number(value).toFixed(2).split('.');
  return `R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`;
}

// "18/12/2026".
function fullDate(dayKey) {
  return `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}/${dayKey.slice(0, 4)}`;
}

function shortDate(dayKey) {
  return `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;
}

const MEDIA_LIST = { filme: 'filme', serie: 'série', jogo: 'jogo' };

// "toda quarta", "todo sábado", "toda segunda, quarta e sexta" (semana a
// partir da segunda).
function everyDays(daysOfWeek) {
  const order = [1, 2, 3, 4, 5, 6, 0].filter((d) => daysOfWeek.includes(d));
  const every = order.length === 1 && [0, 6].includes(order[0]) ? 'todo' : 'toda';
  return `${every} ${joinWords(order.map((d) => WEEKDAYS[d]))}`;
}

const PERIOD_WORDS = { madrugada: 'madrugada', manha: 'manhã', tarde: 'tarde', noite: 'noite' };
const PERIOD_ARTICLE = { madrugada: 'na', manha: 'na', tarde: 'à', noite: 'à' };

// "😴 Cansado" (a emoção pelo rótulo das telas); "😴 Cansada" para quem fala no feminino.
function emotionLabel(emotion, feminine = false) {
  const found = EMOTION_LABELS[emotion];
  return found ? `${found.emoji} ${emotionLabelFor(emotion, feminine)}`.trim() : emotion;
}

// "nesta manhã", "ontem à noite", "em 15/12, na madrugada".
function emotionWhen({ day, period, today }) {
  const word = PERIOD_WORDS[period] || period;
  if (day === today) return `nesta ${word}`;
  const at = `${PERIOD_ARTICLE[period] || 'na'} ${word}`;
  if (day === addDaysToKey(today, -1)) return `ontem ${at}`;
  return `em ${shortDate(day)}, ${at}`;
}

const done = {
  createEmotionEntry({ emotion, day, period, today, feminine = false }) {
    return `Anotei como você está ${emotionWhen({ day, period, today })}: ${emotionLabel(emotion, feminine)}.`;
  },
  // Rotina conectada (habito-tarefa).
  createRoutine({ title, daysOfWeek, time, ownerName, both }) {
    const whose = both ? ' para cada um de vocês' : ownerName ? ` de ${ownerName}` : '';
    return `Criei a rotina ${title}${whose}: ${everyDays(daysOfWeek)} às ${timeLabel(time)}, com compromisso, hábito e tarefa ligados.`;
  },
  createHabit({ title, daysOfWeek, both, ownerName }) {
    const whose = both ? ' para vocês dois' : ownerName ? ` de ${ownerName}` : '';
    return `Criei o hábito ${title}${whose}: ${daysOfWeek && daysOfWeek.length ? everyDays(daysOfWeek) : 'todo dia'}.`;
  },
  skipRoutineWeek: ({ title, week }) => `Pulei a semana de ${week} de ${title}: ela não conta nem quebra a sequência.`,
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
  // Lista de tarefas por período: a que já existia só mudou de período.
  taskMoved({ title, period }) {
    return period === 'dia-todo' ? `Passei ${title} para o dia todo.` : `Passei ${title} para a ${PERIOD_WORDS[period] || period}.`;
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
  // finance: 'marcou' (a despesa que já existia), 'lancou' (gasto novo) ou
  // 'fechado' (mês fechado: o Financeiro não mudou).
  payVehiclePayment({ label, vehicleName, dueDate, amount, finance, financeName }) {
    const base = `Marquei como paga a parcela ${label} de ${vehicleName} (${money(amount)}, vencimento ${shortDate(dueDate)}).`;
    if (finance === 'marcou') return `${base} No Financeiro, marquei como paga a despesa ${financeName}.`;
    if (finance === 'lancou') return `${base} No Financeiro, lancei o gasto.`;
    if (finance === 'fechado') return `${base} O mês está fechado no Financeiro, então lá não mudou nada.`;
    return base;
  },
  createFinanceEntry({ description, amount, date, today, payerName, income = false }) {
    const when = date === today ? 'hoje' : `em ${shortDate(date)}`;
    if (income) {
      const state = date > today ? 'a receber' : 'recebido';
      return `Anotei o ganho ${description}: ${money(amount)}, ${when}, ${state} por ${payerName || 'você'}.`;
    }
    return `Anotei o gasto ${description}: ${money(amount)}, ${when}, pago por ${payerName || 'você'}.`;
  },
  saveWatchlistItem({ title, mediaType }) {
    return `Anotei ${title} na lista para ver (${MEDIA_LIST[mediaType] || 'filme'}).`;
  },
  updateEvent({ title, date, time, recurring, weekdayChanged, ownerLine }) {
    const who = ownerLine ? ` ${ownerLine}` : '';
    if (recurring) {
      const dow = dayOfWeekFromKey(date);
      const day = weekdayChanged ? `${[0, 6].includes(dow) ? 'todo' : 'toda'} ${WEEKDAYS[dow]} ` : '';
      const hour = time ? `às ${timeLabel(time)}` : 'o dia todo';
      return `Mudei ${title} em todas as vezes, inclusive as que já passaram: agora ${day}${hour}.${who}`;
    }
    return `Mudei ${title} para ${whenLabel(date, time)}.${who}`;
  },
  deleteEvent({ title, date, time, series }) {
    if (series) return `Apaguei ${title}, todas as vezes.`;
    return `Apaguei ${title} de ${whenLabel(date, time)}.`;
  },
  skipEventDate({ title, day }) {
    return `Tirei só ${title} de ${dayLabel(day)}; as outras vezes continuam.`;
  },
  createRecurringBill({ description, amount, months, firstDay, lastDay }) {
    const span = months === 1 ? `1 mês, em ${fullDate(firstDay)}` : `${months} meses, de ${fullDate(firstDay)} a ${fullDate(lastDay)}`;
    return `Criei a conta ${description}: ${money(amount)} por mês, ${span}.`;
  },
  payFinanceEntry({ description, date, amount }) {
    return `Marquei como paga: ${description} de ${shortDate(date)} (${money(amount)}).`;
  },
  ...require('./repliesCompletas').done,
};

// Perguntas com texto próprio das ações da Entrega 2.
const ask = {
  deleteConfirm: ({ title, date, time }) => `Apago ${title} de ${whenLabel(date, time)}?`,
  deleteScope: ({ title, day }) => `${title} se repete. Apago só a próxima (${dayLabel(day)}) ou todas?`,
  which: ({ title, options }) => `Qual ${title}: ${orWords(options.map((o) => whenLabel(o.day, o.time)), '; ')}?`,
  whichVehicle: (names) => `De qual veículo é a parcela: ${orWords(names)}?`,
  routineTime: (title) => `A que horas é ${title}?`,
  ...require('./repliesCompletas').ask,
};

// A pergunta, escolhida pelo que falta. Sem frase pronta, vale a pergunta que
// a IA escreveu; sem ela, uma confirmação genérica.
function question({ missing = [], draft = {}, aiQuestion = null }) {
  const title = draft && draft.title;
  if (missing.includes('dia')) return title ? `Qual o dia de ${title}?` : 'Qual o dia?';
  if (missing.includes('recurrence')) return `${title || 'O aniversário'} é todo ano?`;
  if (missing.includes('owner')) {
    return draft && draft.type === 'createRoutine' ? `De quem é a rotina ${title}?` : `De quem é a tarefa ${title}?`;
  }
  if (draft && draft.type === 'createEmotionEntry' && draft.emotion) {
    return `Anoto que você está assim: ${emotionLabel(draft.emotion)}?`;
  }
  if (aiQuestion) return aiQuestion;
  return title ? `Confirma ${title}?` : 'Pode explicar melhor?';
}

const refusal = {
  notYet: (label) => `Ainda não faço isso por aqui (${label}).`,
  unknown: 'Ainda não sei fazer isso por aqui.',
  taskAlreadyThere: (title) => `${title} já está na lista, do mesmo jeito.`,
  taskUnchanged: (title) => `${title} já estava assim.`,
  habitScreen: (name) => `O hábito ${name} eu ainda não marco por aqui; marque na tela de Hábitos.`,
  alreadyExists: ({ title, date, time }) => `${title} já está marcado para ${whenLabel(date, time)}.`,
  alreadyHandled: 'Isso já está anotado.',
  failed: (label, reason) => `Não deu para ${label}: ${lower(reason)}.`,
  noPendingPayment: (vehicleName) => `Não achei parcela pendente${vehicleName ? ` de ${vehicleName}` : ''}.`,
  noOpenBill: (description) => `A conta ${description} não tem nenhum mês em aberto.`,
  alreadyInList: (title) => `${title} já está na lista.`,
  recurringDay: (title) =>
    `${title} se repete; por aqui eu só mudo a hora de todas as vezes. Para mudar o dia, use o Calendário.`,
  nothingToChange: (title) => `Não vi o que mudar em ${title}.`,
  emotionOnlySelf: (name) => `Como ${name} está, só ${name} anota; o registro de emoção é de cada um.`,
};

const pending = {
  cancelled: (title) => `Tudo bem, não anotei ${title || 'nada'}.`,
  needsMore: (q) => `Preciso de mais um detalhe: ${q}`,
  expiredWithGuess: (doneLine) => `Ninguém respondeu, então anotei pelo meu palpite: ${doneLine} Confira.`,
  expiredWithoutGuess: (q) => `Ninguém respondeu a "${q}", então não anotei nada.`,
  replacedWithGuess: (doneLine) => `Sobre a pergunta anterior, anotei pelo meu palpite: ${doneLine} Confira.`,
  replacedWithoutGuess: (q) => `Deixei de lado a pergunta anterior ("${q}").`,
};

// A frase de ajuda do "não entendi" no app (consultas-do-robo): o que o robô
// anota e o que ele consulta (`subjects`: os rótulos dos assuntos prontos).
function help(subjects = []) {
  const notes =
    'Por aqui eu anoto compromissos, tarefas, hábitos, gastos, contas, filmes e como você está. Também corrijo, apago e pauso tarefas e hábitos, corrijo gastos, marco filme visto, anoto km e manutenção do veículo e mudo seus avisos e a aparência do app.';
  if (!subjects.length) return `${notes} Em breve, respondo perguntas como 'o que tem amanhã?'.`;
  return `${notes} E respondo perguntas sobre ${joinWords(subjects)}, como 'o que tem amanhã?'.`;
}

const SHORT_WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// "seg 21/12".
function shortDay(dayKey) {
  return `${SHORT_WEEKDAYS[dayOfWeekFromKey(dayKey)]} ${shortDate(dayKey)}`;
}

// Máximo de linhas de uma resposta; o resto vira "e mais N".
const MAX_ANSWER_LINES = 8;

function listLines(lines, where) {
  const shown = lines.slice(0, MAX_ANSWER_LINES).map((l) => `- ${l}`);
  if (lines.length > MAX_ANSWER_LINES) shown.push(`e mais ${lines.length - MAX_ANSWER_LINES} (veja ${where})`);
  return shown.join('\n');
}

// O nome do período: "Esta semana (seg 21/12 a dom 27/12)".
function periodTitle({ range, from, to }) {
  const span = `(${shortDay(from)} a ${shortDay(to)})`;
  switch (range) {
    case 'today':
      return `Hoje (${shortDay(from)})`;
    case 'tomorrow':
      return `Amanhã (${shortDay(from)})`;
    case 'day':
      return capitalize(dayLabel(from));
    case 'this_week':
      return `Esta semana ${span}`;
    case 'next_week':
      return `Semana que vem ${span}`;
    case 'this_month':
      return `Até o fim do mês ${span}`;
    case 'next_month':
      return `Mês que vem ${span}`;
    default:
      return `Nos próximos dias ${span}`;
  }
}

// O período no meio da frase: "Nada marcado esta semana (…)".
function periodInline({ range, from, to }) {
  const title = periodTitle({ range, from, to });
  if (range === 'day') return `para ${lower(title)}`;
  if (range === 'next_week') return `na ${lower(title)}`;
  if (range === 'next_month') return `no ${lower(title)}`;
  return lower(title);
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const WATCH_LABEL = { filme: 'Filmes', serie: 'Séries', jogo: 'Jogos' };

const TASK_KIND_NOTE = { diaria: 'hoje', semanal: 'esta semana', mensal: 'este mês' };

// As respostas das consultas, uma por assunto. A lista vazia também responde.
const answer = {
  events({ items, range, from, to }) {
    const title = periodTitle({ range, from, to });
    if (!items.length) return `Nada marcado ${periodInline({ range, from, to })}.`;
    const oneDay = from === to;
    const lines = items.map((i) => {
      const at = i.time ? `às ${timeLabel(i.time)}` : 'o dia todo';
      return oneDay ? `${i.title}, ${at}` : `${i.title}, ${shortDay(i.day)}${i.time ? `, ${at}` : ''}`;
    });
    return `${title}:\n${listLines(lines, 'no Calendário')}`;
  },
  tasks({ items, ownerName, blocked }) {
    if (blocked) return `As tarefas de ${ownerName || 'outra pessoa'} eu mostro só no app.`;
    const list = ownerName ? `na lista de ${ownerName}` : 'na sua lista';
    if (!items.length) return `Nenhuma tarefa aberta ${list}.`;
    const lines = items.map((t) => (TASK_KIND_NOTE[t.kind] ? `${t.title} (${TASK_KIND_NOTE[t.kind]})` : t.title));
    return `Tarefas abertas ${list}:\n${listLines(lines, 'em Tarefas')}`;
  },
  bills({ items, to }) {
    const until = `até ${shortDay(to)}`;
    if (!items.length) return `Nenhuma conta ou parcela a pagar ${until}.`;
    const lines = items.map((b) =>
      b.late ? `${b.title}, venceu ${shortDay(b.day)} (atrasada): ${money(b.amount)}` : `${b.title}, vence ${shortDay(b.day)}: ${money(b.amount)}`
    );
    return `Contas e parcelas a pagar ${until}:\n${listLines(lines, 'no Financeiro')}`;
  },
  // Finanças do mês (28/12/2026): ganhos, gastos, saldo, maiores categorias e
  // os lançamentos em lista.
  spending({ month, year, paid, total, income = 0, categories, items = [], personName = null, today = null }) {
    const when = `${MONTHS[month - 1]} de ${year}`;
    const whose = personName ? ` de ${personName}` : '';
    if (!items.length) return `Nada lançado${whose} em ${when}.`;
    const lines = [
      `Finanças${whose} em ${when}:`,
      `- Ganhos: ${money(income)}`,
      `- Gastos: ${money(total)} (${money(paid)} pagos)`,
      `- Saldo: ${income - total < 0 ? '-' : ''}${money(Math.abs(income - total))}`,
    ];
    if (categories.length) lines.push('', 'Maiores gastos por categoria:', ...categories.map((c) => `- ${c.name}: ${money(c.total)}`));
    const entries = items.map((e) => {
      // Ganho: o app não marca recebido; o que tem data adiante fica "a receber".
      const kind = e.income ? (today && e.day > today ? 'ganho a receber' : 'ganho') : e.paid ? 'pago' : 'a pagar';
      return `${shortDay(e.day)} ${e.title}: ${money(e.amount)} (${kind})`;
    });
    lines.push('', 'Lançamentos:', listLines(entries, 'no Financeiro'));
    return lines.join('\n');
  },
  habits({ items, day, today, personName }) {
    const when = day === today ? 'hoje' : `em ${shortDay(day)}`;
    const whose = personName ? ` de ${personName}` : '';
    if (!items.length) return `Nenhum hábito${whose} para ${when}.`;
    const done = items.filter((h) => h.done).length;
    const lines = items.map((h) => {
      const streak = h.streak ? ` (sequência de ${h.streak})` : '';
      return `${h.name}: ${h.done ? 'feito' : 'falta'}${streak}`;
    });
    return `Hábitos${whose} ${when}: ${done} de ${items.length} feitos.\n${listLines(lines, 'em Hábitos')}`;
  },
  watchlist({ groups, total }) {
    if (!total) return 'A lista para ver está vazia.';
    const lines = groups.map((g) => {
      const shown = g.titles.slice(0, MAX_ANSWER_LINES);
      const more = g.titles.length > shown.length ? ` e mais ${g.titles.length - shown.length}` : '';
      return `${WATCH_LABEL[g.type]}: ${shown.join(', ')}${more}`;
    });
    return `Falta ver ${total === 1 ? '1 item' : `${total} itens`}:\n${lines.map((l) => `- ${l}`).join('\n')}`;
  },
  other: (subjects) => `Isso eu ainda não consulto. Consulto ${joinWords(subjects)}.`,
};

const REQUEST_START = /^(quais?|quanto|quantos|quantas|o que|oque|que dia|quando|onde|tem|ainda tem|falta|faltam|me (diz|fala|mostra)|mostra|lista|consegue|pode|da pra|voce (sabe|pode|consegue))\b/;

// Mensagem que parece pedido ou pergunta: tem "?" ou começa como pergunta.
// Conversa solta ("kkk", "te amo") fica de fora.
function looksLikeRequest(text) {
  const raw = String(text || '');
  if (raw.includes('?')) return true;
  const t = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return REQUEST_START.test(t);
}

function undone(changes) {
  return `Desfeito: ${changes.join('; ')}.`;
}

// Frases do robô autônomo (robo-autonomo).
const agent = {
  // Palpite do plano B: gravado com "confira" e com Desfazer.
  guessed: 'Fiz pelo meu palpite e marquei para conferir; se não for isso, toque em Desfazer.',
  guessedGroup: 'Fiz pelo meu palpite; se não for isso, responda "desfaz".',
  // O robô desfez uma mensagem para corrigir.
  undid: (changes) => `Desfiz: ${changes.length ? changes.join('; ') : 'nada mudou'}.`,
  undoRefused: (reason) => `Não deu para desfazer: ${lower(reason || 'já tinha sido desfeito')}.`,
  // A resposta da IA trouxe número que não saiu dos dados.
  unverified: 'Não consegui conferir esses números agora. Dá uma olhada direto no app.',
  // A IA consultou até o limite e não chegou a uma resposta.
  gaveUp: 'Procurei, mas não consegui chegar a uma resposta. Pode me dizer de outro jeito?',
};

module.exports = {
  money,
  fullDate,
  ask,
  dayLabel,
  timeLabel,
  whenLabel,
  capitalize,
  done,
  everyDays,
  question,
  refusal,
  pending,
  undone,
  agent,
  help,
  looksLikeRequest,
  answer,
  shortDay,
  periodTitle,
  periodInline,
  MAX_ANSWER_LINES,
};
