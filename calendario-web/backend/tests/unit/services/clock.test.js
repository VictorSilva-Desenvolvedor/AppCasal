const { createClock, isClockEnabled, TIMEZONE } = require('../../../src/services/clock');

function fakeSchedule() {
  const calls = [];
  const schedule = (expr, fn, opts) => {
    const task = { expr, fn, opts, stopped: false, stop() { this.stopped = true; } };
    calls.push(task);
    return task;
  };
  return { schedule, calls };
}

const quietLogger = { warn: jest.fn(), error: jest.fn() };

describe('despertadores (UC1)', () => {
  it('arma os quatro de hoje, nos mesmos horários, em horário de São Paulo', () => {
    const { schedule, calls } = fakeSchedule();
    const noop = async () => {};
    const jobs = [
      { name: 'lembretes-de-compromisso', cron: '0 8 * * *', run: noop },
      { name: 'lembretes-de-habito', cron: '* * * * *', run: noop },
      { name: 'sequencias-de-habito', cron: '5 0 * * *', run: noop },
      { name: 'virada-das-tarefas', cron: '5 0 * * *', run: noop },
    ];
    createClock({ jobs, schedule, logger: quietLogger }).start();

    expect(calls.map((c) => c.expr)).toEqual(['0 8 * * *', '* * * * *', '5 0 * * *', '5 0 * * *']);
    expect(calls.every((c) => c.opts.timezone === TIMEZONE)).toBe(true);
    expect(TIMEZONE).toBe('America/Sao_Paulo');
  });

  it('a lista padrão tem a virada do dia, a rodada da fila a cada minuto e o planejamento depois da virada; os lembretes antigos saíram (avisos-essenciais); as perguntas vencidas do robô a cada minuto (cerebro-do-robo)', () => {
    const { defaultJobs } = require('../../../src/services/clock');
    expect(defaultJobs().map((j) => [j.name, j.cron])).toEqual([
      ['sequencias-de-habito', '5 0 * * *'],
      ['virada-das-tarefas', '5 0 * * *'],
      ['fila-de-avisos', '* * * * *'],
      ['planejar-o-dia', '10 0 * * *'],
      ['contar-o-dia', '45 6 * * *'],
      ['recontar-o-dia', '0 12,17 * * *'],
      ['resumo-da-semana', '0 19 * * 0'],
      ['perguntas-vencidas', '* * * * *'],
      ['resumo-dos-avisos', '30 3 * * *'],
      ['ajustar-avisos', '0 0 * * *'],
      ['contar-ajustes', '0 10 * * *'],
      // texto-por-ia: o lote das 6h30 e o lote pequeno a cada 30 minutos, das 7h às 21h30.
      ['texto-dos-avisos', '30 6 * * *'],
      ['agenda-google', '* * * * *'],
      // whatsapp-na-vps: a rodada de sinal a cada minuto.
      ['sinal-do-whatsapp', '* * * * *'],
      // resumo-no-grupo: as mensagens automáticas ao grupo, a cada minuto.
      ['resumo-no-grupo', '* * * * *'],
      // contexto-no-drive: as conversas a cada 10 minutos e o contexto à noite.
      ['drive-conversas', '*/10 * * * *'],
      ['drive-contexto', '30 0 * * *'],
      ['refazer-textos', '*/30 7-21 * * *'],
    ]);
  });
});

describe('chave liga/desliga (UC2)', () => {
  it('desligado por padrão', () => {
    expect(isClockEnabled({})).toBe(false);
    expect(isClockEnabled({ CLOCK_ENABLED: 'false' })).toBe(false);
    expect(isClockEnabled({ CLOCK_ENABLED: '1' })).toBe(false);
  });

  it('liga só com CLOCK_ENABLED=true', () => {
    expect(isClockEnabled({ CLOCK_ENABLED: 'true' })).toBe(true);
  });
});

describe('rodadas (UC3)', () => {
  it('pula a rodada se a anterior ainda não terminou', async () => {
    let release;
    const run = jest.fn(() => new Promise((resolve) => { release = resolve; }));
    const clock = createClock({ jobs: [{ name: 'x', cron: '* * * * *', run }], schedule: fakeSchedule().schedule, logger: quietLogger });

    const first = clock.tick(clock.jobs[0]);
    const second = await clock.tick(clock.jobs[0]);
    release();

    expect(second).toBe('pulada');
    expect(await first).toBe('rodou');
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('rodada com erro não derruba e a próxima roda normalmente', async () => {
    const run = jest.fn().mockRejectedValueOnce(new Error('banco caiu')).mockResolvedValueOnce();
    const clock = createClock({ jobs: [{ name: 'x', cron: '* * * * *', run }], schedule: fakeSchedule().schedule, logger: quietLogger });

    await expect(clock.tick(clock.jobs[0])).resolves.toBe('rodou');
    expect(clock.status().jobs.x.ok).toBe(false);
    await clock.tick(clock.jobs[0]);
    expect(clock.status().jobs.x.ok).toBe(true);
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe('desligamento (UC6)', () => {
  it('para de armar rodadas e espera a que está em andamento', async () => {
    const { schedule, calls } = fakeSchedule();
    let release;
    let finished = false;
    const run = () => new Promise((resolve) => { release = () => { finished = true; resolve(); }; });
    const clock = createClock({ jobs: [{ name: 'x', cron: '* * * * *', run }], schedule, logger: quietLogger });
    clock.start();

    calls[0].fn();
    let stopped = false;
    const stopping = clock.stop().then(() => { stopped = true; });
    await Promise.resolve();
    expect(calls[0].stopped).toBe(true);
    expect(stopped).toBe(false);

    release();
    await stopping;
    expect(finished).toBe(true);
    expect(await clock.tick(clock.jobs[0])).toBe('parado');
  });
});

describe('situação para a rota de saúde', () => {
  it('diz se está ligado e quando rodou pela última vez', async () => {
    const clock = createClock({
      jobs: [{ name: 'x', cron: '* * * * *', run: async () => {} }],
      schedule: fakeSchedule().schedule,
      logger: quietLogger,
      now: () => new Date('2026-12-18T12:00:00Z'),
    });
    expect(clock.status()).toMatchObject({ enabled: false, lastRunAt: null });
    clock.start();
    await clock.tick(clock.jobs[0]);
    expect(clock.status()).toMatchObject({ enabled: true, lastRunAt: '2026-12-18T12:00:00.000Z' });
  });
});
