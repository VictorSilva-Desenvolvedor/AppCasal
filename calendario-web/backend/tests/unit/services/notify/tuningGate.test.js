// Travas do motor (medir-avisos, UC10).
const tuning = require('../../../../src/services/notify/tuning');

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-12-28T15:00:00Z');
const OLD_ENOUGH = new Date(NOW.getTime() - 20 * DAY);

const move = (type, rate = 0.1) => ({ kind: 'move', type, reason: { rate } });
const rest = (type, rate = 0) => ({ kind: 'rest', type, reason: { rate } });

const gate = (over = {}) => tuning.gate({ now: NOW, firstTrackedAt: OLD_ENOUGH, ...over });

describe('travas do motor (UC10)', () => {
  test('no máximo duas mudanças por pessoa por semana, as piores primeiro', () => {
    const out = gate({ candidates: [move('H.placar', 0.3), move('H.previa', 0.1), rest('F.sugestao', 0)] });
    expect(out.map((c) => c.type)).toEqual(['F.sugestao', 'H.previa']);
  });

  test('o que já mudou na semana gasta a cota', () => {
    const out = gate({ candidates: [move('H.placar'), move('H.previa')], recent: [{ type: 'D.pulso', kind: 'move' }] });
    expect(out).toHaveLength(1);
    expect(gate({ candidates: [move('H.placar')], recent: [{ type: 'A', kind: 'move' }, { type: 'B', kind: 'rest' }] })).toEqual([]);
  });

  test('no máximo uma mudança por tipo por semana', () => {
    expect(gate({ candidates: [move('H.placar')], recent: [{ type: 'H.placar', kind: 'move' }] })).toEqual([]);
  });

  test('nada nos primeiros 14 dias de uso', () => {
    expect(gate({ candidates: [move('H.placar')], firstTrackedAt: new Date(NOW.getTime() - 10 * DAY) })).toEqual([]);
    expect(gate({ candidates: [move('H.placar')], firstTrackedAt: null })).toEqual([]);
  });

  test('nada para quem bloqueou o app', () => {
    expect(gate({ candidates: [move('H.placar')], blocked: true })).toEqual([]);
  });

  test('chave da pessoa ou chave geral desligada: nada muda', () => {
    expect(gate({ candidates: [move('H.placar')], personOn: false })).toEqual([]);
    expect(gate({ candidates: [move('H.placar')], global: false })).toEqual([]);
    expect(tuning.globalOn({ NOTIFY_TUNING: 'off' })).toBe(false);
    expect(tuning.globalOn({})).toBe(true);
  });

  test('mudança desfeita não volta por 28 dias', () => {
    expect(gate({ candidates: [move('H.placar')], undone: [{ type: 'H.placar', kind: 'move' }] })).toEqual([]);
    // O outro tipo de mudança no mesmo aviso ainda pode.
    expect(gate({ candidates: [rest('H.placar')], undone: [{ type: 'H.placar', kind: 'move' }] })).toHaveLength(1);
  });

  test('no máximo três tipos em descanso', () => {
    expect(gate({ candidates: [rest('F.sugestao')], resting: 3 })).toEqual([]);
    expect(gate({ candidates: [rest('F.sugestao'), rest('D.pulso')], resting: 2 })).toHaveLength(1);
  });

  test('os números das travas moram num ponto só', () => {
    expect(tuning.TUNING).toMatchObject({ minSends: 10, minUseDays: 14, maxPerPersonWeek: 2, restIgnoredRate: 0.8, undoCooldownDays: 28 });
  });
});
