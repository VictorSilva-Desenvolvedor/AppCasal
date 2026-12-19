import { describe, expect, it } from 'vitest';
import {
  adjustmentLine,
  adjustmentReason,
  adjustmentState,
  adjustmentsEmpty,
  canUndo,
  mutedGroupsLine,
  countLabel,
  estimateLine,
  formatHour,
  isPaused,
  isValidTime,
  pauseLabel,
  settingsSummary,
  soundHint,
  toggleType,
} from './avisosUtils.js';

// 16:40 em São Paulo (UTC-3) = 19:40 UTC.
const UNTIL = '2026-12-18T19:40:00.000Z';
const NOW = new Date('2026-12-18T17:40:00.000Z');

describe('formatHour', () => {
  it('hora cheia sem minutos', () => expect(formatHour('22:00')).toBe('22h'));
  it('hora com minutos e sem zero à esquerda', () => expect(formatHour('04:30')).toBe('4h30'));
});

describe('isValidTime', () => {
  it.each(['00:00', '04:30', '23:59'])('aceita %s', (t) => expect(isValidTime(t)).toBe(true));
  it.each(['7h', '24:00', '12:60', '', null, '7:30'])('recusa %s', (t) => expect(isValidTime(t)).toBe(false));
});

describe('pausa', () => {
  it('pausado até 16h40, na hora de São Paulo', () => expect(pauseLabel(UNTIL)).toBe('Pausado até 16h40'));
  it('pausa no futuro vale', () => expect(isPaused(UNTIL, NOW)).toBe(true));
  it('pausa vencida não vale', () => expect(isPaused('2026-12-18T17:00:00.000Z', NOW)).toBe(false));
  it('sem pausa', () => expect(isPaused(null, NOW)).toBe(false));
});

describe('countLabel', () => {
  it('5 de 6 ligados', () => {
    const family = { on: true, types: [1, 2, 3, 4, 5, 6].map((n) => ({ code: `A.${n}`, on: n !== 3 })) };
    expect(countLabel(family)).toBe('5 de 6 ligados');
  });
  it('um só', () => expect(countLabel({ on: true, types: [{ code: 'A.1', on: true }] })).toBe('1 de 1 ligado'));
  it('família desligada', () => expect(countLabel({ on: false, types: [{ code: 'A.1', on: true }] })).toBe('Desligada'));
});

describe('settingsSummary', () => {
  const base = { notify: { level: 'completo' }, quietEnabled: true, quietStart: '22:00', quietEnd: '04:30', pausedUntil: null };
  it('nível e silêncio', () => expect(settingsSummary(base, NOW)).toBe('Completo · silêncio das 22h às 4h30'));
  it('sem silêncio', () => expect(settingsSummary({ ...base, notify: { level: 'medio' }, quietEnabled: false }, NOW)).toBe('Médio · sem silêncio à noite'));
  it('pausa ativa vem primeiro', () => expect(settingsSummary({ ...base, pausedUntil: UNTIL }, NOW)).toBe('Pausado até 16h40'));
  it('sem dados ainda', () => expect(settingsSummary(null, NOW)).toBe(''));
});

describe('estimateLine', () => {
  it('perto de N por dia agora', () => expect(estimateLine(20)).toBe('perto de 20 por dia agora'));
  it('sem estimativa', () => expect(estimateLine(undefined)).toBe(''));
});

describe('soundHint', () => {
  it.each([
    ['on', 'Como o app sugere: todos tocam.'],
    ['off', 'Como o app sugere: todos chegam em silêncio.'],
    ['mixed', 'Como o app sugere: os que pedem atenção tocam; os outros chegam em silêncio.'],
  ])('%s', (suggested, text) => expect(soundHint(suggested)).toBe(text));
});

describe('toggleType', () => {
  it('desligar acrescenta à lista', () => expect(toggleType(['A.1h'], 'A.15min', false)).toEqual(['A.1h', 'A.15min']));
  it('ligar tira da lista', () => expect(toggleType(['A.1h', 'A.15min'], 'A.1h', true)).toEqual(['A.15min']));
  it('não repete', () => expect(toggleType(['A.1h'], 'A.1h', false)).toEqual(['A.1h']));
});

describe('Como estão meus avisos (medir-avisos, UC12)', () => {
  const move = { kind: 'move', label: 'Placar do meio-dia', fromTime: '12:30', toTime: '13:00', reason: { measured: 12, reacted: 1, bestTime: '13:30' }, undoneAt: null };
  const rest = { kind: 'rest', label: 'Sugestão de filme', until: '2027-01-01T15:00:00.000Z', restDays: 14, reason: { measured: 11, ignored: 11 }, undoneAt: null };
  const NOW = new Date('2026-12-20T15:00:00Z');

  it('horário movido: de quanto para quanto', () => {
    expect(adjustmentLine(move)).toBe('Placar do meio-dia mudou de 12h30 para 13h');
    expect(adjustmentReason(move)).toBe('Você reagiu a 1 de 12 nos últimos 28 dias e costuma reagir perto das 13h30.');
  });

  it('descanso: até quando e por quê', () => {
    expect(adjustmentLine(rest)).toBe('Sugestão de filme em descanso até 01/01');
    expect(adjustmentReason(rest)).toBe('Ficou sem reação em 11 de 11 nos últimos 28 dias.');
  });

  it('o que ainda pode ser desfeito', () => {
    expect(canUndo(move, NOW)).toBe(true);
    expect(canUndo({ ...move, undoneAt: '2026-12-19T10:00:00Z' }, NOW)).toBe(false);
    expect(canUndo(rest, NOW)).toBe(true);
    expect(canUndo({ ...rest, until: '2026-12-19T10:00:00Z' }, NOW)).toBe(false);
    expect(adjustmentState({ ...move, undoneAt: '2026-12-19T10:00:00Z' }, NOW)).toBe('Desfeita');
    expect(adjustmentState({ ...rest, until: '2026-12-19T10:00:00Z' }, NOW)).toBe('O descanso acabou');
    expect(adjustmentState(move, NOW)).toBe('');
  });

  it('sem mudanças', () => {
    expect(adjustmentsEmpty(true)).toBe('O app ainda não mudou nada nos seus avisos.');
    expect(adjustmentsEmpty(false)).toBe('Ajustar sozinho está desligado: o app não muda horários nem põe avisos em descanso.');
  });

  it('grupos calados no Android', () => {
    expect(mutedGroupsLine([])).toBe('');
    expect(mutedGroupsLine(['sistema'])).toBe('No Android, o grupo Sistema está calado: esses avisos não aparecem.');
    expect(mutedGroupsLine(['conversa', 'sistema'])).toBe('No Android, os grupos Conversa e Sistema estão calados: esses avisos não aparecem.');
  });
});
