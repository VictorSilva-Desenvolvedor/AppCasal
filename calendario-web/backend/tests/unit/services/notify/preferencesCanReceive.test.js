// "Esta pessoa pode receber este aviso agora?" (ajustes-de-avisos, UC4 e UC7).
const preferences = require('../../../../src/services/notify/preferences');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const NOON = zonedDateTime('2026-12-18', '12:00');
const NIGHT = zonedDateTime('2026-12-18', '23:00');

const def = (over = {}) => ({ code: 'B.na-hora', family: 'B', soundGroup: 'atencao', level: 'essencial', timed: false, ...over });
const saved = (notify = {}, over = {}) => ({ ...over, notify: { ...preferences.defaults(), ...notify, savedAt: new Date() } });

describe('UC4: preferências', () => {
  test('no padrão, passa', () => {
    expect(preferences.canReceive(def(), null, NOON)).toMatchObject({ ok: true });
  });

  test('família desligada barra', () => {
    const r = preferences.canReceive(def(), saved({ families: { ...preferences.defaults().families, B: false } }), NOON);
    expect(r).toMatchObject({ ok: false, reason: 'family-off', hold: false });
  });

  test('tipo desligado barra', () => {
    const r = preferences.canReceive(def(), saved({ mutedTypes: ['B.na-hora'] }), NOON);
    expect(r).toMatchObject({ ok: false, reason: 'type-off', hold: false });
  });

  test.each([
    ['essencial', 'medio', false],
    ['essencial', 'completo', false],
    ['medio', 'medio', true],
    ['medio', 'essencial', true],
    ['completo', 'completo', true],
  ])('nível %s recebe tipo de nível %s: %s', (level, typeLevel, ok) => {
    const r = preferences.canReceive(def({ level: typeLevel }), saved({ level }), NOON);
    expect(r.ok).toBe(ok);
    if (!ok) expect(r.reason).toBe('level');
  });

  test('o aviso de teste sempre passa', () => {
    const off = saved({ level: 'essencial', families: { ...preferences.defaults().families, G: false }, mutedTypes: ['G.teste'] });
    expect(preferences.canReceive(def({ code: 'G.teste', family: 'G' }), off, NOON)).toMatchObject({ ok: true });
  });

  test('chave antiga ainda vale para quem não salvou', () => {
    expect(preferences.canReceive(def(), { habitRemindersMuted: true }, NOON)).toMatchObject({ ok: false, reason: 'family-off' });
  });
});

describe('UC7: silêncio e pausa', () => {
  const timed = def({ code: 'A.1h', family: 'A', timed: true });

  test('no silêncio, o comum espera', () => {
    expect(preferences.canReceive(def(), null, NIGHT)).toMatchObject({ ok: false, reason: 'quiet', hold: true });
  });

  test('silêncio desligado deixa passar às 23h', () => {
    expect(preferences.canReceive(def(), { quietEnabled: false }, NIGHT)).toMatchObject({ ok: true });
  });

  test('hora marcada fura o silêncio, com som', () => {
    expect(preferences.canReceive(timed, null, NIGHT)).toMatchObject({ ok: true, silent: false });
  });

  test('caixa de hora marcada desmarcada segura o "1 hora antes"', () => {
    expect(preferences.canReceive(timed, saved({ timedBreaksQuiet: false }), NIGHT)).toMatchObject({ ok: false, reason: 'quiet', hold: true });
  });

  test('na pausa, o comum espera', () => {
    const s = { pausedUntil: new Date(NOON.getTime() + 60 * 60 * 1000) };
    expect(preferences.canReceive(def(), s, NOON)).toMatchObject({ ok: false, reason: 'pause', hold: true });
  });

  test('na pausa, a hora marcada sai sem som (pergunta 1: a)', () => {
    const s = { pausedUntil: new Date(NOON.getTime() + 60 * 60 * 1000) };
    expect(preferences.canReceive(timed, s, NOON)).toMatchObject({ ok: true, silent: true });
  });

  test('pausa vencida não segura nada', () => {
    const s = { pausedUntil: new Date(NOON.getTime() - 1) };
    expect(preferences.canReceive(def(), s, NOON)).toMatchObject({ ok: true });
  });

  test('preferência desligada pesa mais que o silêncio: cancela em vez de esperar', () => {
    const r = preferences.canReceive(def(), saved({ mutedTypes: ['B.na-hora'] }), NIGHT);
    expect(r).toMatchObject({ ok: false, reason: 'type-off', hold: false });
  });
});
