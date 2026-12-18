// Hora de costume do hábito (avisos-essenciais, UC15).
const { learnUsualSchedule } = require('../../../../src/services/notify/habitUsualTime');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const TODAY = '2026-12-17'; // quinta
const mark = (day, hhmm, madeOn = day) => ({ day, createdAt: zonedDateTime(madeOn, hhmm) });

test('com 5 ou mais marcações no próprio dia, a hora do meio arredondada para 5 minutos', () => {
  const checkins = [
    mark('2026-12-10', '18:02'),
    mark('2026-12-11', '18:20'),
    mark('2026-12-12', '18:11'),
    mark('2026-12-13', '19:40'),
    mark('2026-12-14', '17:50'),
  ];
  expect(learnUsualSchedule(checkins, TODAY).time).toBe('18:10');
});

test('marcar hoje o hábito de ontem não conta', () => {
  const checkins = [
    mark('2026-12-10', '18:00'),
    mark('2026-12-11', '18:00'),
    mark('2026-12-12', '18:00'),
    mark('2026-12-13', '18:00'),
    mark('2026-12-14', '08:00', '2026-12-15'),
  ];
  expect(learnUsualSchedule(checkins, TODAY).time).toBeNull();
});

test('com menos de 5 marcações, nada', () => {
  expect(learnUsualSchedule([mark('2026-12-10', '18:00')], TODAY).time).toBeNull();
});

test('marcações de mais de 30 dias atrás não contam', () => {
  const old = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'].map((d) => mark(d, '07:00'));
  expect(learnUsualSchedule(old, TODAY).time).toBeNull();
});

test('com 3 ou mais no mesmo dia da semana de hoje, vale só esse dia da semana', () => {
  const checkins = [
    mark('2026-11-26', '07:00'), // quinta
    mark('2026-12-03', '07:05'), // quinta
    mark('2026-12-10', '07:10'), // quinta
    mark('2026-12-12', '20:00'),
    mark('2026-12-13', '20:00'),
    mark('2026-12-14', '20:00'),
  ];
  expect(learnUsualSchedule(checkins, TODAY).time).toBe('07:05');
});

test('dias da semana de costume: os que têm pelo menos 2 marcações', () => {
  const checkins = [
    mark('2026-12-07', '18:00'), // segunda
    mark('2026-12-14', '18:00'), // segunda
    mark('2026-12-09', '18:00'), // quarta
    mark('2026-12-16', '18:00'), // quarta
    mark('2026-12-12', '18:00'), // sábado
  ];
  expect(learnUsualSchedule(checkins, TODAY).weekdays).toEqual([1, 3]);
});

test('várias marcações no mesmo dia (quantidade) contam uma vez, pela primeira', () => {
  const checkins = [
    mark('2026-12-10', '08:00'),
    mark('2026-12-10', '09:00'),
    mark('2026-12-10', '10:00'),
    mark('2026-12-10', '11:00'),
    mark('2026-12-10', '12:00'),
  ];
  expect(learnUsualSchedule(checkins, TODAY).time).toBeNull();
});
