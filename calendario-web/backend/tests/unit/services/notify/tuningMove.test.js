// Motor, parte 1 (medir-avisos, UC8): o tipo flexível com reação baixa anda
// 30 minutos na direção da hora em que a pessoa mais reage, dentro da janela.
const tuning = require('../../../../src/services/notify/tuning');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const MIN = 60 * 1000;
const NOW = new Date('2026-12-28T15:00:00Z');
const days = Array.from({ length: 20 }, (_, i) => `2026-12-${String(i + 5).padStart(2, '0')}`);

// Um aviso enviado num dia, numa hora; `reactAt` marca a reação (tocou).
function job(type, day, hhmm, reactAt = null) {
  const sentAt = zonedDateTime(day, hhmm);
  return {
    type,
    status: 'sent',
    sentAt,
    sendAt: sentAt,
    expiresAt: new Date(sentAt.getTime() + 60 * MIN),
    tracked: true,
    sentGroup: 'sistema',
    openedAt: reactAt ? zonedDateTime(day, reactAt) : null,
  };
}

const PLACAR = { code: 'H.placar', label: 'Placar do meio-dia', timed: false };

describe('mover o horário (UC8)', () => {
  test('placar ignorado anda 30 minutos na direção da hora em que a pessoa reage', () => {
    const placar = days.slice(0, 12).map((d) => job('H.placar', d, '12:30'));
    // A pessoa reage a outros avisos perto das 13h30.
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '13:30', '13:35'));
    const move = tuning.decideMove({ def: PLACAR, typeJobs: placar, allJobs: [...placar, ...others], now: NOW });
    expect(move).toMatchObject({ kind: 'move', type: 'H.placar', fromTime: '12:30', toTime: '13:00', delta: 30 });
    expect(move.reason).toMatchObject({ measured: 12, reacted: 0, bestTime: '13:30' });
  });

  test('dentro da janela: não passa do limite do tipo', () => {
    const placar = days.slice(0, 12).map((d) => job('H.placar', d, '13:30'));
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '15:00', '15:05'));
    // Já está 60 minutos depois do horário de partida (12h30): o limite.
    expect(tuning.decideMove({ def: PLACAR, typeJobs: placar, allJobs: [...placar, ...others], now: NOW, currentDelta: 60 })).toBeNull();
  });

  test('reação boa: não anda', () => {
    const placar = days.slice(0, 12).map((d) => job('H.placar', d, '12:30', '12:40'));
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '13:30', '13:35'));
    expect(tuning.decideMove({ def: PLACAR, typeJobs: placar, allJobs: [...placar, ...others], now: NOW })).toBeNull();
  });

  test('com menos de 10 envios medidos, nada muda', () => {
    const placar = days.slice(0, 9).map((d) => job('H.placar', d, '12:30'));
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '13:30', '13:35'));
    expect(tuning.decideMove({ def: PLACAR, typeJobs: placar, allJobs: [...placar, ...others], now: NOW })).toBeNull();
  });

  test('tipo de hora marcada nunca anda', () => {
    const def = { code: 'A.15min', label: '15 minutos antes', timed: true };
    const list = days.slice(0, 12).map((d) => job('A.15min', d, '12:30'));
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '13:30', '13:35'));
    expect(tuning.decideMove({ def, typeJobs: list, allJobs: [...list, ...others], now: NOW })).toBeNull();
  });

  test('tipo sem janela (não flexível, como o B.na-hora) nunca anda', () => {
    const def = { code: 'B.na-hora', label: 'Na hora do hábito', timed: false };
    const list = days.slice(0, 12).map((d) => job('B.na-hora', d, '18:00'));
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '21:00', '21:05'));
    expect(tuning.decideMove({ def, typeJobs: list, allJobs: [...list, ...others], now: NOW })).toBeNull();
  });

  test('nunca para dentro do silêncio da noite', () => {
    const def = { code: 'H.previa', label: 'Prévia de amanhã', timed: false };
    const list = days.slice(0, 12).map((d) => job('H.previa', d, '20:30'));
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '21:00', '21:05'));
    const all = [...list, ...others];
    // Sem silêncio cedo, anda para 21h.
    expect(tuning.decideMove({ def, typeJobs: list, allJobs: all, now: NOW })).toMatchObject({ toTime: '21:00' });
    // Silêncio a partir das 20h45: 21h cairia dentro.
    const settings = { quietStart: '20:45', quietEnd: '06:00' };
    expect(tuning.decideMove({ def, typeJobs: list, allJobs: all, now: NOW, settings })).toBeNull();
  });

  test('grupo calado no Android: os avisos saem da conta e nada anda', () => {
    const placar = days.slice(0, 12).map((d) => job('H.placar', d, '12:30'));
    const others = days.slice(0, 12).map((d) => job('B.parcial', d, '13:30', '13:35'));
    expect(tuning.decideMove({ def: PLACAR, typeJobs: placar, allJobs: [...placar, ...others], now: NOW, mutedGroups: ['sistema'] })).toBeNull();
  });

  test('todo tipo marcado como flexível tem janela', () => {
    const catalog = require('../../../../src/services/notify/catalog');
    const missing = catalog.listTypes().filter((d) => d.flexible && !tuning.flexWindowFor(d)).map((d) => d.code);
    expect(missing).toEqual([]);
  });
});
