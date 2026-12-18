const { normalizeRule, getOccurrencesInRange, getNextOccurrence, toUTCDateOnly } = require('../../../src/utils/recurrence');

function d(dateStr) {
  return new Date(dateStr);
}

function keys(dates) {
  return dates.map((dt) => dt.toISOString().slice(0, 10));
}

describe('normalizeRule', () => {
  test('migra recurring:true sem rule para anual', () => {
    const result = normalizeRule({ recurring: true });
    expect(result).toEqual({ frequency: 'yearly', interval: 1, daysOfWeek: [], endDate: null, endCount: null });
  });

  test('evento nao recorrente sem rule cai em frequency none', () => {
    const result = normalizeRule({ recurring: false });
    expect(result).toEqual({ frequency: 'none', interval: 1, daysOfWeek: [], endDate: null, endCount: null });
  });

  test('clampa interval invalido (0) para 1', () => {
    const result = normalizeRule({ recurrenceRule: { frequency: 'daily', interval: 0 } });
    expect(result.interval).toBe(1);
  });

  test('preserva daysOfWeek/endDate/endCount quando presentes', () => {
    const result = normalizeRule({
      recurrenceRule: { frequency: 'weekly', interval: 2, daysOfWeek: [1, 3], endDate: '2026-12-31', endCount: 5 },
    });
    expect(result).toEqual({ frequency: 'weekly', interval: 2, daysOfWeek: [1, 3], endDate: '2026-12-31', endCount: 5 });
  });
});

describe('getOccurrencesInRange', () => {
  test('daily com interval 2', () => {
    const rule = { frequency: 'daily', interval: 2, daysOfWeek: [], endDate: null, endCount: null };
    const occurrences = getOccurrencesInRange(d('2026-01-01'), rule, d('2026-01-01'), d('2026-01-10'));
    expect(keys(occurrences)).toEqual(['2026-01-01', '2026-01-03', '2026-01-05', '2026-01-07', '2026-01-09']);
  });

  test('weekly com daysOfWeek especificos (segunda e sexta)', () => {
    // 2026-01-05 e uma segunda-feira (getUTCDay()===1)
    const rule = { frequency: 'weekly', interval: 1, daysOfWeek: [1, 5], endDate: null, endCount: null };
    const occurrences = getOccurrencesInRange(d('2026-01-05'), rule, d('2026-01-05'), d('2026-01-18'));
    expect(keys(occurrences)).toEqual(['2026-01-05', '2026-01-09', '2026-01-12', '2026-01-16']);
  });

  test('monthly clampa dia 31 para o ultimo dia de fevereiro', () => {
    const rule = { frequency: 'monthly', interval: 1, daysOfWeek: [], endDate: null, endCount: null };
    const occurrences = getOccurrencesInRange(d('2026-01-31'), rule, d('2026-02-01'), d('2026-02-28'));
    expect(keys(occurrences)).toEqual(['2026-02-28']);
  });

  test('respeita endDate mesmo com range maior', () => {
    const rule = { frequency: 'daily', interval: 1, daysOfWeek: [], endDate: '2026-01-03', endCount: null };
    const occurrences = getOccurrencesInRange(d('2026-01-01'), rule, d('2026-01-01'), d('2026-01-10'));
    expect(keys(occurrences)).toEqual(['2026-01-01', '2026-01-02', '2026-01-03']);
  });

  test('respeita endCount mesmo com range maior', () => {
    const rule = { frequency: 'daily', interval: 1, daysOfWeek: [], endDate: null, endCount: 3 };
    const occurrences = getOccurrencesInRange(d('2026-01-01'), rule, d('2026-01-01'), d('2026-01-31'));
    expect(occurrences).toHaveLength(3);
  });
});

describe('getNextOccurrence', () => {
  test('encontra a proxima ocorrencia anual a partir de uma data', () => {
    const rule = { frequency: 'yearly', interval: 1, daysOfWeek: [], endDate: null, endCount: null };
    const next = getNextOccurrence(d('2020-03-15'), rule, d('2026-01-01'));
    expect(next.toISOString().slice(0, 10)).toBe('2026-03-15');
  });

  test('retorna null quando nao ha ocorrencia futura (frequency none)', () => {
    const rule = { frequency: 'none', interval: 1, daysOfWeek: [], endDate: null, endCount: null };
    const next = getNextOccurrence(d('2020-01-01'), rule, d('2026-01-01'));
    expect(next).toBeNull();
  });
});

describe('toUTCDateOnly', () => {
  test('remove componente de hora, mantendo o dia em UTC', () => {
    const result = toUTCDateOnly('2026-06-15T23:45:00.000Z');
    expect(result.toISOString()).toBe('2026-06-15T00:00:00.000Z');
  });
});

// Datas de um compromisso em dia de São Paulo (avisos-essenciais, UC2).
describe('occurrenceDays / occursOn / occurrenceInstant', () => {
  const { occurrenceDays, occursOn, occurrenceInstant, eventDayKey } = require('../../../src/utils/recurrence');
  const { dayKeyFromDate, daysBetweenKeys } = require('../../../src/utils/dayKey');

  test('o dia do compromisso é lido pelos dígitos da data, não pelo relógio', () => {
    expect(eventDayKey(new Date('2026-12-20T00:00:00Z'))).toBe('2026-12-20');
  });

  test('às 21h30 de São Paulo, o compromisso de depois de amanhã ainda está a 2 dias', () => {
    const now = new Date('2026-12-19T00:30:00Z'); // 18/12 21h30 em São Paulo
    const today = dayKeyFromDate(now);
    const event = { date: new Date('2026-12-20T00:00:00Z'), time: '' };
    const [day] = occurrenceDays(event, today, '2026-12-31');
    expect(today).toBe('2026-12-18');
    expect(daysBetweenKeys(today, day)).toBe(2);
  });

  test('compromisso que repete por semana devolve os dias dentro do intervalo', () => {
    const event = {
      date: new Date('2026-12-02T00:00:00Z'), // quarta
      recurrenceRule: { frequency: 'weekly', interval: 1, daysOfWeek: [3] },
    };
    expect(occurrenceDays(event, '2026-12-14', '2026-12-31')).toEqual(['2026-12-16', '2026-12-23', '2026-12-30']);
    expect(occursOn(event, '2026-12-16')).toBe(true);
    expect(occursOn(event, '2026-12-17')).toBe(false);
  });

  test('aniversário antigo (recurring sem regra) cai todo ano', () => {
    const event = { date: new Date('1990-12-20T00:00:00Z'), recurring: true };
    expect(occurrenceDays(event, '2026-12-18', '2026-12-31')).toEqual(['2026-12-20']);
  });

  test('instante da hora marcada em São Paulo; sem hora, nada', () => {
    expect(occurrenceInstant({ time: '15:00' }, '2026-12-18').toISOString()).toBe('2026-12-18T18:00:00.000Z');
    expect(occurrenceInstant({ time: '' }, '2026-12-18')).toBeNull();
  });
});

describe('occurrencesBetween (compromissos entre dois dias, dia de São Paulo)', () => {
  const { occurrencesBetween } = require('../../../src/utils/recurrence');

  test('lista cada dia em que o compromisso cai, em ordem de dia e hora', () => {
    const once = { _id: 'a', title: 'Dentista', date: new Date('2026-12-21T00:00:00Z'), time: '14:00' };
    const weekly = {
      _id: 'b',
      title: 'Psicólogo',
      date: new Date('2026-12-02T00:00:00Z'),
      time: '15:00',
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [3] },
    };
    const early = { _id: 'c', title: 'Café', date: new Date('2026-12-23T00:00:00Z'), time: '08:00' };
    const outside = { _id: 'd', title: 'Longe', date: new Date('2027-01-05T00:00:00Z'), time: '' };

    const list = occurrencesBetween([once, weekly, early, outside], '2026-12-17', '2026-12-31');

    expect(list.map((o) => [o.event.title, o.day])).toEqual([
      ['Dentista', '2026-12-21'],
      ['Café', '2026-12-23'],
      ['Psicólogo', '2026-12-23'],
      ['Psicólogo', '2026-12-30'],
    ]);
  });
});

describe('datas puladas (Event.skippedDates, acoes-restantes)', () => {
  const { occurrenceDays, occursOn } = require('../../../src/utils/recurrence');
  const weekly = {
    date: new Date('2026-12-01T00:00:00.000Z'),
    recurring: true,
    recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
    skippedDates: ['2026-12-22'],
  };

  test('o dia pulado some das ocorrências; os outros ficam', () => {
    expect(occurrenceDays(weekly, '2026-12-14', '2026-12-31')).toEqual(['2026-12-15', '2026-12-29']);
    expect(occursOn(weekly, '2026-12-22')).toBe(false);
    expect(occursOn(weekly, '2026-12-29')).toBe(true);
  });

  test('compromisso sem a lista segue igual', () => {
    const { skippedDates, ...plain } = weekly;
    expect(occurrenceDays(plain, '2026-12-14', '2026-12-31')).toEqual(['2026-12-15', '2026-12-22', '2026-12-29']);
  });
});
