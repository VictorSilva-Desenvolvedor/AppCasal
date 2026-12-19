import { describe, test, expect } from 'vitest';
import { changedFields, needsScope, quickFormFrom, recurrenceInWords, itemToOpen } from './quickEdit.js';

const dentista = {
  _id: 'e1',
  title: 'Dentista',
  date: '2026-12-17T00:00:00.000Z',
  time: '15:00',
  color: '#ff0000',
  recurrenceRule: { frequency: 'none' },
};

const psicologo = {
  _id: 'e2',
  title: 'Psicólogo',
  date: '2026-12-02T00:00:00.000Z',
  time: '15:00',
  recurring: true,
  recurrenceRule: { frequency: 'weekly', interval: 1, daysOfWeek: [3] },
};

describe('quickFormFrom', () => {
  test('usa o dia tocado; sem ele, a data do compromisso', () => {
    expect(quickFormFrom(psicologo, '2026-12-16')).toEqual({ title: 'Psicólogo', date: '2026-12-16', time: '15:00' });
    expect(quickFormFrom(dentista)).toEqual({ title: 'Dentista', date: '2026-12-17', time: '15:00' });
  });
});

describe('changedFields (UC5)', () => {
  test('devolve só o que mudou', () => {
    const original = quickFormFrom(dentista);
    expect(changedFields(original, { ...original, time: '16:00' })).toEqual({ time: '16:00' });
    expect(changedFields(original, { ...original, date: '2026-12-18', title: ' Dentista ' })).toEqual({ date: '2026-12-18' });
  });

  test('nada mudou, nada a enviar', () => {
    const original = quickFormFrom(dentista);
    expect(changedFields(original, { ...original })).toEqual({});
  });

  test('tirar a hora vira o dia todo', () => {
    const original = quickFormFrom(dentista);
    expect(changedFields(original, { ...original, time: '' })).toEqual({ time: '' });
  });

  test('título novo vem sem espaços nas pontas', () => {
    const original = quickFormFrom(dentista);
    expect(changedFields(original, { ...original, title: '  Ortodontista ' })).toEqual({ title: 'Ortodontista' });
  });
});

describe('needsScope (UC6)', () => {
  test('compromisso avulso nunca pergunta', () => {
    expect(needsScope(dentista, { changes: { time: '16:00' } })).toBe(false);
    expect(needsScope(dentista, { remove: true })).toBe(false);
  });

  test('o que se repete pergunta para dia, hora e apagar', () => {
    expect(needsScope(psicologo, { changes: { time: '16:00' } })).toBe(true);
    expect(needsScope(psicologo, { changes: { date: '2026-12-17' } })).toBe(true);
    expect(needsScope(psicologo, { remove: true })).toBe(true);
  });

  test('mudar só o título vale para a série inteira, sem pergunta', () => {
    expect(needsScope(psicologo, { changes: { title: 'Psicóloga' } })).toBe(false);
  });

  test('o aniversário antigo (recurring sem regra) também se repete', () => {
    expect(needsScope({ ...dentista, recurring: true, recurrenceRule: undefined }, { remove: true })).toBe(true);
  });
});

describe('recurrenceInWords (UC7)', () => {
  const at = (rule, date = '2026-12-02T00:00:00.000Z') => recurrenceInWords({ date, recurrenceRule: rule, recurring: true });

  test('as formas comuns', () => {
    expect(at({ frequency: 'daily' })).toBe('todo dia');
    expect(at({ frequency: 'weekly', daysOfWeek: [3] })).toBe('toda quarta');
    expect(at({ frequency: 'weekly', daysOfWeek: [] })).toBe('toda quarta');
    expect(at({ frequency: 'weekly', daysOfWeek: [6] })).toBe('todo sábado');
    expect(at({ frequency: 'weekly', daysOfWeek: [5, 1, 3] })).toBe('toda segunda, quarta e sexta');
    expect(at({ frequency: 'monthly' }, '2026-12-10T00:00:00.000Z')).toBe('todo mês no dia 10');
    expect(at({ frequency: 'yearly' })).toBe('todo ano');
    expect(at({ frequency: 'weekly', interval: 2, daysOfWeek: [3] })).toBe('a cada 2 semanas, na quarta');
    expect(at({ frequency: 'daily', interval: 3 })).toBe('a cada 3 dias');
  });

  test('com fim', () => {
    expect(at({ frequency: 'weekly', daysOfWeek: [3], endDate: '2027-01-27T00:00:00.000Z' })).toBe('toda quarta, até 27/01/2027');
    expect(at({ frequency: 'daily', endCount: 5 })).toBe('todo dia, 5 vezes');
  });

  test('o que não se repete não tem frase', () => {
    expect(recurrenceInWords(dentista)).toBe('');
  });

  test('aniversário antigo é todo ano', () => {
    expect(recurrenceInWords({ date: '2026-12-02T00:00:00.000Z', recurring: true })).toBe('todo ano');
  });
});

describe('itemToOpen (UC8)', () => {
  const events = [dentista, psicologo];

  test('item e dia do endereço viram o compromisso e a vez a abrir', () => {
    expect(itemToOpen(events, { kind: 'event', id: 'e2', day: '2026-12-16' })).toEqual({ event: psicologo, dayKey: '2026-12-16' });
  });

  test('sem dia, usa a data do compromisso', () => {
    expect(itemToOpen(events, { kind: 'event', id: 'e1', day: null })).toEqual({ event: dentista, dayKey: '2026-12-17' });
  });

  test('identificador desconhecido ou sem item não quebra', () => {
    expect(itemToOpen(events, { kind: 'event', id: 'nao-existe', day: null })).toBeNull();
    expect(itemToOpen(events, null)).toBeNull();
    expect(itemToOpen([], { kind: 'event', id: 'e1', day: null })).toBeNull();
  });
});
