import { describe, expect, it } from 'vitest';
import { driveStatusText, driveReturnMessage } from './driveExportUtils.js';

// contexto-no-drive (UC4): o texto de estado do cartão "Conversas no Drive".
const base = { enabled: true, status: 'disconnected', email: '', ownerName: null, canManage: true, folderName: 'AppCasal — robô', lastSentAt: null, lastError: '', failures: 0 };
const now = new Date('2026-12-19T15:00:00Z');

describe('driveStatusText', () => {
  it('sem as chaves no servidor: ainda não configurado, sem botão', () => {
    const t = driveStatusText({ ...base, enabled: false }, { now });
    expect(t.headline).toBe('Ainda não configurado no servidor.');
    expect(t.action).toBe(null);
  });

  it('desconectado: diz "Drive desconectado" e oferece conectar', () => {
    const t = driveStatusText(base, { now });
    expect(t.headline).toBe('Drive desconectado.');
    expect(t.action).toBe('connect');
  });

  it('conectado: mostra a conta, a pasta e a última ida, e oferece desconectar', () => {
    const t = driveStatusText({ ...base, status: 'connected', email: 'victor@gmail.com', ownerName: 'Victor', lastSentAt: '2026-12-19T14:55:00Z' }, { now });
    expect(t.headline).toBe('Conectado ao Drive de victor@gmail.com.');
    expect(t.lines).toContain('Pasta: AppCasal — robô.');
    expect(t.lines).toContain('Última ida ao Drive: há 5 minutos.');
    expect(t.action).toBe('disconnect');
  });

  it('conectado com falha: mostra o erro', () => {
    const t = driveStatusText({ ...base, status: 'connected', email: 'v@g.com', failures: 2, lastError: 'Drive respondeu 503' }, { now });
    expect(t.lines).toContain('O Drive falhou 2 vezes seguidas; tenta de novo sozinho. Último erro: Drive respondeu 503');
  });

  it('autorização caiu: Drive desconectado, reconectar', () => {
    const t = driveStatusText({ ...base, status: 'needs-reconnect', email: 'v@g.com', lastError: 'Autorização recusada' }, { now });
    expect(t.headline).toBe('Drive desconectado: a autorização de v@g.com caiu. Reconecte.');
    expect(t.action).toBe('reconnect');
  });

  it('de outra pessoa: só vê, sem botão', () => {
    const t = driveStatusText({ ...base, status: 'connected', email: 'v@g.com', ownerName: 'Victor', canManage: false }, { now });
    expect(t.action).toBe(null);
    expect(t.lines).toContain('Só Victor pode mudar esta conexão.');
  });

  it('no app Android: conectar é pelo navegador', () => {
    const t = driveStatusText(base, { now, native: true });
    expect(t.action).toBe(null);
    expect(t.lines).toContain('Para conectar, abra o app no navegador (o Google não deixa entrar por dentro do app).');
  });
});

describe('driveReturnMessage', () => {
  it('traduz a volta do Google', () => {
    expect(driveReturnMessage('ok')).toBe('Google Drive conectado.');
    expect(driveReturnMessage('sem-permissao')).toBe('Faltou marcar a permissão do Drive. Conecte de novo e marque todas as caixinhas.');
    expect(driveReturnMessage('cancelado')).toBe('Conexão cancelada no Google.');
    expect(driveReturnMessage('erro')).toMatch(/Não deu/);
    expect(driveReturnMessage(null)).toBe(null);
  });
});
