import { describe, test, expect } from 'vitest';
import { NOTIFY_CHANNELS, channelOptions } from './notifyChannels.js';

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
