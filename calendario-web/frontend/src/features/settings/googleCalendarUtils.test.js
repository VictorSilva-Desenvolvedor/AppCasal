import { describe, expect, it } from 'vitest';
import { googleStatusText, googleReturnMessage } from './googleCalendarUtils.js';

// UC22: o texto de estado do cartão "Google Agenda".
const base = { enabled: true, me: { status: 'disconnected', email: '', lastSyncAt: null, lastError: '', pending: 0, failing: 0 }, partner: { name: 'Clara', status: 'disconnected' } };
const now = new Date('2026-12-19T15:00:00Z');

describe('googleStatusText', () => {
  it('sem as chaves no servidor: ainda não configurado, sem botão', () => {
    const t = googleStatusText({ ...base, enabled: false }, { now });
    expect(t.headline).toBe('Ainda não configurado no servidor.');
    expect(t.action).toBe(null);
  });

  it('desconectado: oferece conectar', () => {
    const t = googleStatusText(base, { now });
    expect(t.headline).toBe('Não conectado.');
    expect(t.action).toBe('connect');
  });

  it('conectado, em dia', () => {
    const t = googleStatusText({ ...base, me: { ...base.me, status: 'connected', email: 'victor@gmail.com', lastSyncAt: '2026-12-19T14:58:00Z' } }, { now });
    expect(t.headline).toBe('Conectado como victor@gmail.com.');
    expect(t.lines).toContain('Última ida ao Google: há 2 minutos.');
    expect(t.action).toBe('disconnect');
  });

  it('conectado, com compromissos esperando o Google voltar', () => {
    const t = googleStatusText({ ...base, me: { ...base.me, status: 'connected', email: 'v@g.com', pending: 3, failing: 3, lastError: 'Google respondeu 503' } }, { now });
    expect(t.lines).toContain('3 compromissos esperando o Google voltar.');
    expect(t.lines).toContain('Último erro: Google respondeu 503');
  });

  it('conectado, enviando (sem falha): diz quantos faltam', () => {
    const t = googleStatusText({ ...base, me: { ...base.me, status: 'connected', email: 'v@g.com', pending: 1 } }, { now });
    expect(t.lines).toContain('1 compromisso a caminho.');
  });

  it('autorização caiu: reconectar', () => {
    const t = googleStatusText({ ...base, me: { ...base.me, status: 'needs-reconnect', email: 'v@g.com', pending: 2 } }, { now });
    expect(t.headline).toBe('A conexão com v@g.com caiu. Reconecte.');
    expect(t.action).toBe('reconnect');
    expect(t.lines).toContain('2 compromissos esperando a reconexão.');
  });

  it('mostra se o par já conectou', () => {
    expect(googleStatusText(base, { now }).partner).toBe('Clara ainda não conectou a agenda dela.');
    expect(googleStatusText({ ...base, partner: { name: 'Clara', status: 'connected' } }, { now }).partner).toBe('Clara já conectou a agenda dela.');
    expect(googleStatusText({ ...base, partner: null }, { now }).partner).toBe(null);
  });

  it('no app Android, conectar é pelo navegador', () => {
    const t = googleStatusText(base, { now, native: true });
    expect(t.action).toBe(null);
    expect(t.lines).toContain('Para conectar, abra o app no navegador (o Google não deixa entrar por dentro do app).');
  });
});

describe('googleReturnMessage', () => {
  it('traduz o retorno do Google', () => {
    expect(googleReturnMessage('ok')).toBe('Google Agenda conectado.');
    expect(googleReturnMessage('cancelado')).toBe('Conexão cancelada no Google.');
    expect(googleReturnMessage('erro')).toBe('Não deu para conectar o Google Agenda. Tente de novo.');
    expect(googleReturnMessage('sem-permissao')).toBe('Faltou marcar a permissão da agenda. Conecte de novo e marque todas as caixinhas.');
    expect(googleReturnMessage(null)).toBe(null);
  });
});
