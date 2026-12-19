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
