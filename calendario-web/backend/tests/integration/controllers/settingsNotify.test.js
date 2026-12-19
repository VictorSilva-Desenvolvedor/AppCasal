// Preferências de aviso em Settings (ajustes-de-avisos, UC1).
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Settings = require('../../../src/models/Settings');
const { tokenFor } = require('../../helpers/authToken');

let me;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const put = (body) => request(app).put('/api/settings').set('Authorization', `Bearer ${tokenFor(me)}`).send(body);
const get = () => request(app).get('/api/settings').set('Authorization', `Bearer ${tokenFor(me)}`);

describe('UC1: valores padrão', () => {
  test('quem nunca abriu a página recebe tudo no padrão', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.notify).toMatchObject({
      level: 'completo',
      tone: 'carinhoso',
      families: { A: true, B: true, C: true, D: true, E: true, F: true, G: true, H: true },
      mutedTypes: [],
      sound: { A: 'app', E: 'app', H: 'app' },
      timedBreaksQuiet: true,
    });
    expect(res.body.quietEnabled).toBe(true);
  });
});

describe('UC1: gravar', () => {
  test('grava só o que veio e mantém o resto', async () => {
    const res = await put({ notify: { level: 'medio', families: { F: false }, sound: { E: 'off' }, mutedTypes: ['A.contagem'] } });
    expect(res.status).toBe(200);
    expect(res.body.notify).toMatchObject({
      level: 'medio',
      tone: 'carinhoso',
      families: { A: true, F: false },
      sound: { E: 'off', A: 'app' },
      mutedTypes: ['A.contagem'],
    });
    const saved = await Settings.findOne({ user: me._id }).lean();
    expect(saved.notify.savedAt).toBeTruthy();

    const again = await put({ notify: { tone: 'direto' } });
    expect(again.body.notify).toMatchObject({ level: 'medio', tone: 'direto', families: { F: false } });
  });

  test('desligar o silêncio da noite', async () => {
    const res = await put({ quietEnabled: false });
    expect(res.status).toBe(200);
    expect(res.body.quietEnabled).toBe(false);
  });

  test.each([
    ['nível desconhecido', { level: 'muito' }],
    ['tom desconhecido', { tone: 'grosso' }],
    ['família desconhecida', { families: { Z: false } }],
    ['família com valor que não é sim ou não', { families: { A: 'talvez' } }],
    ['tipo desconhecido', { mutedTypes: ['A.nao-existe'] }],
    ['tipos que não são lista', { mutedTypes: 'A.1h' }],
    ['som desconhecido', { sound: { A: 'alto' } }],
    ['hora marcada que não é sim ou não', { timedBreaksQuiet: 'sim' }],
    ['campo desconhecido', { volume: 3 }],
  ])('recusa %s', async (_, notify) => {
    const res = await put({ notify });
    expect(res.status).toBe(400);
    const saved = await Settings.findOne({ user: me._id }).lean();
    expect(saved?.notify?.savedAt || null).toBeNull();
  });

  test('recusa hora de silêncio mal escrita', async () => {
    expect((await put({ quietEnd: '7h' })).status).toBe(400);
  });
});

describe('UC2: chaves antigas na página nova', () => {
  test('quem tinha silenciado os lembretes de evento já vê Compromissos desligada', async () => {
    await Settings.create({ user: me._id, remindersMuted: true });
    const res = await get();
    expect(res.body.notify.families.A).toBe(false);
  });

  test('o primeiro salvamento grava a tradução e para de olhar as chaves antigas', async () => {
    await Settings.create({ user: me._id, remindersMuted: true });
    await put({ notify: { level: 'medio' } });
    await Settings.updateOne({ user: me._id }, { $set: { habitRemindersMuted: true } });
    const res = await get();
    expect(res.body.notify).toMatchObject({ level: 'medio', families: { A: false, B: true } });
  });
});

describe('UC8: pausar e retomar', () => {
  test('"pausar por 120 minutos" grava a hora calculada pelo servidor', async () => {
    const before = Date.now();
    const res = await put({ pauseMinutes: 120 });
    expect(res.status).toBe(200);
    const until = new Date(res.body.pausedUntil).getTime();
    expect(until).toBeGreaterThanOrEqual(before + 120 * 60 * 1000);
    expect(until).toBeLessThanOrEqual(Date.now() + 120 * 60 * 1000);
  });

  test('retomar (0 minutos) limpa a pausa', async () => {
    await put({ pauseMinutes: 120 });
    const res = await put({ pauseMinutes: 0 });
    expect(res.body.pausedUntil).toBeNull();
  });

  test.each([[-5], [1.5], ['120'], [24 * 60 + 1]])('recusa pausa de %p minutos', async (pauseMinutes) => {
    expect((await put({ pauseMinutes })).status).toBe(400);
  });

  test('desligar a caixa de hora marcada', async () => {
    const res = await put({ notify: { timedBreaksQuiet: false } });
    expect(res.body.notify.timedBreaksQuiet).toBe(false);
  });
});

describe('UC10: lista de famílias e tipos, e estimativa', () => {
  test('a resposta traz as oito famílias, os tipos com nome, nível e estado', async () => {
    await put({ notify: { mutedTypes: ['A.contagem'], families: { F: false } } });
    const res = await get();
    const { families } = res.body.notifyCatalog;
    expect(families.map((f) => f.letter)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
    const a = families.find((f) => f.letter === 'A');
    expect(a).toMatchObject({ name: 'Compromissos', on: true, sound: 'app' });
    expect(a.types.find((t) => t.code === 'A.1h')).toEqual({ code: 'A.1h', label: '1 hora antes', level: 'essencial', on: true });
    expect(a.types.find((t) => t.code === 'A.contagem')).toMatchObject({ on: false });
    expect(families.find((f) => f.letter === 'F').on).toBe(false);
    expect(['on', 'off', 'mixed']).toContain(a.suggested);
    // O aviso de teste não é escolha de ninguém.
    expect(families.flatMap((f) => f.types).map((t) => t.code)).not.toContain('G.teste');
  });

  test('estimativa por nível: o mais leve nunca passa o mais cheio', async () => {
    const res = await get();
    const { estimates } = res.body.notifyCatalog;
    expect(estimates.essencial).toBeLessThanOrEqual(estimates.medio);
    expect(estimates.medio).toBeLessThanOrEqual(estimates.completo);
    expect(estimates.completo).toBeGreaterThanOrEqual(28);
  });

  test('sem par, a família Casal vem marcada como sem par', async () => {
    const res = await get();
    expect(res.body.notifyCatalog.hasPartner).toBe(false);
    await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    expect((await get()).body.notifyCatalog.hasPartner).toBe(true);
  });

  test('o tom só aparece quando a IA dos avisos está ligada (texto-por-ia)', async () => {
    expect((await get()).body.notifyCatalog.toneAvailable).toBe(false);
    const saved = { enabled: process.env.NOTIFY_AI_ENABLED, key: process.env.GEMINI_API_KEY };
    process.env.NOTIFY_AI_ENABLED = 'true';
    process.env.GEMINI_API_KEY = 'chave-de-mentira';
    try {
      expect((await get()).body.notifyCatalog.toneAvailable).toBe(true);
    } finally {
      process.env.NOTIFY_AI_ENABLED = saved.enabled;
      if (saved.key === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = saved.key;
    }
  });
});
