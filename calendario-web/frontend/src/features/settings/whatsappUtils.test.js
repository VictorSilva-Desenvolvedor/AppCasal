import { describe, expect, it } from 'vitest';
import { whatsappStatusText, whatsappBanner, durationLabel, groupPostsText } from './whatsappUtils.js';

// UC13 (whatsapp-na-vps): o texto do cartão para cada estado.
const now = new Date('2026-12-19T15:00:00Z'); // 12h em São Paulo
const base = {
  status: 'connected',
  since: '2026-12-19T13:05:00Z',
  lastSignalAt: '2026-12-19T14:57:00Z',
  outageStartedAt: null,
  isOwner: true,
  ownerName: 'Victor',
  appOnly: { auto: false, forced: false },
  group: { jid: '1@g.us', name: 'Nós dois' },
  members: [
    { role: 'owner', name: 'Victor' },
    { role: 'partner', name: 'Clara' },
  ],
  outages: [],
};

describe('whatsappStatusText', () => {
  it('conectado desde…, com o grupo e o último sinal', () => {
    const t = whatsappStatusText(base, { now });
    expect(t.headline).toBe('Conectado desde 19/12 às 10h05.');
    expect(t.tone).toBe('ok');
    expect(t.lines).toEqual(['Grupo: Nós dois (Victor e Clara).', 'Último sinal: há 3 min.']);
    expect(t.canPair).toBe(false);
  });

  it('conectado sem grupo, e com grupo sem quem é quem', () => {
    expect(whatsappStatusText({ ...base, group: null, members: [] }, { now }).lines[0]).toBe('Nenhum grupo cadastrado.');
    expect(whatsappStatusText({ ...base, members: [] }, { now }).lines[0]).toBe('Grupo: Nós dois. Falta dizer quem é quem.');
  });

  it('sem sinal há 40 min', () => {
    const t = whatsappStatusText({ ...base, status: 'no-signal', outageStartedAt: '2026-12-19T14:20:00Z' }, { now });
    expect(t.headline).toBe('Sem sinal há 40 min.');
    expect(t.tone).toBe('warn');
  });

  it('só app: à mão e automático', () => {
    const forced = whatsappStatusText({ ...base, status: 'app-only', appOnly: { forced: true, auto: false } }, { now });
    expect(forced.headline).toBe('Só app.');
    expect(forced.lines[0]).toMatch(/à mão/);
    expect(forced.canPair).toBe(false);
    const auto = whatsappStatusText({ ...base, status: 'app-only', appOnly: { forced: false, auto: true } }, { now });
    expect(auto.lines[0]).toMatch(/Pareie de novo/);
    expect(auto.canPair).toBe(true);
  });

  it('desconectado e nunca pareado oferecem parear só ao dono', () => {
    expect(whatsappStatusText({ ...base, status: 'disconnected' }, { now })).toMatchObject({ headline: 'Desconectado.', canPair: true });
    expect(whatsappStatusText({ status: 'off', isOwner: true }, { now })).toMatchObject({ headline: 'Não pareado.', canPair: true, tone: 'off' });
    const partner = whatsappStatusText({ ...base, status: 'disconnected', isOwner: false }, { now });
    expect(partner.canPair).toBe(false);
    expect(partner.lines).toContain('O número é de Victor.');
  });

  it('últimas quedas', () => {
    const t = whatsappStatusText({ ...base, outages: [{ startedAt: '2026-12-18T23:00:00Z', endedAt: '2026-12-18T23:15:00Z', minutes: 15 }] }, { now });
    expect(t.outages).toEqual(['Ficou fora por 15 min em 18/12 às 20h00.']);
  });
});

describe('whatsappBanner', () => {
  it('só aparece quando há problema', () => {
    expect(whatsappBanner(base, { now })).toBe(null);
    expect(whatsappBanner(null, { now })).toBe(null);
    expect(whatsappBanner({ ...base, status: 'no-signal', outageStartedAt: '2026-12-19T14:20:00Z' }, { now })).toBe(
      'Robô sem sinal há 40 min: o que for escrito no grupo não chega ao app.'
    );
    expect(whatsappBanner({ ...base, status: 'app-only' }, { now })).toMatch(/só app/);
    expect(whatsappBanner({ ...base, status: 'disconnected' }, { now })).toMatch(/desconectado/);
  });
});

describe('durationLabel', () => {
  it('minutos e horas', () => {
    expect(durationLabel(0.2)).toBe('1 min');
    expect(durationLabel(59)).toBe('59 min');
    expect(durationLabel(60)).toBe('1 h');
    expect(durationLabel(75)).toBe('1 h 15 min');
  });
});

// UC16 (resumo-no-grupo): o estado do resumo no grupo, no cartão.
describe('groupPostsText', () => {
  const on = { ...base, groupPosts: { enabled: true, morningTime: '07:00', lastMorningAt: null } };

  it('ligado e conectado: o horário, e a hora do último resumo enviado', () => {
    expect(groupPostsText(on, { now })).toBe('Resumo no grupo às 7h.');
    const sent = { ...on, groupPosts: { ...on.groupPosts, morningTime: '08:30', lastMorningAt: '2026-12-19T10:04:00Z' } };
    expect(groupPostsText(sent, { now })).toBe('Resumo no grupo às 8h30. Último: 19/12 às 07h04.');
  });

  it('desligado', () => {
    expect(groupPostsText({ ...on, groupPosts: { ...on.groupPosts, enabled: false } }, { now })).toBe('Desligado.');
    expect(groupPostsText({ ...base }, { now })).toBe('Desligado.');
  });

  it('ligado, mas o robô não pode escrever', () => {
    expect(groupPostsText({ ...on, status: 'no-signal' }, { now })).toBe('Pausado: robô sem sinal.');
    expect(groupPostsText({ ...on, status: 'app-only' }, { now })).toBe('Pausado: modo "só app".');
    expect(groupPostsText({ ...on, status: 'disconnected' }, { now })).toBe('Pausado: robô desconectado.');
    expect(groupPostsText({ ...on, group: null }, { now })).toBe('Pausado: nenhum grupo cadastrado.');
  });
});
