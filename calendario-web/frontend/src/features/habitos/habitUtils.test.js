import { describe, expect, it, test } from 'vitest';
import {
  displayStreak,
  groupCheckinsByDay,
  HABIT_TYPE_DESCRIPTIONS,
  HABIT_TYPE_LABELS,
  computeDayStatus,
  isDayComplete,
  isPausedOn,
  pausedLabel,
  routineWeekDays,
  todayQuantity,
} from './habitUtils.js';

const me = { _id: 'u1', name: 'Eu' };
const today = new Date(2026, 9, 15, 12);

function individualHabit(overrides = {}) {
  return { _id: 'h1', type: 'individual', owner: me._id, currentStreak: 0, lastEvaluatedDay: null, ...overrides };
}

describe('displayStreak', () => {
  it('conta o check-in de hoje num hábito criado hoje (nunca avaliado pelo cron)', () => {
    const checkins = [{ habit: 'h1', user: me._id, day: '2026-10-15' }];
    expect(displayStreak(individualHabit(), checkins, [me], today)).toBe(1);
  });

  it('soma hoje à sequência quando a última avaliação foi ontem', () => {
    const habit = individualHabit({ currentStreak: 4, lastEvaluatedDay: '2026-10-14' });
    const checkins = [{ habit: 'h1', user: me._id, day: '2026-10-15' }];
    expect(displayStreak(habit, checkins, [me], today)).toBe(5);
  });

  it('não soma hoje sem check-in', () => {
    expect(displayStreak(individualHabit({ currentStreak: 2, lastEvaluatedDay: '2026-10-14' }), [], [me], today)).toBe(2);
  });

  it('não conta hoje duas vezes quando o cron já avaliou hoje', () => {
    const habit = individualHabit({ currentStreak: 3, lastEvaluatedDay: '2026-10-15' });
    const checkins = [{ habit: 'h1', user: me._id, day: '2026-10-15' }];
    expect(displayStreak(habit, checkins, [me], today)).toBe(3);
  });
});

// sem-vez-alternada, UC8: quatro tipos, e Sincronizado exige os dois.
describe('tipos de hábito', () => {
  it('são exatamente os quatro que ficam, sem o alternado', () => {
    const types = ['casal', 'individual', 'espelhado', 'colaborativo'];
    expect(Object.keys(HABIT_TYPE_LABELS)).toEqual(types);
    expect(Object.keys(HABIT_TYPE_DESCRIPTIONS)).toEqual(types);
  });
});

describe('isDayComplete', () => {
  const partner = { _id: 'u2', name: 'Par' };
  const synced = { _id: 'h2', type: 'casal', goalType: 'binario', freezeDays: [] };

  it('Sincronizado só completa com a marcação dos dois', () => {
    const one = groupCheckinsByDay([{ habit: 'h2', user: me._id, day: '2026-10-15' }]);
    const both = groupCheckinsByDay([
      { habit: 'h2', user: me._id, day: '2026-10-15' },
      { habit: 'h2', user: partner._id, day: '2026-10-15' },
    ]);
    expect(isDayComplete(synced, '2026-10-15', one, [me, partner])).toBe(false);
    expect(isDayComplete(synced, '2026-10-15', both, [me, partner])).toBe(true);
  });
});

// habito-tarefa, UC19: a rotina vem com a sequência pronta do servidor, e a
// semana dela (segunda a domingo) aceita o dia trocado.
describe('rotina', () => {
  it('displayStreak não soma hoje em hábito de rotina', () => {
    const habit = individualHabit({ routine: 'r1', currentStreak: 2, lastEvaluatedDay: '2026-10-14' });
    const checkins = [{ habit: 'h1', user: me._id, day: '2026-10-15' }];
    expect(displayStreak(habit, checkins, [me], today)).toBe(2);
  });

  it('a semana vai de segunda a domingo e o dia trocado conta como feito', () => {
    // 15/10/2026 é quinta; a rotina é na terça e foi feita na quarta.
    const routine = { daysOfWeek: [2], owner: me._id, skippedWeeks: [] };
    const checkins = [{ habit: 'h1', user: me._id, day: '2026-10-14' }];

    const week = routineWeekDays(routine, checkins, today);

    expect(week.days.map((d) => d.day)).toEqual([
      '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17', '2026-10-18',
    ]);
    expect(week.days.filter((d) => d.planned).map((d) => d.day)).toEqual(['2026-10-13']);
    expect(week.days.filter((d) => d.done).map((d) => d.day)).toEqual(['2026-10-14']);
    expect(week.days.filter((d) => d.markable).map((d) => d.day)).toEqual(['2026-10-12', '2026-10-13', '2026-10-15']);
    expect([week.done, week.expected, week.complete, week.skipped]).toEqual([1, 1, true, false]);
  });

  it('a marcação do par não conta e a semana pulada aparece', () => {
    const routine = { daysOfWeek: [2, 4], owner: me._id, skippedWeeks: ['2026-10-12'] };
    const checkins = [{ habit: 'h1', user: 'u2', day: '2026-10-13' }];
    const week = routineWeekDays(routine, checkins, today);
    expect([week.done, week.expected, week.complete, week.skipped]).toEqual([0, 2, false, true]);
    expect(week.weekStart).toBe('2026-10-12');
  });
});

describe('todayQuantity — barra de quantidade no cartão (22/12/2026)', () => {
  const agua = { _id: 'h1', type: 'casal', goalType: 'quantitativo', targetValue: 8, unit: 'copos' };
  const checkins = [
    { habit: 'h1', user: 'eu', day: '2026-12-22', value: 2 },
    { habit: 'h1', user: { _id: 'eu' }, day: '2026-12-22', value: 1 },
    { habit: 'h1', user: 'par', day: '2026-12-22', value: 5 },
    { habit: 'h1', user: 'eu', day: '2026-12-21', value: 8 },
  ];

  test('soma o meu dia, com a meta e a unidade', () => {
    expect(todayQuantity(agua, checkins, 'eu', '2026-12-22')).toEqual({ value: 3, target: 8, unit: 'copos' });
  });

  test('individual do par: mostra o dia de quem é o hábito', () => {
    const dele = { ...agua, type: 'individual', owner: { _id: 'par' } };
    expect(todayQuantity(dele, checkins, 'eu', '2026-12-22')).toEqual({ value: 5, target: 8, unit: 'copos' });
  });

  test('hábito de sim/não não tem barra', () => {
    expect(todayQuantity({ ...agua, goalType: 'binario' }, checkins, 'eu', '2026-12-22')).toBeNull();
  });
});

describe('pausa (acoes-completas)', () => {
  const habit = {
    createdAt: '2026-12-01T12:00:00Z',
    type: 'individual',
    owner: 'u1',
    frequency: { kind: 'diario' },
    pauses: [{ from: '2026-12-17', to: '2026-12-20' }],
  };
  const users = [{ _id: 'u1' }];
  const today = new Date(2026, 11, 21, 12);

  test('dia pausado não é falha', () => {
    expect(isPausedOn(habit, '2026-12-18')).toBe(true);
    expect(isPausedOn(habit, '2026-12-21')).toBe(false);
    expect(computeDayStatus(habit, '2026-12-18', [], users, today)).toBe('paused');
    expect(computeDayStatus(habit, '2026-12-16', [], users, today)).toBe('missed');
  });

  test('o rótulo diz até quando', () => {
    expect(pausedLabel(habit, '2026-12-18')).toBe('pausado até 20/12');
    expect(pausedLabel(habit, '2026-12-21')).toBeNull();
    expect(pausedLabel({}, '2026-12-18')).toBeNull();
  });
});
