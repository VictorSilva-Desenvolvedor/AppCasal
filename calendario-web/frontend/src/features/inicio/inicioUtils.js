// Regras puras da tela inicial (faixa "hoje", conversa com o robô, aba "Uso
// da IA" e "de quem é" do compromisso). Junto de services/api.js, é o único
// lugar que conhece o formato de GET /api/today e das rotas /api/bot/*.

const KIND_ORDER = { event: 0, routine: 1, habit: 2, task: 3 };

function idOf(value) {
  if (!value) return null;
  return String(value._id || value.id || value);
}

function eventItem(e, nowTime) {
  return {
    key: `event:${e.id}`,
    kind: 'event',
    id: e.id,
    title: e.title,
    day: e.day,
    time: e.time || '',
    past: Boolean(e.time) && e.time < nowTime,
    done: false,
    doneBy: [],
    markable: false,
  };
}

function habitItem(h, me) {
  const mine = h.people.find((p) => p.userId === me);
  const viewer = mine || h.people[0] || { done: false, value: 0, checkinIds: [] };
  return {
    key: `habit:${h.id}`,
    kind: 'habit',
    id: h.id,
    title: h.name,
    emoji: h.emoji,
    habitType: h.type,
    time: h.reminderTime || '',
    quantity: h.goalType === 'quantitativo',
    value: viewer.value,
    target: h.targetValue,
    unit: h.unit,
    done: Boolean(viewer.done),
    doneBy: h.people.filter((p) => p.done).map((p) => p.userId),
    myCheckinIds: mine ? mine.checkinIds : [],
    mineToMark: Boolean(mine),
    markable: true,
  };
}

function taskItem(t) {
  return {
    key: `task:${t.id}`,
    kind: 'task',
    id: t.id,
    title: t.title,
    taskKind: t.kind,
    period: t.period,
    done: Boolean(t.completed),
    doneBy: t.completed && t.completedBy ? [t.completedBy] : [],
    markable: true,
  };
}

// Rotina (habito-tarefa): uma linha só, no lugar do compromisso, do hábito e
// da tarefa dela. Feita = marcada hoje ou a semana já completa.
function routineItem(r) {
  return {
    key: `routine:${r.id}`,
    kind: 'routine',
    id: r.id,
    title: r.name,
    time: r.time,
    habitId: r.habitId,
    streak: r.streak,
    done: Boolean(r.done),
    doneBy: r.done ? [r.owner] : [],
    checkinId: r.checkinId,
    owner: r.owner,
    markable: true,
  };
}

function habitBelongsToPartner(h, me) {
  return h.type === 'individual' && h.owner !== me;
}

function compareItems(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.kind !== b.kind) return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
  if (a.kind === 'event') return (a.time || '').localeCompare(b.time || '');
  return 0;
}

// A faixa "hoje" de quem está usando: meus itens e os do par, abertos antes
// dos feitos, compromissos por hora (os de dia todo antes). `nowTime`: "HH:MM"
// de São Paulo, para esmaecer o compromisso que já passou. O resumo conta só
// as minhas tarefas e hábitos (compromisso não tem "feito").
export function buildStrip(today, nowTime) {
  const me = today.me;
  const mine = [];
  const partner = [];

  for (const e of today.events) {
    const owner = idOf(e.onlyFor);
    (owner && owner !== me ? partner : mine).push(eventItem(e, nowTime));
  }
  for (const h of today.habits) {
    (habitBelongsToPartner(h, me) ? partner : mine).push(habitItem(h, me));
  }
  for (const t of today.tasks) {
    (idOf(t.belongsTo) === me ? mine : partner).push(taskItem(t));
  }
  for (const r of today.routines || []) {
    (r.owner === me ? mine : partner).push(routineItem(r));
  }

  mine.sort(compareItems);
  partner.sort(compareItems);
  const countable = mine.filter((i) => i.markable);
  return { mine, partner, summary: { done: countable.filter((i) => i.done).length, total: countable.length } };
}

// ---------------------------------------------------------------------------
// "Meu dia" por faixa (22/12/2026). Os cortes são os mesmos dos avisos de
// período (backend services/notify/timetable.js): manhã até 12h, tarde até
// 18h, noite depois. Madrugada conta como manhã (o dia começa nela).

export const DAY_PERIODS = ['manha', 'tarde', 'noite'];
export const DAY_PERIOD_LABELS = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };

// A faixa de uma hora "HH:MM" de São Paulo.
export function periodAt(time) {
  const match = /^(\d{2}):\d{2}/.exec(String(time || ''));
  const hour = match ? Number(match[1]) : 12;
  if (hour < 12) return 'manha';
  if (hour < 18) return 'tarde';
  return 'noite';
}

// A faixa de um item: a da tarefa (manhã/tarde/noite); senão a da hora
// (compromisso, hábito com lembrete, rotina); sem nenhuma, a faixa atual.
function periodOfItem(item, current) {
  if (DAY_PERIODS.includes(item.period)) return item.period;
  if (item.time) return periodAt(item.time);
  return current;
}

// Divide os meus itens do dia (`buildStrip(...).mine`) pela hora `nowTime`:
// - `now`: os da faixa atual (feitos seguem riscados) e, antes deles, os das
//   faixas anteriores ainda não feitos (`carriedFrom`). Compromisso não tem
//   "feito": o que passou fica para trás.
// - `later`: as faixas seguintes, cada uma com os seus itens.
export function dayBands(items, nowTime) {
  const current = periodAt(nowTime);
  const currentIdx = DAY_PERIODS.indexOf(current);
  const carried = [];
  const here = [];
  const later = DAY_PERIODS.slice(currentIdx + 1).map((period) => ({ period, label: DAY_PERIOD_LABELS[period], items: [] }));

  for (const item of items) {
    const period = periodOfItem(item, current);
    const idx = DAY_PERIODS.indexOf(period);
    if (idx === currentIdx) here.push(item);
    else if (idx > currentIdx) later[idx - currentIdx - 1].items.push(item);
    else if (item.markable && !item.done) carried.push({ ...item, carriedFrom: period });
  }

  carried.sort((a, b) => DAY_PERIODS.indexOf(a.carriedFrom) - DAY_PERIODS.indexOf(b.carriedFrom));
  const open = here.filter((i) => !i.done);
  const done = here.filter((i) => i.done);
  return {
    current,
    label: DAY_PERIOD_LABELS[current],
    now: [...carried, ...open, ...done],
    later: later.filter((band) => band.items.length > 0),
  };
}

// "da manhã", "da tarde" (a marca discreta da sobra).
export function carriedLabel(period) {
  return `da ${(DAY_PERIOD_LABELS[period] || '').toLowerCase()}`;
}

// Recorte da conversa no Início: as últimas `count` falas (2) (cada fala do casal
// já traz a resposta do robô). Se uma pergunta do robô segue aberta mais
// atrás, o recorte começa nela, para a pergunta não sumir da tela.
// `hidden` = quantas falas ficaram de fora (vão para "Ver tudo").
export function previewMessages(messages, count = 2) {
  let start = Math.max(0, messages.length - count);
  const openIdx = messages.findIndex((m) => m.question && m.questionOpen);
  if (openIdx !== -1 && openIdx < start) start = openIdx;
  return { shown: messages.slice(start), hidden: start };
}

// O que um toque faz no item da faixa.
export function tapAction(item, me) {
  if (item.kind === 'event') return { type: 'openCalendar', day: item.day, id: item.id };
  if (item.kind === 'task') return { type: 'toggleTask', id: item.id };
  if (item.kind === 'routine') {
    if (item.owner !== me) return { type: 'none' };
    if (item.checkinId) return { type: 'uncheck', checkinId: item.checkinId };
    return { type: 'checkin', habitId: item.habitId };
  }
  if (item.habitType === 'colaborativo') return { type: 'openHabits' };
  if (!item.mineToMark) return { type: 'none' }; // individual do par: o servidor recusa
  if (item.quantity) return { type: 'quantityForm', habitId: item.id };
  if (item.done && item.myCheckinIds.length) return { type: 'uncheck', checkinId: item.myCheckinIds[0] };
  return { type: 'checkin', habitId: item.id };
}

// A conversa do servidor com as falas ainda em envio (ou que falharam) desta
// tela. A fala devolvida pelo servidor substitui a local de mesmo clientId.
export function mergeConversation(serverMessages, localSends) {
  const known = new Set(serverMessages.map((m) => m.clientId).filter(Boolean));
  const pending = localSends
    .filter((l) => !known.has(l.clientId))
    .map((l) => ({
      id: `local:${l.clientId}`,
      clientId: l.clientId,
      role: 'person',
      author: { id: l.authorId },
      text: l.text,
      outcome: 'processing',
      createdAt: l.createdAt,
      actions: [],
      local: true,
      status: l.status,
    }));
  return [...serverMessages, ...pending].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

// A última fala de quem está usando que ainda tem o que desfazer.
export function lastUndoable(messages, me) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (m.role !== 'person' || idOf(m.author) !== me || m.undoneAt || m.local) continue;
    if ((m.actions || []).some((a) => !a.undoneAt)) return m;
  }
  return null;
}

export const POLL_MS = 10000;

// Intervalo até a próxima leitura da conversa: parada com a tela escondida,
// imediata ao voltar para o app, 10 s no resto.
export function pollDelay({ visible, cameBack = false }) {
  if (!visible) return null;
  return cameBack ? 0 : POLL_MS;
}

// A marca ao lado da fala: X de "não entendi" (sem ação), X de erro (com
// "tentar de novo") e "tentar de novo" de falha de rede antes do servidor.
export function messageMark(message) {
  if (message.local) return message.status === 'failed' ? 'retry' : 'none';
  if (message.role !== 'person') return 'none';
  if (message.outcome === 'not_understood') return 'x';
  if (message.outcome === 'error') return 'x-retry';
  return 'none';
}

// "Desfazer" só na fala de quem mandou, com ação ainda aberta. Consulta
// respondida (consultas-do-robo) não muda nada, então nunca tem.
export function canUndoMessage(message, me) {
  const open = (message.actions || []).filter((a) => !a.undoneAt);
  return message.role === 'person' && message.author?.id === me && open.length > 0 && !message.undoneAt;
}

// O robô mudou a aparência (acoes-completas: "modo escuro", "cor verde"): a
// tela relê as configurações para aplicar na hora.
export function changesAppearance(actions) {
  return (actions || []).some((a) => a.kind === 'updateAppearance');
}

// O rótulo de onde veio a fala (robo-no-grupo): "do grupo", "de áudio",
// "editada", "apagada no grupo". Fala do app: vazio.
export function sourceLabel(message) {
  if (!message || message.role !== 'person' || message.source !== 'whatsapp') return '';
  const parts = [message.deletedInGroupAt ? 'apagada no grupo' : 'do grupo'];
  if (message.fromAudio) parts.push('de áudio');
  if (message.editedAt) parts.push('editada');
  return parts.join(' · ');
}

function brl(value) {
  const rounded = Math.round(value * 100) / 100;
  return `R$ ${rounded.toFixed(2).replace('.', ',')}`;
}

// Os números da aba "Uso da IA" a partir de GET /api/bot/usage. O valor em
// reais é estimativa (tabela de preços do servidor).
export function usageSummary(usage, todayKey) {
  const rate = usage.usdToBrl || 0;
  const days = [...(usage.days || [])].sort((a, b) => b.day.localeCompare(a.day));
  const todayRow = days.find((d) => d.day === todayKey);
  const monthCalls = days.reduce((acc, d) => acc + d.calls, 0);
  const monthUsd = days.reduce((acc, d) => acc + d.costUsd, 0);
  return {
    empty: days.length === 0,
    today: {
      calls: todayRow ? todayRow.calls : 0,
      // Das chamadas, quantas foram da IA dos avisos (texto-por-ia).
      notifyCalls: todayRow ? todayRow.notifyCalls || 0 : 0,
      // E quantas foram transcrições de áudio do grupo (robo-no-grupo).
      audioCalls: todayRow ? todayRow.audioCalls || 0 : 0,
      brl: brl(todayRow ? todayRow.costUsd * rate : 0),
    },
    month: { calls: monthCalls, brl: brl(monthUsd * rate) },
    days: days.map((d) => ({ day: d.day, calls: d.calls, failures: d.failures || 0, brl: brl(d.costUsd * rate) })),
  };
}

// "De quem é" o compromisso: dos dois (padrão), só meu ou só do par.
export function onlyForFromChoice(choice, me, partner) {
  if (choice === 'me') return me;
  if (choice === 'partner' && partner) return partner;
  return '';
}

export function choiceFromOnlyFor(onlyFor, me) {
  const id = idOf(onlyFor);
  if (!id) return 'both';
  return id === me ? 'me' : 'partner';
}

// ---------------------------------------------------------------------------
// O robô na conversa (Missão 12b): o nome da situação; a expressão e o
// movimento de cada uma ficam em components/sapo/sapoDesenho.js.

const READING_MS = 1500;
const EVENT_ANIMATION = {
  done: 'feito',
  answered: 'feito',
  not_understood: 'nao-entendi',
  error: 'erro',
  undone: 'desfez',
  asked: 'perguntando',
};

// Qual animação tocar agora: enviando (lendo, depois pensando); o desfecho
// que acabou de chegar (toca uma vez e volta); pergunta em aberto; parado.
export function robotAnimation({ sendingSince = null, now = Date.now(), event = null, openQuestion = false }) {
  if (sendingSince !== null) return now - sendingSince < READING_MS ? 'lendo' : 'pensando';
  if (event) return EVENT_ANIMATION[event] || 'parado';
  return openQuestion ? 'perguntando' : 'parado';
}

const ROBOT_LABELS = {
  parado: 'Robô',
  lendo: 'Robô lendo',
  pensando: 'Robô pensando',
  feito: 'Robô fez',
  perguntando: 'Robô esperando resposta',
  'nao-entendi': 'Robô não entendeu',
  erro: 'Robô com erro',
  desfez: 'Robô desfez',
};

export function robotLabel(name) {
  return ROBOT_LABELS[name] || 'Robô';
}

// ---------------------------------------------------------------------------
// Lista "confira" (Missão 16).

const REVIEW_KIND = {
  createEvent: 'Compromisso',
  createTask: 'Tarefa',
  completeTask: 'Tarefa feita',
  checkinHabit: 'Hábito marcado',
};

export function reviewRows(review) {
  return (review?.items || []).map((item) => {
    const kind = REVIEW_KIND[item.kind] || 'Item';
    return {
      id: item.id,
      label: item.title ? `${kind}: ${item.title}` : kind,
      messageId: item.messageId || null,
      canUndo: Boolean(item.messageId),
    };
  });
}

// Saudação do topo da tela inicial (redesenho Lagoa), pela hora "HH:MM" de
// São Paulo: de madrugada ainda é "Boa noite".
export function greeting(nowTime) {
  const match = /^(\d{2}):\d{2}/.exec(String(nowTime || ''));
  if (!match) return 'Olá!';
  const hour = Number(match[1]);
  if (hour >= 5 && hour < 12) return 'Bom dia!';
  if (hour >= 12 && hour < 18) return 'Boa tarde!';
  return 'Boa noite!';
}
