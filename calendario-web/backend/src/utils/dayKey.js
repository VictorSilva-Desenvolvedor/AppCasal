const TIMEZONE = 'America/Sao_Paulo';

// node-cron's `timezone` option só controla QUANDO o callback dispara, não o
// que `new Date()` retorna dentro dele — por isso resolvemos o dia atual
// explicitamente no fuso do app, em vez de confiar no relógio local do processo.
function todayKeyInTimezone(tz = TIMEZONE) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// Aritmética em Date.UTC (não Date local) — o processo do servidor pode rodar
// em qualquer timezone do SO, então construímos/lemos sempre em UTC pra não
// depender disso; day keys são "datas puras", sem componente de hora.
function addDaysToKey(dayKey, delta) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + delta);
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function dayOfWeekFromKey(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Dom..6=Sáb
}

function weekStartKey(dayKey) {
  return addDaysToKey(dayKey, -dayOfWeekFromKey(dayKey));
}

// Início da semana na SEGUNDA: o ciclo das tarefas semanais e a semana da
// rotina (habito-tarefa). weekStartKey, acima, começa no domingo (hábitos e
// resumo semanal antigos).
function mondayStartKey(dayKey) {
  const dow = dayOfWeekFromKey(dayKey);
  return addDaysToKey(dayKey, dow === 0 ? -6 : 1 - dow);
}

function dayKeyFromDate(date, tz = TIMEZONE) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function daysBetweenKeys(fromKey, toKey) {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const from = Date.UTC(fy, fm - 1, fd);
  const to = Date.UTC(ty, tm - 1, td);
  return Math.round((to - from) / 86400000);
}

// Hora "HH:MM" (24h) de um instante, no fuso do app.
function timeKeyFromDate(date, tz = TIMEZONE) {
  return date.toLocaleTimeString('pt-BR', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

// Hora atual "HH:MM" no fuso do app (o relógio do processo pode estar em
// outro fuso).
function currentTimeInTimezone(tz = TIMEZONE) {
  return timeKeyFromDate(new Date(), tz);
}

// Diferença (ms) entre o relógio de parede do fuso e o horário universal,
// naquele instante. São Paulo dá -3h, mas a conta passa pelo Intl para não
// haver "-03:00" escrito à mão.
function tzOffsetMs(instantMs, tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(new Date(instantMs))
      .map((p) => [p.type, p.value])
  );
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return wall - Math.floor(instantMs / 1000) * 1000;
}

// "Dia + hora de São Paulo" para o instante real: ('2026-12-18', '21:30') ->
// 2026-12-19T00:30Z.
function zonedDateTime(dayKey, timeKey = '00:00', tz = TIMEZONE) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const [hh, mm] = timeKey.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let instant = wall - tzOffsetMs(wall, tz);
  instant = wall - tzOffsetMs(instant, tz);
  return new Date(instant);
}

module.exports = {
  TIMEZONE,
  todayKeyInTimezone,
  addDaysToKey,
  dayOfWeekFromKey,
  weekStartKey,
  mondayStartKey,
  daysBetweenKeys,
  dayKeyFromDate,
  timeKeyFromDate,
  currentTimeInTimezone,
  zonedDateTime,
};
