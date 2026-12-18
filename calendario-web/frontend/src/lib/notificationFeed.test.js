import { describe, test, expect } from 'vitest';
import { appendFeedPage, feedTimeLabel } from './notificationFeed.js';

describe('lista do sino', () => {
  test('juntar a página seguinte não repete linha', () => {
    const first = [{ id: 'a' }, { id: 'b' }];
    expect(appendFeedPage(first, [{ id: 'b' }, { id: 'c' }]).map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  test('hora: hoje mostra só a hora; outro dia mostra dia e hora, em São Paulo', () => {
    const now = new Date('2026-12-18T23:00:00Z'); // 20:00 em São Paulo
    expect(feedTimeLabel('2026-12-18T22:30:00Z', now)).toBe('19:30');
    // 00:30 UTC do dia 19 ainda é 21:30 do dia 18 em São Paulo: "hoje"
    expect(feedTimeLabel('2026-12-19T00:30:00Z', new Date('2026-12-19T01:00:00Z'))).toBe('21:30');
    expect(feedTimeLabel('2026-12-17T12:05:00Z', now)).toBe('17/12 09:05');
  });

  test('hora inválida não quebra', () => {
    expect(feedTimeLabel(null, new Date())).toBe('');
  });
});
