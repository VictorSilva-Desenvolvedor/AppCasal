import { describe, test, expect } from 'vitest';
import { decideWebPush, INVITE_SNOOZE_DAYS } from './webPushInvite.js';

const DAY = 24 * 60 * 60 * 1000;
const base = { native: false, supported: true, permission: 'default', dismissedAt: null, now: 100 * DAY };

describe('avisos do navegador ao entrar', () => {
  test('permissão já dada: reinscreve sozinho', () => {
    expect(decideWebPush({ ...base, permission: 'granted' })).toBe('resubscribe');
  });

  test('ainda sem resposta: convida', () => {
    expect(decideWebPush(base)).toBe('invite');
  });

  test('permissão negada: não insiste', () => {
    expect(decideWebPush({ ...base, permission: 'denied' })).toBe('none');
  });

  test('no app Android ou sem suporte: nada', () => {
    expect(decideWebPush({ ...base, native: true, permission: 'granted' })).toBe('none');
    expect(decideWebPush({ ...base, supported: false })).toBe('none');
  });

  test('convite dispensado há pouco não volta; depois do prazo volta', () => {
    expect(decideWebPush({ ...base, dismissedAt: base.now - DAY })).toBe('none');
    expect(decideWebPush({ ...base, dismissedAt: base.now - (INVITE_SNOOZE_DAYS + 1) * DAY })).toBe('invite');
  });
});
