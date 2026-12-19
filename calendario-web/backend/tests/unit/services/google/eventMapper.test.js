const { toGoogleEvent } = require('../../../../src/services/google/eventMapper');

const ID = '65a1b2c3d4e5f60718293a4b';

function ev(fields) {
  return { _id: ID, title: 'Psicólogo', description: '', time: '', recurring: false, recurrenceRule: { frequency: 'none' }, skippedDates: [], ...fields };
}

const day = (key) => new Date(`${key}T00:00:00.000Z`);

describe('eventMapper — hora e dia inteiro (UC1, UC2)', () => {
  test('UC1: com hora vira início em São Paulo e fim 1 hora depois, sem lembrete', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), time: '15:00' }));
    expect(g.id).toBe(ID);
    expect(g.summary).toBe('Psicólogo');
    expect(g.start).toEqual({ dateTime: '2026-12-23T15:00:00', timeZone: 'America/Sao_Paulo' });
    expect(g.end).toEqual({ dateTime: '2026-12-23T16:00:00', timeZone: 'America/Sao_Paulo' });
    expect(g.reminders).toEqual({ useDefault: false, overrides: [] });
    expect(g.status).toBe('confirmed');
    expect(g.recurrence).toBeUndefined();
  });

  test('UC1: passando da meia-noite, o fim cai no dia seguinte', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-31'), time: '23:30' }));
    expect(g.start.dateTime).toBe('2026-12-31T23:30:00');
    expect(g.end.dateTime).toBe('2027-01-01T00:30:00');
  });

  test('UC2: sem hora vira dia inteiro, com fim no dia seguinte', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-31') }));
    expect(g.start).toEqual({ date: '2026-12-31' });
    expect(g.end).toEqual({ date: '2027-01-01' });
  });

  test('a descrição leva a linha de quem marcou', () => {
    expect(toGoogleEvent(ev({ date: day('2026-12-23'), description: 'Levar exames' })).description).toBe(
      'Levar exames\n\nMarcado pelo AppCasal; para mudar, use o app.'
    );
    expect(toGoogleEvent(ev({ date: day('2026-12-23') })).description).toBe('Marcado pelo AppCasal; para mudar, use o app.');
  });
});

describe('eventMapper — repetição simples (UC3)', () => {
  const rule = (r) => ({ recurring: true, recurrenceRule: { interval: 1, daysOfWeek: [], endDate: null, endCount: null, ...r } });

  test('diária, com intervalo', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), time: '08:00', ...rule({ frequency: 'daily', interval: 3 }) }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=DAILY;INTERVAL=3']);
  });

  test('semanal sem dias marcados usa o dia da primeira data, semana no domingo', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), time: '15:00', ...rule({ frequency: 'weekly' }) }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=WE;WKST=SU']);
  });

  test('semanal com dias marcados', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-21'), ...rule({ frequency: 'weekly', daysOfWeek: [5, 1] }) }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,FR;WKST=SU']);
  });

  test('mensal num dia comum e anual', () => {
    expect(toGoogleEvent(ev({ date: day('2026-12-10'), ...rule({ frequency: 'monthly', interval: 2 }) })).recurrence).toEqual([
      'RRULE:FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=10',
    ]);
    expect(toGoogleEvent(ev({ date: day('2026-12-10'), ...rule({ frequency: 'yearly' }) })).recurrence).toEqual([
      'RRULE:FREQ=YEARLY;INTERVAL=1;BYMONTH=12;BYMONTHDAY=10',
    ]);
  });

  test('termina numa data: dia inteiro usa a data; com hora, o último instante do dia em São Paulo', () => {
    const allDay = toGoogleEvent(ev({ date: day('2026-12-23'), ...rule({ frequency: 'daily', endDate: day('2027-01-05') }) }));
    expect(allDay.recurrence).toEqual(['RRULE:FREQ=DAILY;INTERVAL=1;UNTIL=20270105']);
    const timed = toGoogleEvent(ev({ date: day('2026-12-23'), time: '15:00', ...rule({ frequency: 'daily', endDate: day('2027-01-05') }) }));
    expect(timed.recurrence).toEqual(['RRULE:FREQ=DAILY;INTERVAL=1;UNTIL=20270106T025959Z']);
  });

  test('termina após N vezes', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), ...rule({ frequency: 'weekly', endCount: 4 }) }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=WE;WKST=SU;COUNT=4']);
  });

  test('data final e N vezes juntos: vale o que acaba antes, como UNTIL', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), ...rule({ frequency: 'daily', endCount: 3, endDate: day('2027-01-30') }) }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=DAILY;INTERVAL=1;UNTIL=20261225']);
  });

  test('antigo "repete" sem regra vira anual', () => {
    const g = toGoogleEvent(ev({ date: day('1990-05-14'), recurring: true, recurrenceRule: { frequency: 'none' } }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=YEARLY;INTERVAL=1;BYMONTH=5;BYMONTHDAY=14']);
    expect(g.start).toEqual({ date: '1990-05-14' });
  });
});

describe('eventMapper — os casos que não batem com o Google (UC4 a UC7)', () => {
  const rule = (r) => ({ recurring: true, recurrenceRule: { interval: 1, daysOfWeek: [], endDate: null, endCount: null, ...r } });

  test('UC4: mensal no dia 31 vira "último dia do mês"', () => {
    const g = toGoogleEvent(ev({ date: day('2027-01-31'), ...rule({ frequency: 'monthly' }) }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=-1']);
  });

  test('UC5: mensal nos dias 29 e 30 cai no último dia de fevereiro', () => {
    expect(toGoogleEvent(ev({ date: day('2027-01-29'), ...rule({ frequency: 'monthly' }) })).recurrence).toEqual([
      'RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=28,29;BYSETPOS=-1',
    ]);
    expect(toGoogleEvent(ev({ date: day('2027-01-30'), ...rule({ frequency: 'monthly' }) })).recurrence).toEqual([
      'RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=28,29,30;BYSETPOS=-1',
    ]);
  });

  test('UC6: anual em 29/02 vira "último dia de fevereiro"', () => {
    const g = toGoogleEvent(ev({ date: day('2028-02-29'), ...rule({ frequency: 'yearly' }) }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=YEARLY;INTERVAL=1;BYMONTH=2;BYMONTHDAY=-1']);
  });

  test('UC7: a cada 2 semanas com a primeira data fora dos dias marcados começa na primeira ocorrência real', () => {
    // Criado numa quarta (23/12/2026), "segunda e terça, a cada 2 semanas":
    // a semana da quarta não tem mais nenhum dia; a primeira é a segunda 04/01.
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), time: '10:00', ...rule({ frequency: 'weekly', interval: 2, daysOfWeek: [1, 2] }) }));
    expect(g.start.dateTime).toBe('2027-01-04T10:00:00');
    expect(g.recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TU;WKST=SU']);
  });

  test('UC7: semanal criado numa quarta para segunda e sexta começa na sexta', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), ...rule({ frequency: 'weekly', daysOfWeek: [1, 5] }) }));
    expect(g.start).toEqual({ date: '2026-12-25' });
  });
});

describe('eventMapper — datas puladas viram exceção da série (UC9)', () => {
  const weekly = { recurring: true, recurrenceRule: { frequency: 'weekly', interval: 1, daysOfWeek: [], endDate: null, endCount: null } };

  test('com hora: EXDATE no fuso de São Paulo, só da data pulada', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), time: '15:00', ...weekly, skippedDates: ['2027-01-06'] }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=WE;WKST=SU', 'EXDATE;TZID=America/Sao_Paulo:20270106T150000']);
  });

  test('dia inteiro: EXDATE como data; várias datas numa linha, em ordem', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), ...weekly, skippedDates: ['2027-01-13', '2027-01-06'] }));
    expect(g.recurrence[1]).toBe('EXDATE;VALUE=DATE:20270106,20270113');
  });

  test('data que não é da série é ignorada (a exceção precisa ser uma ocorrência)', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), ...weekly, skippedDates: ['2027-01-07'] }));
    expect(g.recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=WE;WKST=SU']);
  });

  test('compromisso que não se repete não leva exceção', () => {
    const g = toGoogleEvent(ev({ date: day('2026-12-23'), skippedDates: ['2026-12-23'] }));
    expect(g.recurrence).toBeUndefined();
  });
});
