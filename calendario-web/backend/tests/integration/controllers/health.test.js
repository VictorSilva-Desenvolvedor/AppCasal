const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const { createClock, setCurrentClock } = require('../../../src/services/clock');

beforeAll(async () => {
  await db.connect();
});

afterEach(() => setCurrentClock(null));

afterAll(async () => {
  await db.closeDatabase();
});

describe('GET /api/health (UC5)', () => {
  it('sem relógio, diz que está desligado', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.clock).toEqual({ enabled: false, lastRunAt: null, jobs: {} });
  });

  it('com relógio ligado, mostra a última rodada', async () => {
    const clock = createClock({
      jobs: [{ name: 'x', cron: '* * * * *', run: async () => {} }],
      schedule: () => ({ stop() {} }),
      now: () => new Date('2026-12-18T12:00:00Z'),
    });
    clock.start();
    await clock.tick(clock.jobs[0]);
    setCurrentClock(clock);

    const res = await request(app).get('/api/health');

    expect(res.body.clock.enabled).toBe(true);
    expect(res.body.clock.lastRunAt).toBe('2026-12-18T12:00:00.000Z');
    expect(res.body.clock.jobs.x.ok).toBe(true);
  });

  it('mostra a hora da última rodada da fila e quantos avisos pendentes (UC14)', async () => {
    const queue = require('../../../src/services/notify/queue');
    await queue.runTick({ now: new Date('2026-12-18T12:01:00Z') });

    const res = await request(app).get('/api/health');

    expect(res.body.notifyQueue).toMatchObject({ lastTickAt: '2026-12-18T12:01:00.000Z', pending: 0 });
  });
});
