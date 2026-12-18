// Hora de costume de um hábito sem horário (avisos-essenciais).
//
// O app olha a hora e o dia em que a pessoa costuma marcar o hábito e avisa
// perto disso. Função pura: recebe as marcações ({ day, createdAt }) de uma
// pessoa num hábito e devolve { time: 'HH:MM' | null, weekdays: [0..6] }.
// Calculada de novo a cada planejamento; não é gravada no hábito.
const { addDaysToKey, dayKeyFromDate, dayOfWeekFromKey, timeKeyFromDate } = require('../../utils/dayKey');

// Valores de partida, num ponto só.
const USUAL = {
  minCheckins: 5,
  windowDays: 30,
  sameWeekdayMin: 3,
  weekdayHabitMin: 2,
  roundMinutes: 5,
};

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

function fromMinutes(total) {
  const t = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function learnUsualSchedule(checkins, dayKey) {
  const from = addDaysToKey(dayKey, -USUAL.windowDays);
  // Só marcações feitas no próprio dia (a de ontem feita hoje não ensina
  // nada), e uma por dia: a primeira (quantidade marca várias vezes).
  const firstByDay = new Map();
  for (const c of checkins) {
    if (c.day < from || c.day >= dayKey) continue;
    const at = new Date(c.createdAt);
    if (dayKeyFromDate(at) !== c.day) continue;
    const prev = firstByDay.get(c.day);
    if (!prev || at < prev) firstByDay.set(c.day, at);
  }
  const marks = [...firstByDay.entries()].map(([day, at]) => ({ dow: dayOfWeekFromKey(day), min: toMinutes(timeKeyFromDate(at)) }));
  if (marks.length < USUAL.minCheckins) return { time: null, weekdays: [] };

  const todayDow = dayOfWeekFromKey(dayKey);
  const sameDow = marks.filter((m) => m.dow === todayDow);
  const base = sameDow.length >= USUAL.sameWeekdayMin ? sameDow : marks;
  const rounded = Math.round(median(base.map((m) => m.min)) / USUAL.roundMinutes) * USUAL.roundMinutes;

  const perDow = new Map();
  marks.forEach((m) => perDow.set(m.dow, (perDow.get(m.dow) || 0) + 1));
  const weekdays = [...perDow.entries()].filter(([, n]) => n >= USUAL.weekdayHabitMin).map(([d]) => d).sort((a, b) => a - b);

  return { time: fromMinutes(rounded), weekdays };
}

module.exports = { USUAL, learnUsualSchedule };
