import { describe, test, expect } from 'vitest';
import { NOTIFY_CHANNELS, channelOptions, mutedGroupsFrom, permissionCode } from './notifyChannels.js';

describe('canais de aviso do Android', () => {
  test('existem os quatro grupos de costuras.md', () => {
    expect(NOTIFY_CHANNELS.map((c) => c.id)).toEqual(['atencao', 'casal', 'conversa', 'sistema']);
  });

  test('atencao e casal tocam; conversa e sistema chegam em silêncio', () => {
    const byId = Object.fromEntries(channelOptions().map((c) => [c.id, c]));
    expect(byId.atencao.importance).toBeGreaterThanOrEqual(3);
    expect(byId.casal.importance).toBeGreaterThanOrEqual(3);
    expect(byId.conversa.importance).toBeLessThan(3);
    expect(byId.sistema.importance).toBeLessThan(3);
  });

  test('o canal antigo continua sendo criado', () => {
    expect(channelOptions().map((c) => c.id)).toContain('appcasal_default');
  });
});

describe('estado do aparelho (medir-avisos)', () => {
  test('grupo com importância 0 (calado pela pessoa) entra na lista', () => {
    const channels = [
      { id: 'atencao', importance: 4 },
      { id: 'sistema', importance: 0 },
      { id: 'conversa', importance: 2 },
      { id: 'appcasal_default', importance: 0 },
    ];
    expect(mutedGroupsFrom(channels)).toEqual(['sistema']);
  });

  test('sem lista, nada calado', () => {
    expect(mutedGroupsFrom(undefined)).toEqual([]);
  });

  test('permissão do plugin vira o código do servidor', () => {
    expect(permissionCode('granted')).toBe('granted');
    expect(permissionCode('denied')).toBe('denied');
    expect(permissionCode('prompt-with-rationale')).toBe('prompt');
    expect(permissionCode('default')).toBe('prompt');
  });
});
