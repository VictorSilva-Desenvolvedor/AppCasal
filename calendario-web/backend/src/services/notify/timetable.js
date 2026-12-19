// Grade de horários dos avisos (avisos-essenciais). Valores provisórios,
// guardados num ponto só para `medir-avisos` e `ajustes-de-avisos` mexerem
// depois. Todos em hora de São Paulo ("HH:MM").
const TIMES = {
  morningSummary: '07:00',
  morningSummaryUntil: '11:00',
  countdown: '09:30',
  countdownUntil: '20:00',
  eve: '19:00',
  eveUntil: '21:30',
  streakRisk: '21:00',
  streakRiskUntil: '23:59',
  nightSummary: '21:45',
  nightSummaryUntil: '23:30',
  // catalogo-completo
  billToday: '09:00',
  billLate: '10:00',
  billEve: '18:00',
  billUntil: '21:30',
  weekBills: '09:00',
  monthBills: '09:15',
  monthOpen: '19:00',
  pulse: '13:30',
  maintenance: '09:45',
  goalsAndDebts: '18:00',
  settle: '18:00',
  scoreboard: '12:30',
  preview: '20:30',
  weekly: '19:00',
  coupleWeek: '20:00',
  checkIn: { manha: '08:30', tarde: '13:00', noite: '19:30' },
  toReview: '20:00',
  suggestion: '19:00',
  ratingNudge: '20:00',
  staleTasks: '18:00',
  staleTasksLast: '10:00',
  partial: ['12:00', '17:00'],
  partialExtra: ['10:00', '15:00', '19:00'],
  weekPartial: '12:00',
  milestoneWeekly: '09:00',
  recovery: '08:00',
};

// Janela dos tipos de horário flexível (medir-avisos): quantos minutos o
// motor pode adiantar (`early`) ou atrasar (`late`) o aviso a partir da hora
// da grade. Só estes tipos andam; hora marcada, conta vencendo, pergunta do
// robô e a hora do hábito (B.na-hora) nunca. O silêncio da pessoa também
// limita (o motor nunca põe um aviso dentro dele).
const FLEX_WINDOWS = {
  'H.placar': { early: 60, late: 60 },
  'H.previa': { early: 90, late: 45 },
  'F.sugestao': { early: 120, late: 90 },
  'B.parcial': { early: 60, late: 60 },
  'B.parcial-semana': { early: 60, late: 60 },
  'D.pulso': { early: 90, late: 90 },
  'A.vespera': { early: 120, late: 60 },
  'A.contagem': { early: 60, late: 120 },
  'B.sequencia-em-risco': { early: 120, late: 30 },
};

// Períodos das tarefas diárias. O servidor não tinha essas horas; seguem as
// fronteiras das telas (meio-dia e 18h) e o começo do silêncio (22h).
const PERIODS = {
  manha: { label: 'Manhã', start: '07:00', end: '12:00', opens: '08:00', closes: '11:30' },
  tarde: { label: 'Tarde', start: '12:00', end: '18:00', opens: '13:00', closes: '17:30' },
  noite: { label: 'Noite', start: '18:00', end: '22:00', opens: '18:30', closes: '20:30' },
};
const PERIOD_KEYS = Object.keys(PERIODS);

// Aviso do parceiro: espera para dar tempo de desmarcar um toque errado.
const PARTNER_DELAY_MS = 2 * 60 * 1000;

// "HH:MM" <-> minutos do dia.
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const NOON = 12 * 60;

// Hora dos dois resumos para uma pessoa (ajustes-de-avisos): o da manhã sai na
// mais tarde entre 7h e o fim do silêncio; o fechamento, na mais cedo entre
// 21h45 e 15 minutos antes do silêncio. Só conta o silêncio que acaba de
// manhã ou começa à tarde/noite; silêncio desligado não mexe.
function summaryTimesFor(settings) {
  const out = {
    morning: TIMES.morningSummary,
    morningUntil: TIMES.morningSummaryUntil,
    night: TIMES.nightSummary,
    nightUntil: TIMES.nightSummaryUntil,
  };
  if (settings?.quietEnabled === false) return out;
  const end = toMin(settings?.quietEnd || '04:30');
  const start = toMin(settings?.quietStart || '22:00');
  if (end < NOON && end > toMin(out.morning)) {
    out.morning = toTime(end);
    out.morningUntil = toTime(Math.max(toMin(TIMES.morningSummaryUntil), end + 60));
  }
  if (start >= NOON && start - 15 < toMin(out.night)) {
    out.night = toTime(start - 15);
    out.nightUntil = toTime(start);
  }
  return out;
}

module.exports = { FLEX_WINDOWS, TIMES, PERIODS, PERIOD_KEYS, PARTNER_DELAY_MS, summaryTimesFor };
