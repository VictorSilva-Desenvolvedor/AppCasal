// Relógio do servidor: os despertadores que rodam sozinhos (sequências de
// hábito, virada das tarefas, a fila de avisos e as perguntas vencidas do robô).
//
// Só liga quando CLOCK_ENABLED=true. Desligado por padrão para que um
// computador de desenvolvimento, cujo .env aponta para o banco de produção,
// não mande avisos de verdade em dobro com a VPS.

const TIMEZONE = 'America/Sao_Paulo';

function isClockEnabled(env = process.env) {
  return env.CLOCK_ENABLED === 'true';
}

// O planejamento do dia: antes, garante o mês do Financeiro de cada casal (as
// despesas fixas só nascem assim, e os avisos de conta leem delas).
async function planTheDay() {
  const queue = require('./notify/queue');
  const { ensureMonthsForAllTeams } = require('./notify/sources/bills');
  await ensureMonthsForAllTeams();
  return queue.planDayForAll();
}

// A virada do dia (sequências, placar e tarefas) e a fila de avisos: a rodada a cada
// minuto e o planejamento do dia logo depois da virada das tarefas. Os
// lembretes antigos (compromisso às 8h e hábito por minuto) saíram: agora são
// tipos da fila (avisos-essenciais).
function defaultJobs() {
  const queue = require('./notify/queue');
  const { evaluateHabitStreaks } = require('./habitStreakService');
  const { resetTaskItems } = require('./taskItemResetService');
  return [
    { name: 'sequencias-de-habito', cron: '5 0 * * *', run: evaluateHabitStreaks },
    { name: 'virada-das-tarefas', cron: '5 0 * * *', run: resetTaskItems },
    { name: 'fila-de-avisos', cron: '* * * * *', run: () => queue.runTick() },
    { name: 'planejar-o-dia', cron: '10 0 * * *', run: planTheDay },
    // O planejador do dia (catalogo-completo): a conta das 6h45, com piso e
    // teto, e a recontagem ao meio-dia e às 17h.
    { name: 'contar-o-dia', cron: '45 6 * * *', run: () => require('./notify/planner').balanceDayForAll() },
    { name: 'recontar-o-dia', cron: '0 12,17 * * *', run: () => require('./notify/planner').balanceDayForAll() },
    // Domingo, 19h: o resumo inteiro da semana na conversa, junto do aviso.
    { name: 'resumo-da-semana', cron: '0 19 * * 0', run: () => require('./notify/sources/weekly').postWeeklyForAllTeams({ dayKey: require('../utils/dayKey').todayKeyInTimezone() }) },
    // Perguntas do robô vencidas: grava o palpite com "confira" (cerebro-do-robo).
    // Não chama a IA.
    { name: 'perguntas-vencidas', cron: '* * * * *', run: () => require('./bot/pending').sweepExpiredPending() },
    // Medição dos avisos (medir-avisos): o resumo de ontem por pessoa, tipo e
    // hora, e a limpeza dos avisos com mais de 90 dias.
    { name: 'resumo-dos-avisos', cron: '30 3 * * *', run: () => require('./notify/dailyStats').nightly() },
    // O motor dos avisos: a passada do dia antes do planejamento (00h10), e a
    // fala da semana contando o que mudou, de manhã (no máximo uma por semana).
    { name: 'ajustar-avisos', cron: '0 0 * * *', run: () => require('./notify/tuning').runPass() },
    { name: 'contar-ajustes', cron: '0 10 * * *', run: () => require('./notify/tuning').announceChanges() },
    // A segunda linha dos avisos escrita pela IA (texto-por-ia): o lote do dia
    // às 6h30, antes do resumo das 7h, e o lote pequeno a cada 30 minutos (só
    // chama a IA quando algum aviso das próximas 3 horas ficou sem linha
    // válida). Os lotes rodam um de cada vez e fora da rodada do minuto.
    { name: 'texto-dos-avisos', cron: '30 6 * * *', run: () => require('./notify/text/batch').writeForAll({ kind: 'morning' }) },
    // O Google Agenda (agenda-google): confere o que mudou e envia um lote.
    // Sem as variáveis do Google, não faz nada.
    { name: 'agenda-google', cron: '* * * * *', run: () => require('./google/sync').runRound() },
    // O sinal do WhatsApp do robô (whatsapp-na-vps): estado, "sem sinal",
    // reinício dosado e avisos de queda. Sem as variáveis, não faz nada.
    { name: 'sinal-do-whatsapp', cron: '* * * * *', run: () => require('./whatsapp/health').runSignalCheck() },
    // As mensagens automáticas ao grupo (resumo-no-grupo): resumo da manhã,
    // enquetes de tarefas, cobrança das 18h e resumo da semana. Só sai com o
    // resumo ligado no cartão do WhatsApp; sem as variáveis, não faz nada.
    { name: 'resumo-no-grupo', cron: '* * * * *', run: () => require('./whatsapp/groupPosts/round').runRound() },
    // As conversas do robô e o contexto do casal no Drive do dono
    // (contexto-no-drive): a cada 10 minutos, só quando há mensagem nova; o
    // contexto.md de novo depois da virada das tarefas. Sem DRIVE_EXPORT_ENABLED
    // e as chaves do Google, não faz nada.
    { name: 'drive-conversas', cron: '*/10 * * * *', run: () => require('./driveExport/round').runRound() },
    { name: 'drive-contexto', cron: '30 0 * * *', run: () => require('./driveExport/round').writeContext() },
    { name: 'refazer-textos', cron: '*/30 7-21 * * *', run: () => require('./notify/text/batch').writeForAll({ kind: 'refresh' }) },
  ];
}

// schedule: (expressão, função, opções) => tarefa com .stop(); por padrão o
// node-cron. Passado de fora nos testes.
function createClock({ jobs = defaultJobs(), schedule, logger = console, now = () => new Date() } = {}) {
  const scheduleFn = schedule || require('node-cron').schedule;
  const tasks = [];
  const running = new Map(); // nome -> promessa da rodada em andamento
  const lastRuns = {}; // nome -> { at, ok, error? }
  let started = false;
  let stopping = false;

  // Uma rodada: se a anterior do mesmo despertador ainda não terminou, esta
  // é pulada; erro é registrado e não derruba nada.
  async function tick(job) {
    if (stopping) return 'parado';
    if (running.has(job.name)) {
      logger.warn(`[relógio] ${job.name}: rodada anterior ainda em andamento, esta foi pulada`);
      return 'pulada';
    }
    const promise = (async () => {
      try {
        await job.run();
        lastRuns[job.name] = { at: now().toISOString(), ok: true };
      } catch (err) {
        lastRuns[job.name] = { at: now().toISOString(), ok: false, error: err.message };
        logger.error(`[relógio] ${job.name} falhou:`, err.message);
      }
    })();
    running.set(job.name, promise);
    try {
      await promise;
    } finally {
      running.delete(job.name);
    }
    return 'rodou';
  }

  function start() {
    if (started) return;
    started = true;
    stopping = false;
    for (const job of jobs) {
      tasks.push(scheduleFn(job.cron, () => tick(job), { timezone: TIMEZONE }));
    }
  }

  // Para de armar rodadas e espera as que estão em andamento terminarem.
  async function stop() {
    stopping = true;
    tasks.splice(0).forEach((task) => task.stop());
    started = false;
    await Promise.all([...running.values()]);
  }

  function status() {
    const times = Object.values(lastRuns).map((r) => r.at).sort();
    return {
      enabled: started,
      lastRunAt: times.length ? times[times.length - 1] : null,
      jobs: { ...lastRuns },
    };
  }

  return { start, stop, status, tick, jobs };
}

// Ao ligar: refaz o que pode ter sido perdido com o servidor desligado. As
// duas primeiras guardam o último dia tratado e o planejamento usa chave
// única, então repetir não muda nada. Por fim, uma rodada da fila: o que
// venceu com o servidor fora e ainda vale sai agora.
async function recoverMissedWork({ logger = console } = {}) {
  const { resetTaskItems } = require('./taskItemResetService');
  const { evaluateHabitStreaks } = require('./habitStreakService');
  const queue = require('./notify/queue');
  const steps = [
    ['virada das tarefas', resetTaskItems],
    ['sequências de hábito', evaluateHabitStreaks],
    ['planejamento do dia', planTheDay],
    ['conta do dia', countTheDayIfLate],
    ['rodada da fila', () => queue.runTick()],
    ['textos dos avisos', () => {
      writeTextsIfLate();
    }],
  ];
  for (const [label, run] of steps) {
    try {
      await run();
    } catch (err) {
      logger.error(`Falha ao recuperar ${label} no boot:`, err.message);
    }
  }
}

// Subiu depois das 6h45: a conta do dia ainda não rodou (ou rodou antes da
// queda). Rodar de novo não duplica: as chaves são únicas.
async function countTheDayIfLate() {
  const { timeKeyFromDate } = require('../utils/dayKey');
  if (timeKeyFromDate(new Date()) < '06:45') return null;
  return require('./notify/planner').balanceDayForAll();
}

// Subiu entre 6h30 e 22h: o lote do dia pode não ter rodado. Não segura o
// boot (devolve a promessa sem esperar); avisos que já têm linha válida não
// gastam chamada. Antes das 6h30, o despertador cuida.
function writeTextsIfLate() {
  const { timeKeyFromDate } = require('../utils/dayKey');
  const time = timeKeyFromDate(new Date());
  if (time < '06:30' || time >= '22:00') return null;
  return require('./notify/text/batch')
    .writeForAll({ kind: 'boot' })
    .catch((err) => console.error('[avisos-ia] lote do boot falhou:', err.message));
}

// O relógio em uso pelo processo (um só), para a rota de saúde ler.
let current = null;
function setCurrentClock(clock) {
  current = clock;
}
function currentClockStatus() {
  return current ? current.status() : { enabled: false, lastRunAt: null, jobs: {} };
}

module.exports = {
  TIMEZONE,
  isClockEnabled,
  defaultJobs,
  createClock,
  recoverMissedWork,
  writeTextsIfLate,
  setCurrentClock,
  currentClockStatus,
};
