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

module.exports = { TIMES, PERIODS, PERIOD_KEYS, PARTNER_DELAY_MS };
