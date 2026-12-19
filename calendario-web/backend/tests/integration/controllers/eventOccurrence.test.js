// "Só este dia" e "este e os próximos" num compromisso que se repete
// (calendario-enxuto, UC2 a UC4). Rota POST /api/events/:id/occurrence.
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Event = require('../../../src/models/Event');
const Routine = require('../../../src/models/Routine');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { occurrenceDays } = require('../../../src/utils/recurrence');

let me;
let partner;
let stranger;
let meAuth;
let strangerAuth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'teste' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
  strangerAuth = { Authorization: `Bearer ${tokenFor(stranger)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// Psicólogo toda quarta às 15h, desde 02/12/2026 (quarta).
function psicologo(overrides = {}) {
  return Event.create({
    title: 'Psicólogo',
    description: 'sala 3',
    date: new Date('2026-12-02T00:00:00.000Z'),
    time: '15:00',
    color: '#00aa00',
    category: 'saude',
    reminderOffsets: [1],
    attachments: [{ url: 'https://x/a.jpg', name: 'a.jpg', mimetype: 'image/jpeg' }],
    recurrenceRule: { frequency: 'weekly', daysOfWeek: [3] },
    recurring: true,
    onlyFor: partner._id,
    creator: me._id,
    team: 'principal',
    ...overrides,
  });
}

function occurrence(event, body, auth = meAuth) {
  return request(app).post(`/api/events/${event._id}/occurrence`).set(auth).send(body);
}

function daysOf(events, from = '2026-12-01', to = '2027-01-31') {
  return events.flatMap((e) => occurrenceDays(e, from, to).map((d) => `${d} ${e.time}`)).sort();
}

describe('apagar só um dia (UC2)', () => {
  test('a data entra na lista de puladas e as outras vezes continuam', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'one', remove: true });

    expect(res.status).toBe(200);
    const saved = await Event.findById(event._id);
    expect(saved.skippedDates).toEqual(['2026-12-16']);
    expect(occurrenceDays(saved, '2026-12-01', '2026-12-31')).toEqual(['2026-12-02', '2026-12-09', '2026-12-23', '2026-12-30']);
  });

  test('pular duas vezes a mesma data não duplica', async () => {
    const event = await psicologo();
    await occurrence(event, { day: '2026-12-16', scope: 'one', remove: true });
    const res = await occurrence(event, { day: '2026-12-16', scope: 'one', remove: true });

    expect(res.status).toBe(200);
    expect((await Event.findById(event._id)).skippedDates).toEqual(['2026-12-16']);
  });

  test('dia em que o compromisso não cai é recusado', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-17', scope: 'one', remove: true });

    expect(res.status).toBe(400);
  });

  test('dia mal escrito ou alcance desconhecido é recusado', async () => {
    const event = await psicologo();
    expect((await occurrence(event, { day: '16/12', scope: 'one', remove: true })).status).toBe(400);
    expect((await occurrence(event, { day: '2026-12-16', scope: 'tudo', remove: true })).status).toBe(400);
  });

  test('compromisso de outro espaço não é encontrado', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'one', remove: true }, strangerAuth);

    expect(res.status).toBe(404);
    expect((await Event.findById(event._id)).skippedDates).toEqual([]);
  });

  test('compromisso de rotina não é mexido por aqui', async () => {
    const event = await psicologo();
    const routine = await Routine.create({
      name: 'Psicólogo',
      owner: partner._id,
      daysOfWeek: [3],
      time: '15:00',
      startDay: '2026-12-02',
      event: event._id,
      createdBy: me._id,
      team: 'principal',
    });
    await Event.updateOne({ _id: event._id }, { routine: routine._id });

    const res = await occurrence(event, { day: '2026-12-16', scope: 'one', remove: true });
    expect(res.status).toBe(409);
  });
});

describe('mudar só um dia (UC3)', () => {
  test('a data original é pulada e nasce um avulso igual na data e hora novas', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'one', changes: { date: '2026-12-17', time: '16:00' } });

    expect(res.status).toBe(200);
    const series = await Event.findById(event._id);
    expect(series.skippedDates).toEqual(['2026-12-16']);
    expect(series.time).toBe('15:00');

    const single = await Event.findById(res.body.created._id);
    expect(single.title).toBe('Psicólogo');
    expect(single.description).toBe('sala 3');
    expect(single.category).toBe('saude');
    expect(single.color).toBe('#00aa00');
    expect(single.reminderOffsets).toEqual([1]);
    expect(single.attachments).toHaveLength(1);
    expect(String(single.onlyFor)).toBe(String(partner._id));
    expect(single.recurring).toBe(false);
    expect(single.recurrenceRule.frequency).toBe('none');
    expect(String(single.seriesOf)).toBe(String(event._id));
    expect(single.team).toBe('principal');

    expect(daysOf([series, single], '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-02 15:00',
      '2026-12-09 15:00',
      '2026-12-17 16:00',
      '2026-12-23 15:00',
      '2026-12-30 15:00',
    ]);
  });

  test('mudar só a hora mantém o dia tocado', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'one', changes: { time: '17:30', title: 'Psicóloga' } });

    expect(res.status).toBe(200);
    const single = await Event.findById(res.body.created._id);
    expect(single.date.toISOString()).toBe('2026-12-16T00:00:00.000Z');
    expect(single.time).toBe('17:30');
    expect(single.title).toBe('Psicóloga');
  });

  test('sem mudança nenhuma é recusado', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'one', changes: {} });

    expect(res.status).toBe(400);
    expect((await Event.findById(event._id)).skippedDates).toEqual([]);
  });

  test('dia em que o compromisso não cai é recusado', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-17', scope: 'one', changes: { time: '16:00' } });

    expect(res.status).toBe(400);
    expect(await Event.countDocuments()).toBe(1);
  });
});

describe('este e os próximos (UC4)', () => {
  test('mudar a hora: a série antiga termina na véspera e a nova começa no dia tocado', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'following', changes: { time: '16:00' } });

    expect(res.status).toBe(200);
    const old = await Event.findById(event._id);
    expect(old.time).toBe('15:00');
    expect(old.recurrenceRule.endDate.toISOString()).toBe('2026-12-15T00:00:00.000Z');

    const next = await Event.findById(res.body.created._id);
    expect(next.date.toISOString()).toBe('2026-12-16T00:00:00.000Z');
    expect(next.time).toBe('16:00');
    expect(next.recurring).toBe(true);
    expect(next.recurrenceRule.frequency).toBe('weekly');
    expect(next.recurrenceRule.daysOfWeek).toEqual([3]);
    expect(next.color).toBe('#00aa00');
    expect(next.attachments).toHaveLength(1);
    expect(String(next.onlyFor)).toBe(String(partner._id));
    expect(String(next.seriesOf)).toBe(String(event._id));

    expect(daysOf([old, next], '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-02 15:00',
      '2026-12-09 15:00',
      '2026-12-16 16:00',
      '2026-12-23 16:00',
      '2026-12-30 16:00',
    ]);
  });

  test('mudar o dia da semana leva a série junto', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'following', changes: { date: '2026-12-17' } });

    expect(res.status).toBe(200);
    const old = await Event.findById(event._id);
    const next = await Event.findById(res.body.created._id);
    expect(next.recurrenceRule.daysOfWeek).toEqual([4]);
    expect(daysOf([old, next], '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-02 15:00',
      '2026-12-09 15:00',
      '2026-12-17 15:00',
      '2026-12-24 15:00',
      '2026-12-31 15:00',
    ]);
  });

  test('a contagem de vezes continua de onde parou', async () => {
    const event = await psicologo({ recurrenceRule: { frequency: 'weekly', daysOfWeek: [3], endCount: 4 } });
    const res = await occurrence(event, { day: '2026-12-16', scope: 'following', changes: { time: '16:00' } });

    const old = await Event.findById(event._id);
    const next = await Event.findById(res.body.created._id);
    expect(next.recurrenceRule.endCount).toBe(2);
    expect(daysOf([old, next])).toEqual(['2026-12-02 15:00', '2026-12-09 15:00', '2026-12-16 16:00', '2026-12-23 16:00']);
  });

  test('os dias pulados ficam com a série de cada lado', async () => {
    const event = await psicologo({ skippedDates: ['2026-12-09', '2026-12-23'] });
    const res = await occurrence(event, { day: '2026-12-16', scope: 'following', changes: { time: '16:00' } });

    expect((await Event.findById(event._id)).skippedDates).toEqual(['2026-12-09']);
    expect((await Event.findById(res.body.created._id)).skippedDates).toEqual(['2026-12-23']);
  });

  test('a partir da primeira vez muda a série inteira, sem criar outra', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-02', scope: 'following', changes: { time: '16:00' } });

    expect(res.status).toBe(200);
    expect(res.body.created).toBeNull();
    expect(await Event.countDocuments()).toBe(1);
    expect((await Event.findById(event._id)).time).toBe('16:00');
  });

  test('apagar este e os próximos termina a série na véspera', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-16', scope: 'following', remove: true });

    expect(res.status).toBe(200);
    const old = await Event.findById(event._id);
    expect(daysOf([old])).toEqual(['2026-12-02 15:00', '2026-12-09 15:00']);
    expect(await Event.countDocuments()).toBe(1);
  });

  test('apagar a partir da primeira vez apaga o compromisso', async () => {
    const event = await psicologo();
    const res = await occurrence(event, { day: '2026-12-02', scope: 'following', remove: true });

    expect(res.status).toBe(200);
    expect(await Event.countDocuments()).toBe(0);
  });
});
