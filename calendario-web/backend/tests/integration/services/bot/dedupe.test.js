// UC1: a mesma mensagem (mesmo identificador, origem e espaço) é gravada uma
// vez só; cada pessoa tem no máximo uma pergunta em aberto.
const User = require('../../../../src/models/User');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const db = require('../../../helpers/db');

let me;

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await BotPending.init();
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

function message(overrides = {}) {
  return BotMessage.create({ team: 'principal', source: 'app', clientId: 'c1', author: me._id, text: 'oi', ...overrides });
}

describe('BotMessage', () => {
  test('nasce "em andamento", com a pessoa como autora', async () => {
    const msg = await message();
    expect(msg.outcome).toBe('processing');
    expect(msg.role).toBe('person');
    expect(msg.reply).toBeNull();
  });

  test('o mesmo identificador na mesma origem e espaço não grava duas vezes', async () => {
    await message();
    await expect(message()).rejects.toMatchObject({ code: 11000 });
    expect(await BotMessage.countDocuments()).toBe(1);
  });

  test('o mesmo identificador em outra origem ou outro espaço é outra mensagem', async () => {
    await message();
    await message({ source: 'whatsapp' });
    await message({ team: 'teste' });
    expect(await BotMessage.countDocuments()).toBe(3);
  });

  test('falas do robô (sem identificador) não colidem entre si', async () => {
    await BotMessage.create({ team: 'principal', role: 'bot', source: 'system', text: 'a' });
    await BotMessage.create({ team: 'principal', role: 'bot', source: 'system', text: 'b' });
    expect(await BotMessage.countDocuments({ role: 'bot' })).toBe(2);
  });
});

describe('BotPending', () => {
  test('uma pergunta em aberto por pessoa', async () => {
    const msg = await message();
    const base = { team: 'principal', user: me._id, message: msg._id, question: 'É todo ano?', expiresAt: new Date() };
    await BotPending.create(base);
    await expect(BotPending.create(base)).rejects.toMatchObject({ code: 11000 });
  });

  test('guarda rascunho, o que falta, palpite e prazo', async () => {
    const msg = await message();
    const pending = await BotPending.create({
      team: 'principal',
      user: me._id,
      message: msg._id,
      draft: { type: 'createEvent', title: 'Aniversário da Ana' },
      missing: ['recurrence'],
      question: 'É todo ano?',
      guess: { type: 'createEvent', title: 'Aniversário da Ana', recurrence: 'yearly' },
      expiresAt: new Date('2026-12-18T15:00:00Z'),
    });
    expect(pending.missing).toEqual(['recurrence']);
    expect(pending.guess.recurrence).toBe('yearly');
  });
});
