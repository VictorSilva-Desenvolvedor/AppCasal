// Tradução das chaves antigas (ajustes-de-avisos, UC2).
const preferences = require('../../../../src/services/notify/preferences');

const legacy = (over = {}) => ({
  remindersMuted: false,
  habitRemindersMuted: false,
  notifyOnHabitNudge: true,
  notifyOnInvite: true,
  notifyOnPartnerActivity: true,
  notificationChannel: 'both',
  ...over,
});

describe('UC2: chaves antigas viram as preferências novas', () => {
  test('tudo no padrão antigo dá tudo no padrão novo', () => {
    expect(preferences.fromLegacy(legacy())).toEqual(preferences.defaults());
  });

  test('silenciar lembretes de evento desliga a família Compromissos', () => {
    const p = preferences.fromLegacy(legacy({ remindersMuted: true }));
    expect(p.families.A).toBe(false);
    expect(p.families.B).toBe(true);
  });

  test('silenciar lembretes de hábito desliga a família Hábitos inteira (pergunta 3: a)', () => {
    expect(preferences.fromLegacy(legacy({ habitRemindersMuted: true })).families.B).toBe(false);
  });

  test('empurrão desligado desliga só o tipo empurrão', () => {
    const p = preferences.fromLegacy(legacy({ notifyOnHabitNudge: false }));
    expect(p.mutedTypes).toEqual(['E.empurrao']);
    expect(p.families.E).toBe(true);
  });

  test('o convite é ignorado', () => {
    expect(preferences.fromLegacy(legacy({ notifyOnInvite: false }))).toEqual(preferences.defaults());
  });

  test('o canal é ignorado', () => {
    expect(preferences.fromLegacy(legacy({ notificationChannel: 'whatsapp' }))).toEqual(preferences.defaults());
  });

  test('"o que o parceiro fez" desligado desliga os tipos um a um, inclusive o bloco fechado, sem o empurrão', () => {
    const p = preferences.fromLegacy(legacy({ notifyOnPartnerActivity: false }));
    expect(p.families.E).toBe(true);
    expect(p.mutedTypes).toEqual(expect.arrayContaining(['E.parceiro-fez', 'E.bloco-fechado', 'E.humor', 'E.tarefa-para-voce']));
    expect(p.mutedTypes).not.toContain('E.empurrao');
  });

  test('parceiro e empurrão desligados juntos', () => {
    const p = preferences.fromLegacy(legacy({ notifyOnPartnerActivity: false, notifyOnHabitNudge: false }));
    expect(p.mutedTypes).toContain('E.empurrao');
    expect(p.mutedTypes).toContain('E.parceiro-fez');
  });
});

describe('UC2: até o primeiro salvamento', () => {
  test('sem salvar na página nova, vale a tradução', () => {
    expect(preferences.effective(legacy({ remindersMuted: true })).families.A).toBe(false);
  });

  test('depois de salvar, as chaves antigas deixam de valer', () => {
    const settings = legacy({ remindersMuted: true, notify: { ...preferences.defaults(), savedAt: new Date() } });
    expect(preferences.effective(settings).families.A).toBe(true);
  });
});
