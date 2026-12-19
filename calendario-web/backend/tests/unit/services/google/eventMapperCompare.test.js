// UC8: para uma lista de regras, as datas que o app calcula em 3 anos são as
// mesmas que a regra enviada ao Google produz. A regra enviada é expandida por
// uma biblioteca de repetição (rrule, instalada só para os testes), que segue
// o RFC 5545 como o Google diz seguir.
const { rrulestr } = require('rrule');
const { toGoogleEvent } = require('../../../../src/services/google/eventMapper');
const { occurrenceDays } = require('../../../../src/utils/recurrence');

const day = (key) => new Date(`${key}T00:00:00.000Z`);
const FROM = '2026-01-01';
const TO = '2028-12-31';

function googleDays(g) {
  const start = (g.start.date || g.start.dateTime.slice(0, 10)).replace(/-/g, '');
  const lines = [`DTSTART:${start}T000000Z`, ...(g.recurrence || [])];
  const set = rrulestr(lines.join('\n'), { forceset: true });
  return set
    .between(day(FROM), day(TO), true)
    .map((d) => d.toISOString().slice(0, 10));
}

const CASES = [
  ['diária a cada 3 dias', '2026-02-10', { frequency: 'daily', interval: 3 }],
  ['semanal sem dias', '2026-02-11', { frequency: 'weekly' }],
  ['semanal seg e sex criado na quarta', '2026-02-11', { frequency: 'weekly', daysOfWeek: [1, 5] }],
  ['a cada 2 semanas, seg e ter, criado na quarta', '2026-12-23', { frequency: 'weekly', interval: 2, daysOfWeek: [1, 2] }],
  ['a cada 3 semanas, dom e sáb', '2026-03-04', { frequency: 'weekly', interval: 3, daysOfWeek: [0, 6] }],
  ['a cada 2 semanas criado no sábado, dom e qua', '2026-03-07', { frequency: 'weekly', interval: 2, daysOfWeek: [0, 3] }],
  ['mensal dia 10 a cada 2 meses', '2026-01-10', { frequency: 'monthly', interval: 2 }],
  ['mensal dia 31', '2026-01-31', { frequency: 'monthly' }],
  ['mensal dia 30', '2026-01-30', { frequency: 'monthly' }],
  ['mensal dia 29', '2026-01-29', { frequency: 'monthly' }],
  ['mensal dia 31 a cada 3 meses', '2026-03-31', { frequency: 'monthly', interval: 3 }],
  ['anual', '2026-07-14', { frequency: 'yearly' }],
  ['anual em 29/02', '2024-02-29', { frequency: 'yearly' }],
  ['anual a cada 2 anos', '2026-05-01', { frequency: 'yearly', interval: 2 }],
  ['semanal termina numa data', '2026-02-11', { frequency: 'weekly', daysOfWeek: [1, 3], endDate: day('2026-06-17') }],
  ['semanal termina após 7 vezes, criado fora dos dias', '2026-02-11', { frequency: 'weekly', daysOfWeek: [1, 2], endCount: 7 }],
  ['mensal dia 31 termina após 6 vezes', '2026-01-31', { frequency: 'monthly', endCount: 6 }],
  ['diária com data final e 5 vezes', '2026-02-10', { frequency: 'daily', endCount: 5, endDate: day('2026-03-01') }],
];

describe('eventMapper — as datas do app e as da regra enviada são as mesmas (UC8)', () => {
  test.each(CASES)('%s', (_name, start, rule) => {
    const event = {
      _id: '65a1b2c3d4e5f60718293a4b',
      title: 'x',
      date: day(start),
      time: '',
      recurring: true,
      recurrenceRule: { interval: 1, daysOfWeek: [], endDate: null, endCount: null, ...rule },
      skippedDates: [],
    };
    const appDays = occurrenceDays(event, FROM, TO);
    expect(appDays.length).toBeGreaterThan(0);
    expect(googleDays(toGoogleEvent(event))).toEqual(appDays);
  });

  test('antigo "repete" sem regra', () => {
    const event = { _id: '65a1b2c3d4e5f60718293a4b', title: 'x', date: day('2024-02-29'), time: '', recurring: true, recurrenceRule: {}, skippedDates: [] };
    expect(googleDays(toGoogleEvent(event))).toEqual(occurrenceDays(event, FROM, TO));
  });
});

test('UC9: as datas puladas somem nos dois lados', () => {
  const event = {
    _id: '65a1b2c3d4e5f60718293a4b', title: 'x', date: day('2026-02-11'), time: '', recurring: true,
    recurrenceRule: { frequency: 'weekly', interval: 2, daysOfWeek: [3, 5], endDate: null, endCount: null },
    skippedDates: ['2026-02-13', '2026-03-11', '2026-03-12'],
  };
  const appDays = occurrenceDays(event, FROM, TO);
  expect(appDays).not.toContain('2026-03-11');
  expect(googleDays(toGoogleEvent(event))).toEqual(appDays);
});
